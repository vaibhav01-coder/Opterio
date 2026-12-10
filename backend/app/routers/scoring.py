"""Router: /api/scoring

Layer 5 — ML/Behavior API endpoints:

  POST /api/scoring/run                  – trigger on-demand scoring run (org_admin/super_admin)
  GET  /api/scoring/runs                 – list scoring runs for org (org_admin/super_admin)
  GET  /api/scoring/runs/{run_id}        – get single run with nested snapshots and scores (org_admin/super_admin)
  GET  /api/scoring/user/{user_id}/history – user scoring history (member can view own, admin can view org users)
  GET  /api/scoring/org-summary          – latest score for all org employees (org_admin/super_admin)

Org-isolation:
  Enforces org isolation on every endpoint using helper function `_assert_run_org_access()`.
"""

import logging
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models import (
    SimulationEvent,
    SimulationTarget,
    User,
    UserProgress,
    UserQuizAttempt,
)
from app.models.ml import (
    BehaviorTrend,
    RiskLevel,
    ScoringModel,
    ScoringRun,
    ScoringRunStatus,
    ScoringRunType,
    UserBehaviorSnapshot,
    VulnerabilityScore,
)
from app.routers import get_current_user, get_db, require_org_admin
from app.schemas.scoring import (
    MemberLatestScore,
    OrgScoringSummaryResponse,
    ScoringRunDetailResponse,
    ScoringRunRequest,
    ScoringRunResponse,
    UserBehaviorSnapshotResponse,
    UserScoringHistoryItem,
    UserScoringHistoryResponse,
    VulnerabilityScoreResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/scoring", tags=["scoring"])


# ---------------------------------------------------------------------------
# Helpers & Response Format
# ---------------------------------------------------------------------------


def _ok(data: Any, message: str = "") -> dict:
    result: dict = {"success": True, "data": data}
    if message:
        result["message"] = message
    return result


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _strip_tz(dt: datetime) -> datetime:
    return dt.replace(tzinfo=None) if dt.tzinfo else dt


def _get_run_or_404(run_id: int, db: Session) -> ScoringRun:
    run = db.query(ScoringRun).filter(ScoringRun.id == run_id).first()
    if run is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Scoring run not found"
        )
    return run


def _assert_run_org_access(run: ScoringRun, current_user: User) -> None:
    """Enforce org-isolation on a ScoringRun.

    super_admin is allowed.
    org_admin is allowed if run.org_id matches current_user.org_id.
    """
    if current_user.role == "super_admin":
        return
    if run.org_id != current_user.org_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")


# ---------------------------------------------------------------------------
# 1. POST /api/scoring/run
# ---------------------------------------------------------------------------


