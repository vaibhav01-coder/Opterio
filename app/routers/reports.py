"""Router: /api/reports

Endpoints:

  GET  /                  – list reports for org (org_admin+)
  GET  /{id}              – full report detail with nested sections + metrics (org_admin+)
  POST /generate          – generate a new computed report (org_admin+)
  DELETE /{id}            – delete a report and its sections/metrics (org_admin+)

Report types and their computed metrics
────────────────────────────────────────
"company"
  Aggregated across ALL org employees within period_start..period_end.

  Section "Training Summary":
    • avg_completion_pct   – mean of user_progress.completion_percent
    • avg_quiz_accuracy    – % of is_correct=True in user_quiz_attempts

  Section "Simulation Summary":
    • total_simulations    – distinct simulations sent within the org+period
    • click_rate_pct       – targets with status 'clicked' / total targets × 100
    • report_rate_pct      – targets with status 'reported' / total targets × 100

"employee"
  Same two sections as "company" but scoped to a single user_id.
  Requires body.user_id.

"campaign"
  Scoped to a specific campaign.  Requires body.campaign_id.

  Section "Campaign Performance":
    • total_targets        – count of simulation_targets
    • click_rate_pct       – clicked / total × 100
    • report_rate_pct      – reported / total × 100
    • avg_time_to_click_s  – seconds from simulation.sent_at to first
                             'clicked' event per target, averaged across
                             all targets that clicked

Org-isolation: _assert_report_org_access() checks Report.org_id.
"""

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import (
    Campaign,
    Simulation,
    SimulationEvent,
    SimulationTarget,
    User,
    UserProgress,
    UserQuizAttempt,
)
from app.models.reports import Report, ReportMetric, ReportSection
from app.routers import get_db, require_org_admin, require_super_admin
from app.schemas.reports_api import (
    ReportDetailResponse,
    ReportGenerateRequest,
    ReportResponse,
)
from app.services.report_service import (
    compute_campaign_metrics,
    compute_simulation_metrics,
    compute_training_metrics,
    generate_company_report,
)

router = APIRouter(prefix="/api/reports", tags=["reports"])

_VALID_REPORT_TYPES = {"employee", "company", "campaign"}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _ok(data: Any, message: str = "") -> dict:
    result: dict = {"success": True, "data": data}
    if message:
        result["message"] = message
    return result


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _get_report_or_404(report_id: int, db: Session) -> Report:
    report = db.query(Report).filter(Report.id == report_id).first()
    if report is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Report not found"
        )
    return report


def _assert_report_org_access(report: Report, current_user: User) -> None:
    """Deny access when a non-super-admin touches another org's report.

    Isolation chain: Report.org_id.
    """
    if current_user.role == "super_admin":
        return
    if report.org_id != current_user.org_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")


def _add_metric(
    section: ReportSection,
    label: str,
    value: float | None,
    value_text: str | None = None,
    unit: str | None = None,
) -> ReportMetric:
    """Construct a ReportMetric attached to a section (not yet committed)."""
    m = ReportMetric(
        section_id=section.id,
        label=label,
        value=value,
        value_text=value_text,
        unit=unit,
    )
    return m


# NOTE: _compute_training_metrics, _compute_simulation_metrics, and
# _compute_campaign_metrics have been moved to app/services/report_service.py
# and re-exported here under their original private names for backward
# compatibility within this module.
_compute_training_metrics = compute_training_metrics
_compute_simulation_metrics = compute_simulation_metrics
_compute_campaign_metrics = compute_campaign_metrics


# ---------------------------------------------------------------------------
# GET /api/reports/
# ---------------------------------------------------------------------------


@router.get("/")
def list_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """List reports for the caller's org.

    super_admin: sees all reports.
    org_admin:   sees only their org's reports.
    """
    query = db.query(Report)
    if current_user.role != "super_admin":
        query = query.filter(Report.org_id == current_user.org_id)

    reports = query.order_by(Report.created_at.desc()).all()
    return _ok([ReportResponse.model_validate(r) for r in reports])


# ---------------------------------------------------------------------------
# GET /api/reports/{report_id}
# ---------------------------------------------------------------------------


