"""Router: /api/campaigns

CRUD for Campaign.  Restricted to org_admin / super_admin.

GET /{id} returns the campaign with a nested list of its simulations
(SimulationSummary) so the client can see what simulations belong to the
campaign at a glance.

PUT /{id} supports arbitrary field updates including status transitions
(draft → scheduled → running → completed).  No enforcement of transition
order is imposed here — that can be added later as a business-rule layer.

Org-isolation:
  _assert_campaign_org_access() checks Campaign.org_id == current_user.org_id.
  super_admin bypasses.
"""

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import Campaign, User
from app.routers import get_db, require_org_admin
from app.schemas.simulation_api import (
    CampaignCreate,
    CampaignDetailResponse,
    CampaignResponse,
    CampaignUpdate,
)

router = APIRouter(prefix="/api/campaigns", tags=["campaigns"])

# Valid campaign status values (kept in sync with the DB ENUM)
_VALID_STATUSES = {"draft", "scheduled", "running", "completed"}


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


def _get_campaign_or_404(campaign_id: int, db: Session) -> Campaign:
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if campaign is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Campaign not found")
    return campaign


def _assert_campaign_org_access(campaign: Campaign, current_user: User) -> None:
    """Deny access when a non-super-admin touches another org's campaign.

    Isolation chain: Campaign.org_id.
    """
    if current_user.role == "super_admin":
        return
    if campaign.org_id != current_user.org_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")


# ---------------------------------------------------------------------------
# GET /api/campaigns/
# ---------------------------------------------------------------------------


@router.get("/")
def list_campaigns(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """List campaigns for the current org.

    super_admin: sees all campaigns across every org.
    org_admin:   sees only their org's campaigns.
    """
    query = db.query(Campaign)

    if current_user.role != "super_admin":
        query = query.filter(Campaign.org_id == current_user.org_id)

    campaigns = query.order_by(Campaign.created_at.desc()).all()
    return _ok([CampaignResponse.model_validate(c) for c in campaigns])


# ---------------------------------------------------------------------------
# GET /api/campaigns/{campaign_id}
# ---------------------------------------------------------------------------


@router.get("/{campaign_id}")
def get_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Return a single campaign with its nested list of simulations."""
    campaign = _get_campaign_or_404(campaign_id, db)
    _assert_campaign_org_access(campaign, current_user)
    return _ok(CampaignDetailResponse.model_validate(campaign))


# ---------------------------------------------------------------------------
# POST /api/campaigns/
# ---------------------------------------------------------------------------


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_campaign(
    body: CampaignCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Create a new campaign.

    org_admin: pinned to their own org.
    super_admin: may supply org_id to target any org.
    """
    if body.status not in _VALID_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"status must be one of {sorted(_VALID_STATUSES)}",
        )

    org_id = body.org_id if current_user.role == "super_admin" else current_user.org_id
    if org_id is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="org_id is required",
        )

    campaign = Campaign(
        org_id=org_id,
        name=body.name,
        description=body.description,
        status=body.status,
        scheduled_at=body.scheduled_at,
        template_id=body.template_id,
        created_by=current_user.id,
    )
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    return _ok(CampaignResponse.model_validate(campaign), "Campaign created successfully")


# ---------------------------------------------------------------------------
# PUT /api/campaigns/{campaign_id}
# ---------------------------------------------------------------------------


@router.put("/{campaign_id}")
def update_campaign(
    campaign_id: int,
    body: CampaignUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Update campaign fields including status transitions.

    Accepted status values: draft | scheduled | running | completed.
    No enforced ordering — all transitions are accepted.
    """
    campaign = _get_campaign_or_404(campaign_id, db)
    _assert_campaign_org_access(campaign, current_user)

    if body.status is not None and body.status not in _VALID_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"status must be one of {sorted(_VALID_STATUSES)}",
        )

    if body.name is not None:
        campaign.name = body.name
    if body.description is not None:
        campaign.description = body.description
    if body.status is not None:
        campaign.status = body.status
    if body.scheduled_at is not None:
        campaign.scheduled_at = body.scheduled_at
    if body.template_id is not None:
        campaign.template_id = body.template_id

    db.commit()
    db.refresh(campaign)
    return _ok(CampaignResponse.model_validate(campaign), "Campaign updated successfully")
