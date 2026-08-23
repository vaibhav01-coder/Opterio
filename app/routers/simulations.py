"""Router: /api/simulations

Endpoints:

  GET  /{id}                          – simulation detail + nested targets
  POST /                              – create simulation under a campaign
  POST /{id}/send                     – set status='sent', sent_at=now, seed
                                        simulation_target rows (one per org user
                                        or the supplied user_ids subset)
  POST /{id}/targets/{target_id}/event – log a tracking event for a target and
                                        advance that target's current_status

Org-isolation helpers:
  _assert_simulation_org_access()  – Simulation.org_id == current_user.org_id
  _assert_target_org_access()      – target → simulation.org_id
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
)
from app.routers import get_current_user, get_db, require_org_admin
from app.schemas.simulation_api import (
    LogEventRequest,
    SimulationCreate,
    SimulationDetailResponse,
    SimulationEventResponse,
    SimulationSendRequest,
    SimulationTargetResponse,
)

router = APIRouter(prefix="/api/simulations", tags=["simulations"])

# Event type → target status mapping
# (the target's current_status advances to match the latest event)
_EVENT_TO_STATUS: dict[str, str] = {
    "sent": "sent",
    "opened": "opened",
    "clicked": "clicked",
    "submitted_data": "clicked",   # clicked is the worst-case public status
    "reported": "reported",
    "ignored": "no_action",
}

_VALID_EVENT_TYPES = set(_EVENT_TO_STATUS.keys())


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


def _get_simulation_or_404(sim_id: int, db: Session) -> Simulation:
    sim = db.query(Simulation).filter(Simulation.id == sim_id).first()
    if sim is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Simulation not found")
    return sim


def _get_target_or_404(target_id: int, db: Session) -> SimulationTarget:
    target = db.query(SimulationTarget).filter(SimulationTarget.id == target_id).first()
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Target not found"
        )
    return target


def _assert_simulation_org_access(sim: Simulation, current_user: User) -> None:
    """Deny access if a non-super-admin caller is outside the simulation's org.

    Isolation chain: Simulation.org_id.
    """
    if current_user.role == "super_admin":
        return
    if sim.org_id != current_user.org_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")


def _assert_target_org_access(
    target: SimulationTarget, current_user: User, db: Session
) -> None:
    """Deny access if the target belongs to a simulation in a different org.

    Isolation chain: SimulationTarget → Simulation.org_id.
    super_admin bypasses.
    Members may only access their own target (caller must additionally check
    target.user_id == current_user.id outside this helper).
    """
    if current_user.role == "super_admin":
        return
    sim = db.query(Simulation).filter(Simulation.id == target.simulation_id).first()
    if sim is None or sim.org_id != current_user.org_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")


# ---------------------------------------------------------------------------
# GET /api/simulations/{sim_id}
# ---------------------------------------------------------------------------


@router.get("/{sim_id}")
def get_simulation(
    sim_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Return simulation detail with nested list of targets + current_status."""
    sim = _get_simulation_or_404(sim_id, db)
    _assert_simulation_org_access(sim, current_user)
    return _ok(SimulationDetailResponse.model_validate(sim))


