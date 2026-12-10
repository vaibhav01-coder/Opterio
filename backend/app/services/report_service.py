"""Core report-generation service.

Provides generate_company_report() — the single source of truth for
computing and persisting a company-level Report with its sections and
metrics.  Both the API endpoint (POST /api/reports/generate) and the
monthly scheduler import and call this function so the business logic
is never duplicated.
"""

import logging
from datetime import datetime, timezone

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

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Internal computation helpers (pure functions — no DB writes)
# ---------------------------------------------------------------------------


def _strip_tz(dt: datetime) -> datetime:
    """Return a naive datetime (UTC) from an aware or naive one."""
    return dt.replace(tzinfo=None) if dt.tzinfo else dt


def compute_training_metrics(
    db: Session,
    org_id: int,
    period_start: datetime,
    period_end: datetime,
    user_id: int | None = None,
) -> dict[str, float | None]:
    """Avg completion % and avg quiz accuracy for an org within a period.

    Pass user_id to scope the calculation to a single employee.
    """
    ps, pe = _strip_tz(period_start), _strip_tz(period_end)

    prog_q = (
        db.query(UserProgress)
        .join(User, UserProgress.user_id == User.id)
        .filter(
            User.org_id == org_id,
            UserProgress.last_accessed_at >= ps,
            UserProgress.last_accessed_at <= pe,
        )
    )
    if user_id is not None:
        prog_q = prog_q.filter(UserProgress.user_id == user_id)
    prog_rows = prog_q.all()

    avg_completion: float | None = (
        round(sum(p.completion_percent for p in prog_rows) / len(prog_rows), 2)
        if prog_rows
        else None
    )

    quiz_q = (
        db.query(UserQuizAttempt)
        .join(User, UserQuizAttempt.user_id == User.id)
        .filter(
            User.org_id == org_id,
            UserQuizAttempt.attempted_at >= ps,
            UserQuizAttempt.attempted_at <= pe,
        )
    )
    if user_id is not None:
        quiz_q = quiz_q.filter(UserQuizAttempt.user_id == user_id)
    quiz_rows = quiz_q.all()

    avg_quiz: float | None = (
        round(sum(1 for a in quiz_rows if a.is_correct) / len(quiz_rows) * 100, 2)
        if quiz_rows
        else None
    )

    return {"avg_completion_pct": avg_completion, "avg_quiz_accuracy_pct": avg_quiz}


def compute_simulation_metrics(
    db: Session,
    org_id: int,
    period_start: datetime,
    period_end: datetime,
    user_id: int | None = None,
) -> dict[str, float | None]:
    """Simulation summary metrics for an org within a period."""
    ps, pe = _strip_tz(period_start), _strip_tz(period_end)

    sim_ids = [
        s.id
        for s in db.query(Simulation).filter(
            Simulation.org_id == org_id,
            Simulation.sent_at >= ps,
            Simulation.sent_at <= pe,
        ).all()
    ]
    total_simulations = len(sim_ids)

    if not sim_ids:
        return {"total_simulations": 0.0, "click_rate_pct": None, "report_rate_pct": None}

    target_q = db.query(SimulationTarget).filter(
        SimulationTarget.simulation_id.in_(sim_ids)
    )
    if user_id is not None:
        target_q = target_q.filter(SimulationTarget.user_id == user_id)
    targets = target_q.all()
    total_targets = len(targets)

    if total_targets == 0:
        return {
            "total_simulations": float(total_simulations),
            "click_rate_pct": None,
            "report_rate_pct": None,
        }

    clicked = sum(1 for t in targets if t.current_status == "clicked")
    reported = sum(1 for t in targets if t.current_status == "reported")

    return {
        "total_simulations": float(total_simulations),
        "click_rate_pct": round(clicked / total_targets * 100, 2),
        "report_rate_pct": round(reported / total_targets * 100, 2),
    }


