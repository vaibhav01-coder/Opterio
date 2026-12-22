# Opterio — Cybersecurity Awareness & Phishing Simulation Platform

Opterio is a multi-tenant cybersecurity awareness training, phishing simulation, risk-scoring, and compliance reporting SaaS platform.

## Folder Map

```text
.
├── backend/
│   ├── .env.example          # Backend environment variable template
│   ├── requirements.txt      # Python dependencies
│   ├── app/                  # FastAPI application (main.py, database.py, models, schemas, routers, services)
│   ├── scripts/              # One-off migration and seed scripts
│   └── tests/                # Pytest & verification scripts
├── frontend/
│   ├── .env.example          # Frontend environment variable template
│   ├── package.json          # Node dependencies & scripts
│   ├── vite.config.js        # Vite + Tailwind configuration
│   └── src/
│       ├── api/              # Axios client & token refresh interceptors
│       ├── components/       # Shared UI & layout components
│       ├── hooks/            # Custom React hooks
│       ├── layouts/          # Page layout wrappers
│       ├── lib/              # Shared config helpers
│       ├── pages/            # auth/, marketing/, employee/, admin/, super-admin/
│       ├── router/           # React Router routes & role guards
│       ├── store/            # Zustand auth store
│       ├── styles/           # theme.css, index.css, components.css, App.css
│       └── utils/            # Frontend utilities
├── docs/
│   ├── architecture.md       # System architecture overview
│   ├── RESTRUCTURE_LOG.md    # Monorepo restructure change log
│   └── notes/                # Historical design/prompt notes
└── README.md
```

## Setup

### Prerequisites
- Python 3.10+
- Node.js 20+ & npm
- PostgreSQL (e.g. Supabase)

### 1. Backend Setup (`backend/`)

1. Copy `backend/.env.example` to `backend/.env` and fill in your values.
2. Create a virtual environment, install dependencies, and start Uvicorn from `backend/`:

```bash
cd backend
python -m venv ../.venv
source ../.venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API docs will be available at `http://127.0.0.1:8000/docs`.

### 2. Frontend Setup (`frontend/`)

1. Copy `frontend/.env.example` to `frontend/.env.local` if needed.
2. Install dependencies and start the Vite dev server from `frontend/`:

```bash
cd frontend
npm ci
npm run dev
```

The frontend will be available at `http://127.0.0.1:5173`.

## Required Environment Variables

### Backend (`backend/.env`)
- `DATABASE_URL`
- `SECRET_KEY`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`
- `CORS_ORIGINS`
- `SENDGRID_API_KEY` *(optional)*
- `SENDER_EMAIL` *(optional)*

### Frontend (`frontend/.env.local`)
- `VITE_API_URL`

## User Roles

| Role | Portal | Description |
| :--- | :--- | :--- |
| `member` | `/app/login` → `/employee` | Employees completing training courses, quizzes, and Sentinel AI chat. |
| `org_admin` | `/admin/login` → `/admin` | Organization admins managing employees, courses, phishing campaigns, and reports. |
| `super_admin` | `/admin/login` → `/super-admin` | Platform operators managing organizations, global users, and system settings. |
