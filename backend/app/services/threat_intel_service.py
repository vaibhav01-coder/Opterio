from typing import Any

from sqlalchemy.orm import Session

from app.models import RawThreatData, ThreatIntel


def save_raw_threat(
    db: Session,
    source: str,
    raw_payload: dict[str, Any],
    url_hash: str,
) -> RawThreatData:
    existing = (
        db.query(RawThreatData)
        .filter(RawThreatData.url_hash == url_hash)
        .first()
    )
    if existing is not None:
        return existing

    raw_threat = RawThreatData(
        source=source,
        raw_payload=raw_payload,
        url_hash=url_hash,
    )
    db.add(raw_threat)
    db.commit()
    db.refresh(raw_threat)
    return raw_threat


def process_threat(
    db: Session,
    raw_data_id: int,
    threat_type: str,
    severity: int,
    summary: str,
    tags: str | None,
) -> ThreatIntel:
    threat = ThreatIntel(
        raw_data_id=raw_data_id,
        threat_type=threat_type,
        severity=severity,
        summary=summary,
        tags=tags,
    )
    db.add(threat)
    db.commit()
    db.refresh(threat)
    return threat


def get_all_threats(db: Session, org_id: int | None = None) -> list[ThreatIntel]:
    _ = org_id
    return (
        db.query(ThreatIntel)
        .order_by(ThreatIntel.processed_at.desc())
        .all()
    )


def get_threat_by_type(db: Session, threat_type: str) -> list[ThreatIntel]:
    return (
        db.query(ThreatIntel)
        .filter(ThreatIntel.threat_type == threat_type)
        .order_by(ThreatIntel.processed_at.desc())
        .all()
    )