def compute_campaign_metrics(
    db: Session,
    campaign: Campaign,
) -> dict[str, float | None]:
    """Performance metrics for a specific campaign."""
    sim_ids = [s.id for s in campaign.simulations]

    if not sim_ids:
        return {
            "total_targets": 0.0,
            "click_rate_pct": None,
            "report_rate_pct": None,
            "avg_time_to_click_s": None,
        }

    targets = (
        db.query(SimulationTarget)
        .filter(SimulationTarget.simulation_id.in_(sim_ids))
        .all()
    )
    total_targets = len(targets)

    if total_targets == 0:
        return {
            "total_targets": 0.0,
            "click_rate_pct": None,
            "report_rate_pct": None,
            "avg_time_to_click_s": None,
        }

    clicked = sum(1 for t in targets if t.current_status == "clicked")
    reported = sum(1 for t in targets if t.current_status == "reported")

    target_ids = [t.id for t in targets]
    target_sim_map = {t.id: t.simulation_id for t in targets}
    sim_sent_map: dict[int, datetime | None] = {s.id: s.sent_at for s in campaign.simulations}

    click_events = (
        db.query(SimulationEvent)
        .filter(
            SimulationEvent.target_id.in_(target_ids),
            SimulationEvent.event_type == "clicked",
        )
        .order_by(SimulationEvent.occurred_at)
        .all()
    )

    earliest_click: dict[int, datetime] = {}
    for ev in click_events:
        if ev.target_id not in earliest_click:
            earliest_click[ev.target_id] = ev.occurred_at

    click_times: list[float] = []
    for tid, clicked_at in earliest_click.items():
        sim_id = target_sim_map.get(tid)
        sent_at = sim_sent_map.get(sim_id) if sim_id else None
        if sent_at and clicked_at:
            delta = (clicked_at - sent_at).total_seconds()
            if delta >= 0:
                click_times.append(delta)

    return {
        "total_targets": float(total_targets),
        "click_rate_pct": round(clicked / total_targets * 100, 2),
        "report_rate_pct": round(reported / total_targets * 100, 2),
        "avg_time_to_click_s": (
            round(sum(click_times) / len(click_times), 2) if click_times else None
        ),
    }


# ---------------------------------------------------------------------------
# Shared report-generation entry point
# ---------------------------------------------------------------------------


def _fmt(value: float | None, unit: str = "%") -> str:
    """Format a metric value for display, falling back to 'No data'."""
    if value is None:
        return "No data"
    if unit == "%":
        return f"{value:.1f}%"
    return str(int(value))


def generate_company_report(
    db: Session,
    org_id: int,
    period_start: datetime,
    period_end: datetime,
    generated_by_user_id: int | None = None,
    template_id: int | None = None,
) -> Report:
    """Create and persist a company-level Report with Training + Simulation sections.

    This is the single source of truth for company report generation.
    Called by both:
      - POST /api/reports/generate  (via the router)
      - generate_and_send_monthly_reports()  (via the scheduler)

    Returns the committed, refreshed Report ORM object (with sections
    and metrics loaded).
    """
    ps = _strip_tz(period_start)
    pe = _strip_tz(period_end)

    report = Report(
        org_id=org_id,
        template_id=template_id,
        generated_by=generated_by_user_id,
        report_type="company",
        period_start=ps,
        period_end=pe,
    )
    db.add(report)
    db.flush()

    # ── Section 1: Training Summary ────────────────────────────────────────
    sec_training = ReportSection(report_id=report.id, title="Training Summary", order_index=1)
    db.add(sec_training)
    db.flush()

    tm = compute_training_metrics(db, org_id, ps, pe)
    db.add_all([
        ReportMetric(
            section_id=sec_training.id,
            label="Average Completion %",
            value=tm["avg_completion_pct"],
            value_text=_fmt(tm["avg_completion_pct"], "%"),
            unit="%",
        ),
        ReportMetric(
            section_id=sec_training.id,
            label="Average Quiz Accuracy",
            value=tm["avg_quiz_accuracy_pct"],
            value_text=_fmt(tm["avg_quiz_accuracy_pct"], "%"),
            unit="%",
        ),
    ])

    # ── Section 2: Simulation Summary ─────────────────────────────────────
    sec_sim = ReportSection(report_id=report.id, title="Simulation Summary", order_index=2)
    db.add(sec_sim)
    db.flush()

    sm = compute_simulation_metrics(db, org_id, ps, pe)
    db.add_all([
        ReportMetric(
            section_id=sec_sim.id,
            label="Total Simulations Sent",
            value=sm["total_simulations"],
            value_text=_fmt(sm["total_simulations"], "int"),
            unit=None,
        ),
        ReportMetric(
            section_id=sec_sim.id,
            label="Click Rate",
            value=sm["click_rate_pct"],
            value_text=_fmt(sm["click_rate_pct"], "%"),
            unit="%",
        ),
        ReportMetric(
            section_id=sec_sim.id,
            label="Report Rate",
            value=sm["report_rate_pct"],
            value_text=_fmt(sm["report_rate_pct"], "%"),
            unit="%",
        ),
    ])

    db.commit()
    db.refresh(report)
    logger.info(
        "Company report generated: id=%d org_id=%d period=%s–%s",
        report.id,
        org_id,
        ps.date(),
        pe.date(),
    )
    return report