@router.get("/{report_id}")
def get_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Return a full report with nested sections and metrics."""
    report = _get_report_or_404(report_id, db)
    _assert_report_org_access(report, current_user)
    return _ok(ReportDetailResponse.model_validate(report))


# ---------------------------------------------------------------------------
# POST /api/reports/generate
# ---------------------------------------------------------------------------


@router.post("/generate", status_code=status.HTTP_201_CREATED)
def generate_report(
    body: ReportGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Generate a new computed report and persist all sections + metrics.

    Supported report_types:
      "company"   — aggregate all org employees within the period.
      "employee"  — single employee (requires body.user_id).
      "campaign"  — campaign performance (requires body.campaign_id).
    """
    if body.report_type not in _VALID_REPORT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"report_type must be one of {sorted(_VALID_REPORT_TYPES)}",
        )

    # Determine target org
    org_id: int
    if current_user.role == "super_admin":
        # super_admin can pass body.org_id explicitly; otherwise falls back to their
        # own org_id (which may be None for a global super_admin).
        org_id = body.org_id or current_user.org_id or 0  # 0 overridden below for campaign/employee
    else:
        org_id = current_user.org_id

    # For company reports with a super_admin that has no org, require explicit org_id
    if body.report_type == "company" and org_id == 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="super_admin must supply org_id in the request body for company reports",
        )

    # ── Validate type-specific fields ─────────────────────────────────────
    target_user: User | None = None
    campaign: Campaign | None = None

    if body.report_type == "employee":
        if body.user_id is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="user_id is required for report_type='employee'",
            )
        target_user = db.query(User).filter(User.id == body.user_id).first()
        if target_user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        # Enforce org access: org_admin can only report on their own org's users
        if current_user.role != "super_admin" and target_user.org_id != current_user.org_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        org_id = target_user.org_id or org_id

    elif body.report_type == "campaign":
        if body.campaign_id is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="campaign_id is required for report_type='campaign'",
            )
        campaign = db.query(Campaign).filter(Campaign.id == body.campaign_id).first()
        if campaign is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found"
            )
        if current_user.role != "super_admin" and campaign.org_id != current_user.org_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
        org_id = campaign.org_id

    # ── Create the Report row ──────────────────────────────────────────────
    report = Report(
        org_id=org_id,
        template_id=body.template_id,
        generated_by=current_user.id,
        report_type=body.report_type,
        period_start=body.period_start,
        period_end=body.period_end,
    )
    db.add(report)
    db.flush()  # get report.id without full commit

    # ── Build sections based on report_type ───────────────────────────────
    period_start = body.period_start.replace(tzinfo=None) if body.period_start.tzinfo else body.period_start
    period_end = body.period_end.replace(tzinfo=None) if body.period_end.tzinfo else body.period_end

    if body.report_type in ("company", "employee"):
        uid = target_user.id if target_user else None

        # Section 1 — Training Summary
        sec_training = ReportSection(
            report_id=report.id,
            title="Training Summary",
            order_index=1,
        )
        db.add(sec_training)
        db.flush()

        training_m = _compute_training_metrics(db, org_id, period_start, period_end, uid)
        db.add_all([
            ReportMetric(
                section_id=sec_training.id,
                label="Average Completion %",
                value=training_m["avg_completion_pct"],
                value_text=(
                    f"{training_m['avg_completion_pct']:.1f}%"
                    if training_m["avg_completion_pct"] is not None
                    else "No data"
                ),
                unit="%",
            ),
            ReportMetric(
                section_id=sec_training.id,
                label="Average Quiz Accuracy",
                value=training_m["avg_quiz_accuracy_pct"],
                value_text=(
                    f"{training_m['avg_quiz_accuracy_pct']:.1f}%"
                    if training_m["avg_quiz_accuracy_pct"] is not None
                    else "No data"
                ),
                unit="%",
            ),
        ])

        # Section 2 — Simulation Summary
        sec_sim = ReportSection(
            report_id=report.id,
            title="Simulation Summary",
            order_index=2,
        )
        db.add(sec_sim)
        db.flush()

        sim_m = _compute_simulation_metrics(db, org_id, period_start, period_end, uid)
        db.add_all([
            ReportMetric(
                section_id=sec_sim.id,
                label="Total Simulations Sent",
                value=sim_m["total_simulations"],
                value_text=str(int(sim_m["total_simulations"])) if sim_m["total_simulations"] is not None else "0",
                unit=None,
            ),
            ReportMetric(
                section_id=sec_sim.id,
                label="Click Rate",
                value=sim_m["click_rate_pct"],
                value_text=(
                    f"{sim_m['click_rate_pct']:.1f}%"
                    if sim_m["click_rate_pct"] is not None
                    else "No data"
                ),
                unit="%",
            ),
            ReportMetric(
                section_id=sec_sim.id,
                label="Report Rate",
                value=sim_m["report_rate_pct"],
                value_text=(
                    f"{sim_m['report_rate_pct']:.1f}%"
                    if sim_m["report_rate_pct"] is not None
                    else "No data"
                ),
                unit="%",
            ),
        ])

    elif body.report_type == "campaign":
        sec_camp = ReportSection(
            report_id=report.id,
            title="Campaign Performance",
            order_index=1,
        )
        db.add(sec_camp)
        db.flush()

        camp_m = _compute_campaign_metrics(db, campaign)
        db.add_all([
            ReportMetric(
                section_id=sec_camp.id,
                label="Total Targets",
                value=camp_m["total_targets"],
                value_text=str(int(camp_m["total_targets"])) if camp_m["total_targets"] is not None else "0",
                unit=None,
            ),
            ReportMetric(
                section_id=sec_camp.id,
                label="Click Rate",
                value=camp_m["click_rate_pct"],
                value_text=(
                    f"{camp_m['click_rate_pct']:.1f}%"
                    if camp_m["click_rate_pct"] is not None
                    else "No data"
                ),
                unit="%",
            ),
            ReportMetric(
                section_id=sec_camp.id,
                label="Report Rate",
                value=camp_m["report_rate_pct"],
                value_text=(
                    f"{camp_m['report_rate_pct']:.1f}%"
                    if camp_m["report_rate_pct"] is not None
                    else "No data"
                ),
                unit="%",
            ),
            ReportMetric(
                section_id=sec_camp.id,
                label="Avg Time to Click",
                value=camp_m["avg_time_to_click_s"],
                value_text=(
                    f"{camp_m['avg_time_to_click_s']:.0f}s"
                    if camp_m["avg_time_to_click_s"] is not None
                    else "No data"
                ),
                unit="seconds",
            ),
        ])

    db.commit()
    db.refresh(report)

    return _ok(
        ReportDetailResponse.model_validate(report),
        f"{body.report_type.capitalize()} report generated successfully",
    )


