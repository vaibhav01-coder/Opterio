from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str | None = None
    provider: str | None = None
    provider_id: str | None = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str | None = None
    is_active: bool
    is_verified: bool
    role: str
    org_id: int | None = None
    provider: str | None = None
    provider_id: str | None = None
    created_at: datetime | None = None


class OrgCreate(BaseModel):
    name: str
    industry: str | None = None
    plan: str | None = "free"
    slug: str | None = None


class OrgResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    industry: str | None = None
    plan: str | None = None
    slug: str | None = None
    is_active: bool
    created_at: datetime


class RoleUpdate(BaseModel):
    role: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str = Field(min_length=8)


class MFASetupResponse(BaseModel):
    secret: str
    qr_code: str


class MFAVerifyRequest(BaseModel):
    totp_code: str


class MFALoginRequest(BaseModel):
    email: str
    password: str
    totp_code: str


from app.schemas.threat_intel import (  # noqa: E402
    RawThreatDataCreate,
    RawThreatDataResponse,
    ThreatIntelCreate,
    ThreatIntelResponse,
)
from app.schemas.training import (  # noqa: E402
    LessonResponse,
    UserLessonProgressCreate,
    UserLessonProgressResponse,
    UserProgressResponse,
)
from app.schemas.chat import (  # noqa: E402
    ChatSessionCreate,
    ChatSessionResponse,
)
from app.schemas.quiz import (  # noqa: E402
    QuizQuestionCreate,
    QuizQuestionResponse,
)
from app.schemas.courses import (  # noqa: E402
    CourseCreate,
    CourseUpdate,
    CourseResponse,
    CourseDetailResponse,
)
from app.schemas.modules import (  # noqa: E402
    ModuleCreate,
    ModuleUpdate,
    ModuleResponse,
    ModuleDetailResponse,
)
from app.schemas.lessons import (  # noqa: E402
    LessonCreate,
    LessonUpdate,
    LessonResponse,
    LessonDetailResponse,
    ContentBlockCreate,
    ContentBlockResponse,
)
from app.schemas.progress import (  # noqa: E402
    LessonCompleteRequest,
    QuizSubmission,
    QuizResult,
    ProgressResponse,
    CourseProgressResponse,
)