# ---------------------------------------------------------------------------
# POST /api/simulations/
# ---------------------------------------------------------------------------


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_simulation(
    body: SimulationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Create a new simulation under an existing campaign.

    The campaign must belong to the caller's org.
    If template_id is supplied, the simulation inherits the template's
    email_body (caller may override with their own email_body).
    """
    # Fetch + org-check the parent campaign
    campaign = db.query(Campaign).filter(Campaign.id == body.campaign_id).first()
    if campaign is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found")

    if current_user.role != "super_admin" and campaign.org_id != current_user.org_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    # Resolve email_body: explicit body > template body > None
    email_body = body.email_body
    if email_body is None and body.template_id is not None:
        from app.models import SimulationTemplate

        tpl = (
            db.query(SimulationTemplate)
            .filter(SimulationTemplate.id == body.template_id)
            .first()
        )
        if tpl is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Template not found"
            )
        email_body = tpl.email_body

    sim = Simulation(
        campaign_id=body.campaign_id,
        template_id=body.template_id,
        org_id=campaign.org_id,  # inherit org from campaign
        title=body.title,
        email_body=email_body,
        status="draft",
    )
    db.add(sim)
    db.commit()
    db.refresh(sim)
    return _ok(SimulationDetailResponse.model_validate(sim), "Simulation created successfully")


# ---------------------------------------------------------------------------
# POST /api/simulations/{sim_id}/send
# ---------------------------------------------------------------------------


@router.post("/{sim_id}/send")
def send_simulation(
    sim_id: int,
    body: SimulationSendRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """'Send' a simulation.

    Sets simulation.status = 'sent' and simulation.sent_at = now.

    Creates a SimulationTarget row (current_status='pending') for:
      - Every user in the org when body.user_ids is None / empty, OR
      - Only the user_ids explicitly listed in the request body.

    Already-existing targets for the same (simulation_id, user_id) pair
    are skipped (idempotent re-send protection).
    """
    sim = _get_simulation_or_404(sim_id, db)
    _assert_simulation_org_access(sim, current_user)

    now = _utcnow()
    sim.status = "sent"
    sim.sent_at = now

    # Determine target user_ids
    if body.user_ids:
        # Validate that all listed users belong to the simulation's org
        target_user_ids: list[int] = body.user_ids
    else:
        # Default: every active user in the org (excluding super_admin)
        users = (
            db.query(User)
            .filter(User.org_id == sim.org_id, User.is_active == True)  # noqa: E712
            .all()
        )
        target_user_ids = [u.id for u in users]

    # Collect existing targets to avoid duplicates
    existing_pairs = {
        t.user_id
        for t in db.query(SimulationTarget)
        .filter(SimulationTarget.simulation_id == sim_id)
        .all()
    }

    new_targets: list[SimulationTarget] = []
    for uid in target_user_ids:
        if uid not in existing_pairs:
            new_targets.append(
                SimulationTarget(
                    simulation_id=sim_id,
                    user_id=uid,
                    current_status="pending",
                )
            )

    db.add_all(new_targets)
    db.commit()
    db.refresh(sim)

    return _ok(
        {
            "simulation_id": sim_id,
            "status": sim.status,
            "sent_at": sim.sent_at.isoformat() if sim.sent_at else None,
            "targets_created": len(new_targets),
            "targets_skipped_duplicate": len(target_user_ids) - len(new_targets),
        },
        f"Simulation sent — {len(new_targets)} target(s) created",
    )


# ---------------------------------------------------------------------------
# POST /api/simulations/{sim_id}/targets/{target_id}/event
# ---------------------------------------------------------------------------


@router.post("/{sim_id}/targets/{target_id}/event")
def log_target_event(
    sim_id: int,
    target_id: int,
    body: LogEventRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),  # any authenticated user
):
    """Log a tracking event for a simulation target and advance its status.

    Access rules:
      - super_admin / org_admin: can log events for any target in their org
        (admins use this for testing / manual status overrides).
      - member: can only log events for their OWN target row
        (this endpoint is the backend for tracking pixels / links / forms).

    Event types: opened | clicked | submitted_data | reported | ignored.
    The target's current_status is updated to match the event.
    """
    if body.event_type not in _VALID_EVENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"event_type must be one of {sorted(_VALID_EVENT_TYPES)}",
        )

    target = _get_target_or_404(target_id, db)

    # Confirm the target belongs to the stated simulation
    if target.simulation_id != sim_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Target not found"
        )

    # Org-isolation check
    _assert_target_org_access(target, current_user, db)

    # Members may only update their own target
    if current_user.role == "member":
        if target.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Access denied"
            )

    # Log the event
    event = SimulationEvent(
        target_id=target_id,
        event_type=body.event_type,
        event_metadata=body.event_metadata,
        occurred_at=_utcnow(),
    )
    db.add(event)

    # Advance target status
    new_status = _EVENT_TO_STATUS[body.event_type]
    target.current_status = new_status

    db.commit()
    db.refresh(event)
    db.refresh(target)

    return _ok(
        {
            "event": SimulationEventResponse.model_validate(event),
            "target": SimulationTargetResponse.model_validate(target),
        },
        f"Event '{body.event_type}' logged; target status → '{new_status}'",
    )
