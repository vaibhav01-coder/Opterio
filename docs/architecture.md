# Opterio Architecture Overview

Opterio is a multi-tenant cybersecurity awareness and phishing simulation SaaS platform structured as a two-service monorepo:

## 1. Frontend (`frontend/`)
- **Stack:** React 19, Vite 8, Tailwind CSS v4, React Router v7, Zustand, Axios, Recharts, Framer Motion.
- **API Client:** `frontend/src/api/client.js` configures a single Axios instance pointing to `import.meta.env.VITE_API_URL` (default `http://127.0.0.1:8000`).
  - Automatically attaches `Authorization: Bearer <access_token>` from Zustand (`authStore`).
  - Handles `401` token refresh via `POST /auth/refresh`.
- **Portals & Roles:**
  - Public Marketing & Auth (`/`, `/app/login`, `/admin/login`)
  - Employee Portal (`/employee/*`, role `member`)
  - Organization Admin Portal (`/admin/*`, role `org_admin`)
  - Super Admin Console (`/super-admin/*`, role `super_admin`)

## 2. Backend (`backend/`)
- **Stack:** FastAPI, SQLAlchemy 2, Pydantic v2, Uvicorn, Argon2 (`passlib`), PyJWT/`python-jose`, PyOTP (MFA), APScheduler.
- **Entrypoint:** `backend/app/main.py` (`uvicorn app.main:app`).
- **Environment:** `backend/app/database.py`, `backend/app/core/__init__.py`, and `backend/app/services/email_service.py` load `backend/.env` explicitly via `python-dotenv`.
- **Multi-Tenant Isolation:** Every organization-scoped resource (`courses`, `modules`, `lessons`, `quiz_questions`, `campaigns`, `simulations`, `reports`, `scoring`) resolves ownership up to `org_id` and rejects cross-org access with HTTP `403` (unless `role == "super_admin"`).

## 3. Database (Supabase PostgreSQL)
- **Connection:** Configured via `DATABASE_URL` in `backend/.env` using SQLAlchemy `QueuePool` (`pool_pre_ping=True`, `pool_recycle=300`).
- **Schema:** Managed via SQLAlchemy models in `backend/app/models/` and idempotent migration/seed scripts in `backend/scripts/` and `backend/app/migrations/`.
