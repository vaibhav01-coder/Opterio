"""Router: /api/report-templates

Full CRUD for ReportTemplate.  All endpoints require org_admin or super_admin.

Org-isolation:
  - super_admin may pass org_id in the body to scope the template to any org
    (None = global template).
  - org_admin is always pinned to their own org.
  - _assert_template_org_access() enforces access on read / update / delete:
      - super_admin: always allowed.
      - org_admin: allowed when template.org_id == their org, OR when
        template.org_id IS NULL (global / shared template — readable but
        only super_admin can mutate those).
"""

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import User
from app.models.reports import ReportTemplate
from app.routers import get_db, require_org_admin
from app.schemas.reports_api import (
    ReportTemplateCreate,
    ReportTemplateResponse,
    ReportTemplateUpdate,
)

router = APIRouter(prefix="/api/report-templates", tags=["report-templates"])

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


def _get_template_or_404(template_id: int, db: Session) -> ReportTemplate:
    tpl = db.query(ReportTemplate).filter(ReportTemplate.id == template_id).first()
    if tpl is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Report template not found"
        )
    return tpl


def _assert_template_org_access(tpl: ReportTemplate, current_user: User) -> None:
    """Deny access when a non-super-admin tries to read another org's template.

    Isolation chain: ReportTemplate.org_id.
    Global templates (org_id IS NULL) are readable by any org_admin.
    """
    if current_user.role == "super_admin":
        return
    if tpl.org_id is None:
        return  # global template — any org_admin can see it
    if tpl.org_id != current_user.org_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")


def _assert_template_mutable(tpl: ReportTemplate, current_user: User) -> None:
    """Prevent org_admin from mutating global (org_id=NULL) templates."""
    if current_user.role == "super_admin":
        return
    if tpl.org_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Global report templates can only be edited by super_admin",
        )


# ---------------------------------------------------------------------------
# GET /api/report-templates/
# ---------------------------------------------------------------------------


@router.get("/")
def list_report_templates(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """List report templates visible to the caller.

    super_admin: all templates.
    org_admin:   templates where org_id == their org OR org_id IS NULL.
    """
    query = db.query(ReportTemplate)

    if current_user.role != "super_admin":
        query = query.filter(
            (ReportTemplate.org_id == current_user.org_id)
            | (ReportTemplate.org_id.is_(None))
        )

    templates = query.order_by(ReportTemplate.created_at.desc()).all()
    return _ok([ReportTemplateResponse.model_validate(t) for t in templates])


# ---------------------------------------------------------------------------
# GET /api/report-templates/{template_id}
# ---------------------------------------------------------------------------


@router.get("/{template_id}")
def get_report_template(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Return a single report template."""
    tpl = _get_template_or_404(template_id, db)
    _assert_template_org_access(tpl, current_user)
    return _ok(ReportTemplateResponse.model_validate(tpl))


# ---------------------------------------------------------------------------
# POST /api/report-templates/
# ---------------------------------------------------------------------------


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_report_template(
    body: ReportTemplateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Create a new report template."""
    if body.report_type not in _VALID_REPORT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"report_type must be one of {sorted(_VALID_REPORT_TYPES)}",
        )

    org_id = body.org_id if current_user.role == "super_admin" else current_user.org_id

    tpl = ReportTemplate(
        org_id=org_id,
        name=body.name,
        report_type=body.report_type,
        description=body.description,
    )
    db.add(tpl)
    db.commit()
    db.refresh(tpl)
    return _ok(
        ReportTemplateResponse.model_validate(tpl), "Report template created successfully"
    )


# ---------------------------------------------------------------------------
# PUT /api/report-templates/{template_id}
# ---------------------------------------------------------------------------


@router.put("/{template_id}")
def update_report_template(
    template_id: int,
    body: ReportTemplateUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Update an existing report template."""
    tpl = _get_template_or_404(template_id, db)
    _assert_template_org_access(tpl, current_user)
    _assert_template_mutable(tpl, current_user)

    if body.report_type is not None and body.report_type not in _VALID_REPORT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"report_type must be one of {sorted(_VALID_REPORT_TYPES)}",
        )

    if body.name is not None:
        tpl.name = body.name
    if body.report_type is not None:
        tpl.report_type = body.report_type
    if body.description is not None:
        tpl.description = body.description

    db.commit()
    db.refresh(tpl)
    return _ok(
        ReportTemplateResponse.model_validate(tpl), "Report template updated successfully"
    )


# ---------------------------------------------------------------------------
# DELETE /api/report-templates/{template_id}
# ---------------------------------------------------------------------------


@router.delete("/{template_id}", status_code=status.HTTP_200_OK)
def delete_report_template(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Delete a report template."""
    tpl = _get_template_or_404(template_id, db)
    _assert_template_org_access(tpl, current_user)
    _assert_template_mutable(tpl, current_user)

    db.delete(tpl)
    db.commit()
    return _ok(None, f"Report template '{tpl.name}' deleted successfully")
