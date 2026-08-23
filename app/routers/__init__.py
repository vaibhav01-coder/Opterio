from typing import Annotated, Generator

import base64
import hashlib
import httpx
import io
import secrets
from datetime import datetime, timedelta, timezone

import pyotp
import qrcode
from authlib.integrations.httpx_client import OAuth2Client
from fastapi import APIRouter, Depends, HTTPException, Path, Request, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core import (
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI,
    REFRESH_TOKEN_EXPIRE_DAYS,
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_reset_token,
    generate_mfa_secret,
    hash_password,
    verify_password,
    verify_totp,
)
from app.database import SessionLocal
from app.models import PasswordResetToken, RefreshToken, User
from app.schemas import (
    LoginRequest,
    MFALoginRequest,
    MFASetupResponse,
    MFAVerifyRequest,
    PasswordResetConfirm,
    PasswordResetRequest,
    RefreshRequest,
    TokenResponse,
    UserCreate,
    UserResponse,
)
from app.main import limiter

router = APIRouter(prefix="/auth", tags=["auth"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    payload = decode_token(token)
    if payload.get("type") != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type",
        )

    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    return user


def require_super_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "super_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )
    return current_user


def require_org_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role not in ("org_admin", "super_admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )
    return current_user


def require_same_org(
    target_org_id: Annotated[int, Path(alias="org_id")],
    current_user: User = Depends(get_current_user),
) -> None:
    if current_user.role != "super_admin" and current_user.org_id != target_org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )


def _refresh_token_expires_at() -> datetime:
    return datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)


def _hash_refresh_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _hash_reset_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _create_token_pair(user_id: int) -> tuple[str, str]:
    access_token = create_access_token({"sub": str(user_id)})
    refresh_token = create_refresh_token(
        {"sub": str(user_id), "jti": secrets.token_urlsafe(32)}
    )
    return access_token, refresh_token


def _create_token_pair_for_user(user: User) -> tuple[str, str]:
    access_token = create_access_token(
        {
            "sub": str(user.id),
            "role": user.role,
            "org_id": user.org_id,
        }
    )
    refresh_token = create_refresh_token(
        {"sub": str(user.id), "jti": secrets.token_urlsafe(32)}
    )
    return access_token, refresh_token


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("3/minute")
def register(request: Request, user_in: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    user = User(
        email=user_in.email,
        hashed_password=hash_password(user_in.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=TokenResponse)
@limiter.limit("5/minute")
def login(request: Request, login_in: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_in.email).first()
    if user is None or not verify_password(login_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    access_token, refresh_token = _create_token_pair_for_user(user)

    db.add(
        RefreshToken(
            token_hash=_hash_refresh_token(refresh_token),
            user_id=user.id,
            expires_at=_refresh_token_expires_at(),
        )
    )
    db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh(refresh_in: RefreshRequest, db: Session = Depends(get_db)):
    payload = decode_token(refresh_in.refresh_token)
    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type",
        )

    stored = (
        db.query(RefreshToken)
        .filter(
            RefreshToken.token_hash == _hash_refresh_token(refresh_in.refresh_token)
        )
        .first()
    )
    if stored is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token not found",
        )
    if stored.is_revoked:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token has been revoked",
        )

    expires_at = stored.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token expired",
        )

    stored.is_revoked = True

    user = db.query(User).filter(User.id == stored.user_id).first()
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    access_token, refresh_token = _create_token_pair_for_user(user)

    db.add(
        RefreshToken(
            token_hash=_hash_refresh_token(refresh_token),
            user_id=stored.user_id,
            expires_at=_refresh_token_expires_at(),
        )
    )
    db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.post("/logout")
