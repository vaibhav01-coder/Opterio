from typing import List

import re
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import Organization, User
from app.routers import (
    get_db,
    require_org_admin,
    require_same_org,
    require_super_admin,
)
from app.schemas import OrgCreate, OrgResponse, RoleUpdate, UserCreate, UserResponse
from app.core import hash_password

router = APIRouter()


def generate_slug(name: str) -> str:
    slug = name.lower().strip()
    slug = re.sub(r"[^a-z0-9\s-]", "", slug)
    slug = re.sub(r"[\s-]+", "-", slug).strip("-")
    return slug or secrets.token_hex(3)


def unique_org_slug(db: Session, name: str, slug: str | None = None) -> str:
    base_slug = generate_slug(slug or name)
    candidate = base_slug

    while db.query(Organization).filter(Organization.slug == candidate).first():
        candidate = f"{base_slug}-{secrets.token_hex(3)}"

    return candidate


@router.post("", response_model=OrgResponse, status_code=status.HTTP_201_CREATED)
def create_organization(
    org_in: OrgCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin),
):
    existing = db.query(Organization).filter(Organization.name == org_in.name).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Organization name already taken",
        )

    org = Organization(
        name=org_in.name,
        industry=org_in.industry,
        plan=org_in.plan,
        slug=unique_org_slug(db, org_in.name, org_in.slug),
    )
    db.add(org)
    db.commit()
    db.refresh(org)
    return org


@router.get("", response_model=List[OrgResponse])
def list_organizations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin),
):
    return db.query(Organization).all()


@router.post("/{org_id}/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_org_user(
    org_id: int,
    user_in: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
    _: None = Depends(require_same_org),
):
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    org = db.query(Organization).filter(Organization.id == org_id).first()
    if org is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found",
        )

    user = User(
        email=user_in.email,
        hashed_password=hash_password(user_in.password),
        role="member",
        org_id=org_id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.get("/{org_id}/users", response_model=List[UserResponse])
def list_org_users(
    org_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
    _: None = Depends(require_same_org),
):
    return db.query(User).filter(User.org_id == org_id).all()


@router.patch("/{org_id}/users/{user_id}/role", response_model=UserResponse)
def update_user_role(
    org_id: int,
    user_id: int,
    role_in: RoleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
    _: None = Depends(require_same_org),
):
    if role_in.role not in ("member", "org_admin"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role must be 'member' or 'admin'",
        )

    user = db.query(User).filter(User.id == user_id, User.org_id == org_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    user.role = role_in.role
    db.commit()
    db.refresh(user)
    return user
