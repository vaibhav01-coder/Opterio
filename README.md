# 🛡️ Opterio — Cybersecurity & Security Awareness SaaS Platform

Opterio is an enterprise cybersecurity SaaS platform designed to train employees, simulate phishing attacks, assess security risks, generate compliance reports, and manage multi-tenant security operations.

---

## 🚀 Key Features

- 🏢 **Multi-Tenant Architecture**: Complete data isolation and role-based permissions across Organizations, Org Admins, and Super Admins.
- 🎓 **Interactive Employee Training**: Security awareness courses, interactive lesson player with progress tracking, and module quizzes.
- 🎣 **Phishing Simulation Engine**: Author, schedule, and execute simulated phishing campaigns to measure organization vulnerability.
- 🤖 **Sentinel AI Assistant**: Built-in AI chat assistant for employee security guidance and threat inquiry.
- 📊 **Risk & Scoring Engine**: Automated calculation of user and organizational security risk scores based on behavior snapshots.
- 📋 **Compliance Reporting**: Dynamic report template engine for exporting organization-wide compliance summaries.
- 🔐 **Robust Authentication**: JWT access & refresh tokens, Argon2 password hashing, TOTP Multi-Factor Authentication (MFA), and Google OAuth integration.

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React 18 + Vite
- **State Management**: Zustand (with state persistence)
- **Styling**: Tailwind CSS + Custom Design System
- **Form & Validation**: React Hook Form + Zod
- **Icons & Visuals**: Lucide React + Recharts + Framer Motion
- **HTTP Client**: Axios with automated token refresh interceptors

### Backend
- **Framework**: FastAPI (Python 3.10+)
- **Database**: PostgreSQL / SQLite (SQLAlchemy ORM)
- **Authentication**: Passlib (Argon2), PyJWT, PyOTP (MFA/TOTP)
- **Background Tasks**: Report scheduler & async email workers

---

## 📁 Repository Structure

```
auth_system/
├── app/                      # FastAPI Backend
│   ├── core/                 # Auth, JWT, Security & Dependencies
│   ├── models/               # SQLAlchemy Database Models
│   ├── routers/              # API Endpoints (Auth, Org, Courses, Simulations, Reports)
│   ├── schemas/              # Pydantic Schemas
│   └── services/             # Report & Email Services
├── auth-frontend/            # React + Vite Frontend
│   ├── src/
│   │   ├── api/              # Axios Client & Interceptors
│   │   ├── components/       # Reusable UI Components
│   │   ├── pages/            # Employee, Admin & Super-Admin Views
│   │   ├── router/           # React Router Config & Protected Routes
│   │   └── store/            # Zustand Auth & State Stores
│   └── package.json
└── README.md
```

---

## ⚡ Quick Start & Installation

### 1. Backend Setup (FastAPI)

```bash
# Clone the repository
git clone https://github.com/aljan019/Opterio.git
cd Opterio

# Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start FastAPI development server
python -m uvicorn app.main:app --reload --port 8000
```

*The backend API will run at `http://localhost:8000` with interactive OpenAPI docs at `http://localhost:8000/docs`.*

---

### 2. Frontend Setup (React + Vite)

```bash
cd auth-frontend

# Install node dependencies
npm install

# Start Vite dev server
npm run dev
```

*The frontend application will run at `http://localhost:5173`.*

---

## 🔑 Demo Login Credentials

The platform comes pre-seeded with quick-fill demo accounts:

| Role | Portal | Email | Password |
| :--- | :--- | :--- | :--- |
| **Employee** | `/app/login` | `employee@acme.com` | `Employee123!` |
| **Org Admin** | `/admin/login` | `admin@acme.com` | `Admin@123` |
| **Super Admin** | `/admin/login` | `super@opterio.com` | `Super123!` |

---

## 🧪 Testing & Verification

- **Run Frontend Production Build:** `npm run build` inside `auth-frontend`
- **Run Backend Tests:** `pytest` inside root directory

---

## 🤝 Contributors

- **[vaibhav01-coder](https://github.com/vaibhav01-coder)** — Lead Developer & Contributor
- **[aljan019](https://github.com/aljan019)** — Collaborator & Repository Owner
