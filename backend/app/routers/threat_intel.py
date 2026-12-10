from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db
from app.models import ThreatIntel, User
from app.schemas import (
    RawThreatDataCreate,
    RawThreatDataResponse,
    ThreatIntelResponse,
)
from app.services.threat_intel_service import (
    get_all_threats,
    get_threat_by_type,
    save_raw_threat,
)

router = APIRouter(prefix="/threat-intel", tags=["threat-intel"])


@router.get("/", response_model=List[ThreatIntelResponse])
def list_processed_threats(
    threat_type: str | None = None,
    db: Session = Depends(get_db),
):
    if threat_type:
        return get_threat_by_type(db, threat_type)
    return get_all_threats(db, org_id=None)


@router.get("/{threat_id}", response_model=ThreatIntelResponse)
def get_processed_threat(
    threat_id: int,
    db: Session = Depends(get_db),
):
    threat = db.query(ThreatIntel).filter(ThreatIntel.id == threat_id).first()
    if threat is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Threat intel not found",
        )
    return threat


@router.post("/raw", response_model=RawThreatDataResponse)
def create_raw_threat(
    threat_in: RawThreatDataCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in ("org_admin", "super_admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )

    return save_raw_threat(
        db,
        source=threat_in.source,
        raw_payload=threat_in.raw_payload,
        url_hash=threat_in.url_hash,
    )