def logout(
    refresh_in: RefreshRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stored = (
        db.query(RefreshToken)
        .filter(
            RefreshToken.token_hash == _hash_refresh_token(refresh_in.refresh_token)
        )
        .first()
    )
    if stored is not None and not stored.is_revoked:
        stored.is_revoked = True
        db.commit()

    return {"message": "Logged out successfully"}


@router.post("/forgot-password")
@limiter.limit("3/minute")
def forgot_password(
    request: Request, reset_in: PasswordResetRequest, db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == reset_in.email).first()
    if user is not None:
        token = generate_reset_token()
        db.add(
            PasswordResetToken(
                token_hash=_hash_reset_token(token),
                user_id=user.id,
                expires_at=datetime.now(timezone.utc) + timedelta(minutes=15),
            )
        )
        db.commit()
        print(f"[DEV] Password reset token for {user.email}: {token}")

    return {"message": "If that email is registered you will receive a reset link shortly"}


@router.post("/reset-password")
@limiter.limit("5/minute")
def reset_password(
    request: Request, reset_in: PasswordResetConfirm, db: Session = Depends(get_db)
):
    stored = (
        db.query(PasswordResetToken)
        .filter(PasswordResetToken.token_hash == _hash_reset_token(reset_in.token))
        .first()
    )
    if stored is None or stored.is_used:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )

    expires_at = stored.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )

    user = db.query(User).filter(User.id == stored.user_id).first()
    user.hashed_password = hash_password(reset_in.new_password)
    stored.is_used = True
    db.commit()

    return {"message": "Password reset successful"}


@router.get("/google/login")
def google_login():
    state = secrets.token_urlsafe(16)
    client = OAuth2Client(
        client_id=GOOGLE_CLIENT_ID,
        client_secret=GOOGLE_CLIENT_SECRET,
        redirect_uri=GOOGLE_REDIRECT_URI,
        scope="openid email profile",
    )
    authorization_url, _ = client.create_authorization_url(
        "https://accounts.google.com/o/oauth2/v2/auth",
        state=state,
        response_type="code",
        access_type="offline",
    )
    return {"authorization_url": authorization_url}


@router.get("/google/callback", response_model=TokenResponse)
def google_callback(code: str, state: str, db: Session = Depends(get_db)):
    client = OAuth2Client(
        client_id=GOOGLE_CLIENT_ID,
        client_secret=GOOGLE_CLIENT_SECRET,
        redirect_uri=GOOGLE_REDIRECT_URI,
    )
    token_response = client.fetch_token(
        "https://oauth2.googleapis.com/token",
        code=code,
        grant_type="authorization_code",
    )

    userinfo_response = httpx.get(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        headers={"Authorization": f"Bearer {token_response['access_token']}"},
    )
    userinfo_response.raise_for_status()
    user_info = userinfo_response.json()

    email = user_info["email"]
    name = user_info.get("name")

    user = db.query(User).filter(User.email == email).first()
    if user is None:
        user = User(
            email=email,
            hashed_password="",
            is_verified=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    access_token, refresh_token = _create_token_pair_for_user(user)

    db.add(
        RefreshToken(
            token_hash=_hash_refresh_token(refresh_token),
            user_id=user.id,
            expires_at=_refresh_token_expires_at(),
        )
    )
    db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.post("/mfa/setup", response_model=MFASetupResponse)
def mfa_setup(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.mfa_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="MFA already enabled",
        )

    secret = generate_mfa_secret()
    current_user.mfa_secret = secret
    db.commit()

    uri = pyotp.TOTP(secret).provisioning_uri(
        name=current_user.email,
        issuer_name="AuthSystem",
    )
    img = qrcode.make(uri)
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    qr_code = base64.b64encode(buffer.getvalue()).decode()

    return MFASetupResponse(secret=secret, qr_code=qr_code)


@router.post("/mfa/verify")
def mfa_verify(
    verify_in: MFAVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user.mfa_secret:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="MFA setup not initiated",
        )

    if not verify_totp(current_user.mfa_secret, verify_in.totp_code):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid TOTP code",
        )

    current_user.mfa_enabled = True
    db.commit()

    return {"message": "MFA enabled successfully"}


@router.post("/mfa/login", response_model=TokenResponse)
def mfa_login(login_in: MFALoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == login_in.email).first()
    if user is None or not verify_password(login_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    if not user.mfa_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="MFA not enabled for this account",
        )

    if not verify_totp(user.mfa_secret, login_in.totp_code):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid TOTP code",
        )

    access_token, refresh_token = _create_token_pair_for_user(user)

    db.add(
        RefreshToken(
            token_hash=_hash_refresh_token(refresh_token),
            user_id=user.id,
            expires_at=_refresh_token_expires_at(),
        )
    )
    db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.get("/me", response_model=UserResponse)
def read_current_user(current_user: User = Depends(get_current_user)):
    return current_user
