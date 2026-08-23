"""Router: /api/simulation-templates

Full CRUD for SimulationTemplate.  Restricted to org_admin / super_admin only —
these records contain the raw phishing/pretexting content and must never be
exposed to regular members.

Org-isolation:
  - super_admin may pass org_id in the request body to target any org;
    omitting org_id means the template is global (org_id = NULL).
  - org_admin is always pinned to their own org.
  - _assert_template_org_access() enforces the same rule on read/update/delete.
"""

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import SimulationTemplate, User
from app.routers import get_db, require_org_admin
from app.schemas.simulation_api import (
    SimulationTemplateCreate,
    SimulationTemplateResponse,
    SimulationTemplateUpdate,
)

router = APIRouter(prefix="/api/simulation-templates", tags=["simulation-templates"])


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


def _get_template_or_404(template_id: int, db: Session) -> SimulationTemplate:
    tpl = db.query(SimulationTemplate).filter(SimulationTemplate.id == template_id).first()
    if tpl is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")
    return tpl


def _assert_template_org_access(
    template: SimulationTemplate, current_user: User
) -> None:
    """super_admin bypasses.  org_admin can only access templates for their own org
    (or global templates where org_id IS NULL — shared read-only base templates).
    For write operations the caller must additionally check org_id is not None before
    allowing edits, but for reads we allow access to org_id-NULL templates.
    """
    if current_user.role == "super_admin":
        return
    # org_id NULL → global template, readable by any org_admin
    if template.org_id is None:
        return
    if template.org_id != current_user.org_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")


# ---------------------------------------------------------------------------
# GET /api/simulation-templates/
# ---------------------------------------------------------------------------


@router.get("/")
def list_templates(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """List simulation templates visible to the caller's org.

    super_admin: all templates across every org (including global ones).
    org_admin:   templates where org_id == their org OR org_id IS NULL (global).
    """
    query = db.query(SimulationTemplate)

    if current_user.role != "super_admin":
        query = query.filter(
            (SimulationTemplate.org_id == current_user.org_id)
            | (SimulationTemplate.org_id.is_(None))
        )

    templates = query.order_by(SimulationTemplate.created_at.desc()).all()
    return _ok([SimulationTemplateResponse.model_validate(t) for t in templates])


# ---------------------------------------------------------------------------
# GET /api/simulation-templates/{template_id}
# ---------------------------------------------------------------------------


@router.get("/{template_id}")
def get_template(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Return a single template."""
    tpl = _get_template_or_404(template_id, db)
    _assert_template_org_access(tpl, current_user)
    return _ok(SimulationTemplateResponse.model_validate(tpl))


# ---------------------------------------------------------------------------
# POST /api/simulation-templates/
# ---------------------------------------------------------------------------


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_template(
    body: SimulationTemplateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Create a new simulation template.

    org_admin: pinned to their own org.
    super_admin: may supply org_id (None = global).
    """
    if current_user.role == "super_admin":
        org_id = body.org_id  # None → global
    else:
        org_id = current_user.org_id

    tpl = SimulationTemplate(
        org_id=org_id,
        name=body.name,
        attack_type=body.attack_type,
        email_subject=body.email_subject,
        email_body=body.email_body,
        difficulty=body.difficulty,
        is_active=body.is_active,
    )
    db.add(tpl)
    db.commit()
    db.refresh(tpl)
    return _ok(SimulationTemplateResponse.model_validate(tpl), "Template created successfully")


# ---------------------------------------------------------------------------
# PUT /api/simulation-templates/{template_id}
# ---------------------------------------------------------------------------


@router.put("/{template_id}")
def update_template(
    template_id: int,
    body: SimulationTemplateUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Update an existing template.  Requires org_admin+."""
    tpl = _get_template_or_404(template_id, db)
    _assert_template_org_access(tpl, current_user)

    # Prevent org_admin from editing global (NULL org_id) templates
    if current_user.role != "super_admin" and tpl.org_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Global templates can only be edited by super_admin",
        )

    if body.name is not None:
        tpl.name = body.name
    if body.attack_type is not None:
        tpl.attack_type = body.attack_type
    if body.email_subject is not None:
        tpl.email_subject = body.email_subject
    if body.email_body is not None:
        tpl.email_body = body.email_body
    if body.difficulty is not None:
        tpl.difficulty = body.difficulty
    if body.is_active is not None:
        tpl.is_active = body.is_active

    db.commit()
    db.refresh(tpl)
    return _ok(SimulationTemplateResponse.model_validate(tpl), "Template updated successfully")


# ---------------------------------------------------------------------------
# DELETE /api/simulation-templates/{template_id}
# ---------------------------------------------------------------------------


@router.delete("/{template_id}", status_code=status.HTTP_200_OK)
def delete_template(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Delete a template.  Requires org_admin+."""
    tpl = _get_template_or_404(template_id, db)
    _assert_template_org_access(tpl, current_user)

    if current_user.role != "super_admin" and tpl.org_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Global templates can only be deleted by super_admin",
        )

    db.delete(tpl)
    db.commit()
    return _ok(None, f"Template '{tpl.name}' deleted successfully")
