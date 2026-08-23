import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app import models  # noqa: F401
from app.core import CORS_ORIGINS
from app.database import Base, SessionLocal, engine

limiter = Limiter(key_func=get_remote_address)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# APScheduler — monthly report cron job
# ---------------------------------------------------------------------------
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger

scheduler = BackgroundScheduler(timezone="UTC")


def _run_monthly_reports_job() -> None:
    """Scheduler callback: creates its own DB session (not request-scoped)."""
    from app.services.report_scheduler import generate_and_send_monthly_reports

    db = SessionLocal()
    try:
        logger.info("[Scheduler] Monthly report job starting…")
        summary = generate_and_send_monthly_reports(db)
        logger.info("[Scheduler] Monthly report job done: %s", summary)
    except Exception as exc:  # noqa: BLE001
        logger.exception("[Scheduler] Monthly report job failed: %s", exc)
    finally:
        db.close()


app = FastAPI()

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|172\.15\.0\.\d+)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self' 'unsafe-inline' cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' cdn.jsdelivr.net; img-src 'self' data:"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


from app.routers import router as auth_router
from app.routers.org import router as org_router
from app.routers.threat_intel import router as threat_intel_router
from app.routers.chat import router as chat_router
from app.routers.courses import router as courses_router
from app.routers.modules import router as modules_router
from app.routers.lessons import router as lessons_router
from app.routers.progress import router as progress_router
from app.routers.quiz_questions import router as quiz_questions_router
from app.routers.simulation_templates import router as simulation_templates_router
from app.routers.campaigns import router as campaigns_router
from app.routers.simulations import router as simulations_router
from app.routers.report_templates import router as report_templates_router
from app.routers.reports import router as reports_router
from app.routers.scoring import router as scoring_router

Base.metadata.create_all(bind=engine)


# ---------------------------------------------------------------------------
# Startup / shutdown: register scheduler with FastAPI lifecycle
# ---------------------------------------------------------------------------


@app.on_event("startup")
def startup_scheduler() -> None:
    scheduler.add_job(
        _run_monthly_reports_job,
        trigger=CronTrigger(day=1, hour=6, minute=0, timezone="UTC"),
        id="monthly_reports",
        name="Monthly company report generation + email",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(
        "[Scheduler] Started — monthly report job scheduled for 1st of every month at 06:00 UTC"
    )


@app.on_event("shutdown")
def shutdown_scheduler() -> None:
    if scheduler.running:
        scheduler.shutdown(wait=False)
        logger.info("[Scheduler] Shut down cleanly")

app.include_router(auth_router)
app.include_router(org_router, prefix="/orgs", tags=["orgs"])
app.include_router(threat_intel_router)
app.include_router(chat_router)
app.include_router(courses_router)
app.include_router(modules_router)
app.include_router(lessons_router)
app.include_router(progress_router)
app.include_router(quiz_questions_router)
app.include_router(simulation_templates_router)
app.include_router(campaigns_router)
app.include_router(simulations_router)
app.include_router(report_templates_router)
app.include_router(reports_router)
app.include_router(scoring_router)


@app.get("/")
def read_root():
    return {"status": "ok"}