# ---------------------------------------------------------------------------
# DELETE /api/reports/{report_id}
# ---------------------------------------------------------------------------


@router.delete("/{report_id}", status_code=status.HTTP_200_OK)
def delete_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Delete a report along with all its sections and metrics."""
    report = _get_report_or_404(report_id, db)
    _assert_report_org_access(report, current_user)

    db.delete(report)
    db.commit()
    return _ok(None, f"Report {report_id} deleted successfully")


# ---------------------------------------------------------------------------
# POST /api/reports/trigger-monthly-job  (super_admin only — manual test)
# ---------------------------------------------------------------------------


@router.post("/trigger-monthly-job", status_code=status.HTTP_200_OK)
def trigger_monthly_report_job(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin),
):
    """Manually trigger the monthly report generation + email job.

    Identical to the cron-scheduled job but runs immediately.
    Use this to test the full pipeline without waiting for the 1st of
    next month.

    Returns the scheduler summary:
      {orgs_processed, emails_sent, emails_failed, errors,
       period_start, period_end}
    """
    from app.services.report_scheduler import generate_and_send_monthly_reports

    summary = generate_and_send_monthly_reports(db)
    return _ok(
        summary,
        (
            f"Monthly report job completed — "
            f"{summary['orgs_processed']} org(s) processed, "
            f"{summary['emails_sent']} email(s) sent, "
            f"{summary['emails_failed']} failed"
        ),
    )