@router.post("/run", status_code=status.HTTP_201_CREATED)
def trigger_scoring_run(
    body: ScoringRunRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Trigger an on-demand scoring run for an organization.

    Calculates UserBehaviorSnapshots and VulnerabilityScores for all 'member' users.
    """
    target_org_id: int
    if current_user.role == "super_admin":
        target_org_id = body.org_id or current_user.org_id or 0
        if target_org_id == 0:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="super_admin must supply org_id in request body",
            )
    else:
        target_org_id = current_user.org_id

    period_start = _strip_tz(body.period_start)
    period_end = _strip_tz(body.period_end)

    # a. Ensure rule_based_v1 model exists
    model = db.query(ScoringModel).filter(ScoringModel.name == "rule_based_v1").first()
    if model is None:
        model = ScoringModel(
            name="rule_based_v1",
            version="1.0",
            description="Rule-based vulnerability scoring formula v1",
            is_active=True,
        )
        db.add(model)
        db.flush()

    # b. Create ScoringRun row
    run = ScoringRun(
        model_id=model.id,
        org_id=target_org_id,
        run_type="on_demand",
        period_start=period_start,
        period_end=period_end,
        status="running",
        started_at=_utcnow(),
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    # c. Process every user in org with role='member'
    members = (
        db.query(User)
        .filter(User.org_id == target_org_id, User.role == "member")
        .all()
    )

    created_snapshots: list[UserBehaviorSnapshot] = []
    created_scores: list[VulnerabilityScore] = []

    for member in members:
        try:
            # 1. click_rate & report_rate
            targets = (
                db.query(SimulationTarget)
                .filter(
                    SimulationTarget.user_id == member.id,
                    SimulationTarget.created_at >= period_start,
                    SimulationTarget.created_at <= period_end,
                )
                .all()
            )
            total_targets = len(targets)

            if total_targets > 0:
                clicked_cnt = sum(1 for t in targets if t.current_status == "clicked")
                reported_cnt = sum(1 for t in targets if t.current_status == "reported")
                click_rate = round((clicked_cnt / total_targets) * 100.0, 2)
                report_rate = round((reported_cnt / total_targets) * 100.0, 2)
            else:
                click_rate = 0.0
                report_rate = 0.0

            # 2. avg_response_time (seconds)
            avg_response_time = 0.0
            if total_targets > 0:
                target_ids = [t.id for t in targets]
                events = (
                    db.query(SimulationEvent)
                    .filter(SimulationEvent.target_id.in_(target_ids))
                    .order_by(SimulationEvent.occurred_at)
                    .all()
                )
                earliest_event_map: dict[int, datetime] = {}
                for ev in events:
                    if ev.target_id not in earliest_event_map:
                        earliest_event_map[ev.target_id] = ev.occurred_at

                durations: list[float] = []
                for t in targets:
                    if t.id in earliest_event_map:
                        ev_dt = _strip_tz(earliest_event_map[t.id])
                        tg_dt = _strip_tz(t.created_at)
                        delta = (ev_dt - tg_dt).total_seconds()
                        if delta >= 0:
                            durations.append(delta)

                if durations:
                    avg_response_time = round(sum(durations) / len(durations), 2)

            # 3. training_completion
            period_progress = (
                db.query(UserProgress)
                .filter(
                    UserProgress.user_id == member.id,
                    UserProgress.last_accessed_at >= period_start,
                    UserProgress.last_accessed_at <= period_end,
                )
                .all()
            )
            if period_progress:
                training_completion = round(
                    sum(p.completion_percent for p in period_progress)
                    / len(period_progress),
                    2,
                )
            else:
                all_progress = (
                    db.query(UserProgress)
                    .filter(UserProgress.user_id == member.id)
                    .all()
                )
                if all_progress:
                    training_completion = round(
                        sum(p.completion_percent for p in all_progress)
                        / len(all_progress),
                        2,
                    )
                else:
                    training_completion = 0.0

            # 4. quiz_accuracy
            attempts = (
                db.query(UserQuizAttempt)
                .filter(
                    UserQuizAttempt.user_id == member.id,
                    UserQuizAttempt.attempted_at >= period_start,
                    UserQuizAttempt.attempted_at <= period_end,
                )
                .all()
            )
            if attempts:
                correct_cnt = sum(1 for a in attempts if a.is_correct)
                quiz_accuracy = round((correct_cnt / len(attempts)) * 100.0, 2)
            else:
                quiz_accuracy = 0.0

            # 5. trend vs prior snapshot
            prior_snapshot = (
                db.query(UserBehaviorSnapshot)
                .filter(
                    UserBehaviorSnapshot.user_id == member.id,
                    UserBehaviorSnapshot.run_id != run.id,
                )
                .order_by(UserBehaviorSnapshot.created_at.desc())
                .first()
            )

            if prior_snapshot:
                prior_click = prior_snapshot.click_rate or 0.0
                prior_train = prior_snapshot.training_completion or 0.0
                prior_quiz = prior_snapshot.quiz_accuracy or 0.0

                if (
                    (click_rate < prior_click)
                    or (training_completion > prior_train)
                    or (quiz_accuracy > prior_quiz)
                ):
                    trend = "improving"
                elif (
                    (click_rate > prior_click)
                    or (training_completion < prior_train)
                    or (quiz_accuracy < prior_quiz)
                ):
                    trend = "declining"
                else:
                    trend = "stable"
            else:
                trend = "stable"

            # Create UserBehaviorSnapshot
            snapshot = UserBehaviorSnapshot(
                run_id=run.id,
                user_id=member.id,
                org_id=target_org_id,
                click_rate=click_rate,
                report_rate=report_rate,
                avg_response_time=avg_response_time,
                training_completion=training_completion,
                quiz_accuracy=quiz_accuracy,
                trend=trend,
            )
            db.add(snapshot)
            db.flush()

            # Rule-based vulnerability score formula:
            # score = (100 - click_rate) * 0.35 + report_rate * 0.25 + training_completion * 0.20 + quiz_accuracy * 0.20
            raw_score = (
                (100.0 - click_rate) * 0.35
                + report_rate * 0.25
                + training_completion * 0.20
                + quiz_accuracy * 0.20
            )
            score = round(raw_score, 2)

            if score >= 80.0:
                risk_level = "low"
            elif score >= 60.0:
                risk_level = "medium"
            elif score >= 40.0:
                risk_level = "high"
            else:
                risk_level = "critical"

            v_score = VulnerabilityScore(
                snapshot_id=snapshot.id,
                user_id=member.id,
                org_id=target_org_id,
                score=score,
                risk_level=risk_level,
                computed_at=_utcnow(),
            )
            db.add(v_score)
            db.flush()

            created_snapshots.append(snapshot)
            created_scores.append(v_score)

        except Exception as exc:  # noqa: BLE001
            logger.exception("Error calculating score for user %d: %s", member.id, exc)
            db.rollback()
            # re-query run in case rollback cleared session state
            run = db.query(ScoringRun).filter(ScoringRun.id == run.id).first()

    # h. Update ScoringRun to completed
    run.status = "completed"
    run.completed_at = _utcnow()
    db.commit()
    db.refresh(run)

    snapshot_responses = [
        UserBehaviorSnapshotResponse.model_validate(s) for s in run.snapshots
    ]
    score_responses = [
        VulnerabilityScoreResponse.model_validate(v) for v in created_scores
    ]

    detail = ScoringRunDetailResponse(
        id=run.id,
        model_id=run.model_id,
        org_id=run.org_id,
        run_type=str(run.run_type.value if hasattr(run.run_type, "value") else run.run_type),
        period_start=run.period_start,
        period_end=run.period_end,
        status=str(run.status.value if hasattr(run.status, "value") else run.status),
        started_at=run.started_at,
        completed_at=run.completed_at,
        created_at=run.created_at,
        snapshots=snapshot_responses,
        vulnerability_scores=score_responses,
    )

    return _ok(detail.model_dump(), "Scoring run completed successfully")


# ---------------------------------------------------------------------------
# 2. GET /api/scoring/runs
# ---------------------------------------------------------------------------


@router.get("/runs")
def list_scoring_runs(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """List scoring runs for the organization, most recent first."""
    query = db.query(ScoringRun)
    if current_user.role != "super_admin":
        query = query.filter(ScoringRun.org_id == current_user.org_id)

    runs = query.order_by(ScoringRun.created_at.desc()).all()
    res = []
    for r in runs:
        res.append(
            ScoringRunResponse(
                id=r.id,
                model_id=r.model_id,
                org_id=r.org_id,
                run_type=str(r.run_type.value if hasattr(r.run_type, "value") else r.run_type),
                period_start=r.period_start,
                period_end=r.period_end,
                status=str(r.status.value if hasattr(r.status, "value") else r.status),
                started_at=r.started_at,
                completed_at=r.completed_at,
                created_at=r.created_at,
            ).model_dump()
        )
    return _ok(res)


# ---------------------------------------------------------------------------
# 3. GET /api/scoring/runs/{run_id}
# ---------------------------------------------------------------------------


@router.get("/runs/{run_id}")
def get_scoring_run(
    run_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Get a single scoring run with nested snapshots and vulnerability scores."""
    run = _get_run_or_404(run_id, db)
    _assert_run_org_access(run, current_user)

    snapshots = [UserBehaviorSnapshotResponse.model_validate(s) for s in run.snapshots]
    snapshot_ids = [s.id for s in run.snapshots]

    scores_rows = (
        db.query(VulnerabilityScore)
        .filter(VulnerabilityScore.snapshot_id.in_(snapshot_ids))
        .all()
        if snapshot_ids
        else []
    )
    scores = [VulnerabilityScoreResponse.model_validate(v) for v in scores_rows]

    detail = ScoringRunDetailResponse(
        id=run.id,
        model_id=run.model_id,
        org_id=run.org_id,
        run_type=str(run.run_type.value if hasattr(run.run_type, "value") else run.run_type),
        period_start=run.period_start,
        period_end=run.period_end,
        status=str(run.status.value if hasattr(run.status, "value") else run.status),
        started_at=run.started_at,
        completed_at=run.completed_at,
        created_at=run.created_at,
        snapshots=snapshots,
        vulnerability_scores=scores,
    )
    return _ok(detail.model_dump())


# ---------------------------------------------------------------------------
# 4. GET /api/scoring/user/{user_id}/history
# ---------------------------------------------------------------------------


@router.get("/user/{user_id}/history")
def get_user_scoring_history(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get vulnerability scoring history for a user over time."""
    # Permission check:
    # Employees can view their OWN history only
    if current_user.role == "member" and current_user.id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    target_user = db.query(User).filter(User.id == user_id).first()
    if target_user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    # If org_admin, must belong to same org
    if current_user.role == "org_admin" and target_user.org_id != current_user.org_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    snapshots = (
        db.query(UserBehaviorSnapshot)
        .filter(UserBehaviorSnapshot.user_id == user_id)
        .order_by(UserBehaviorSnapshot.created_at.desc())
        .all()
    )

    history_items: list[dict] = []
    for snap in snapshots:
        v_score = (
            db.query(VulnerabilityScore)
            .filter(VulnerabilityScore.snapshot_id == snap.id)
            .first()
        )
        if v_score:
            item = UserScoringHistoryItem(
                snapshot=UserBehaviorSnapshotResponse.model_validate(snap),
                score=VulnerabilityScoreResponse.model_validate(v_score),
            )
            history_items.append(item.model_dump())

    return _ok(
        UserScoringHistoryResponse(
            user_id=user_id,
            history=history_items,
        ).model_dump()
    )


# ---------------------------------------------------------------------------
# 5. GET /api/scoring/org-summary
# ---------------------------------------------------------------------------


@router.get("/org-summary")
def get_org_scoring_summary(
    org_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Return latest VulnerabilityScore for all employees in the org.

    Sorted by score ascending (highest risk first), with risk_level breakdown.
    """
    target_org_id: int
    if current_user.role == "super_admin":
        target_org_id = org_id or current_user.org_id or 1
    else:
        target_org_id = current_user.org_id

    members = (
        db.query(User)
        .filter(User.org_id == target_org_id, User.role == "member")
        .all()
    )

    risk_counts = {"low": 0, "medium": 0, "high": 0, "critical": 0}
    member_scores: list[MemberLatestScore] = []

    member_ids = [m.id for m in members]
    member_map = {m.id: m for m in members}

    if member_ids:
        subq = (
            db.query(
                VulnerabilityScore.user_id,
                func.max(VulnerabilityScore.computed_at).label("max_computed_at"),
            )
            .filter(VulnerabilityScore.user_id.in_(member_ids))
            .group_by(VulnerabilityScore.user_id)
            .subquery()
        )

        latest_scores_and_snaps = (
            db.query(VulnerabilityScore, UserBehaviorSnapshot)
            .join(
                subq,
                (VulnerabilityScore.user_id == subq.c.user_id)
                & (VulnerabilityScore.computed_at == subq.c.max_computed_at),
            )
            .outerjoin(
                UserBehaviorSnapshot,
                VulnerabilityScore.snapshot_id == UserBehaviorSnapshot.id,
            )
            .all()
        )

        seen_users: set[int] = set()
        for v_score, snap in latest_scores_and_snaps:
            if v_score.user_id in seen_users:
                continue
            seen_users.add(v_score.user_id)

            member = member_map.get(v_score.user_id)
            if not member:
                continue

            r_level = str(
                v_score.risk_level.value
                if hasattr(v_score.risk_level, "value")
                else v_score.risk_level
            )
            if r_level in risk_counts:
                risk_counts[r_level] += 1

            trend_val = None
            if snap and snap.trend:
                trend_val = str(
                    snap.trend.value if hasattr(snap.trend, "value") else snap.trend
                )

            member_scores.append(
                MemberLatestScore(
                    user_id=member.id,
                    email=member.email,
                    full_name=member.full_name,
                    score=v_score.score,
                    risk_level=r_level,
                    trend=trend_val,
                    computed_at=v_score.computed_at,
                    snapshot_id=v_score.snapshot_id,
                )
            )

    # Sort by score ascending (lowest score = highest risk first)
    member_scores.sort(key=lambda s: s.score)

    summary = OrgScoringSummaryResponse(
        org_id=target_org_id,
        total_employees=len(members),
        risk_counts=risk_counts,
        employees=member_scores,
    )

    return _ok(summary.model_dump())
