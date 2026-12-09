# CareerOrbit AI

**CareerOrbit AI** is a full-stack, AI-guided career navigation and skill-building platform built with **Next.js**, **FastAPI**, and **PostgreSQL**. It helps students and early-career engineers benchmark their current skills against target roles, identify high-impact skill gaps, generate adaptive multi-phase learning roadmaps, execute daily missions, and simulate career trajectories.

---

## Key Features

- **Structured Onboarding & Skill Inventory:** Captures academic background, target career role, daily learning bandwidth, and normalized skill proficiency levels.
- **Career Role Matching Engine:** Ranks target roles against a user's skill graph using weighted skill scoring and alias matching.
- **Live Skill Gap Analyzer:** Breaks down missing, partial, and matched skills by priority with realistic learning-effort estimates.
- **Adaptive Learning Roadmap:** Generates phased, week-by-week execution roadmaps scaled to the user's daily study commitment, with live progress recalculation.
- **Daily Missions & Streak Tracking:** Auto-generates daily actionable tasks linked to active roadmap milestones and tracks consecutive learning streaks.
- **Career Twin Simulator:** Models baseline, accelerated, and role-switch growth scenarios based on skill velocity and study pace.
- **Progress Analytics & Orbit Score:** Computes a live readiness score and deduplicated activity feed across skills, roadmap tasks, and missions.

---

## Security & Authentication Architecture

CareerOrbit AI implements production-grade authentication and session management rather than stateless client-side tokens:

- **Strict 6-Digit OTP Email Verification:** New accounts remain unverified (`403 EMAIL_NOT_VERIFIED` on login) until verified with a 6-digit OTP delivered via SMTP (Brevo) or console mode.
- **Hardened OTP Lifecycle:** OTP codes are HMAC/SHA-256 hashed in PostgreSQL, expire after 10 minutes, enforce a 60-second resend cooldown, and lock after 5 invalid attempts.
- **Password Recovery with Session Revocation:** Forgot/reset password verifies a 6-digit reset OTP, updates the password hash, and immediately revokes all active sessions across devices.
- **Argon2id Password Hashing:** Passwords are hashed using `argon2-cffi` with automatic rehash upgrades and dummy verification to prevent timing-based email enumeration.
- **Stateful HTTP-Only Cookie Sessions + CSRF Protection:** Session tokens are stored as SHA-256 hashes in PostgreSQL, delivered via `HttpOnly` cookies, and paired with per-session `X-CSRF-Token` validation on state-changing requests.
- **Rate Limiting & Sanitized Error Handling:** Per-IP and per-email rate limiters protect auth endpoints, while validation handlers strip raw user inputs from error responses.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16 (App Router, Turbopack), React, TypeScript, Tailwind CSS |
| **Backend** | FastAPI, Python 3.11+, Pydantic v2, SQLAlchemy 2.0, Alembic |
| **Database** | PostgreSQL (Neon-ready in production) |
| **Security & Email** | Argon2id (`argon2-cffi`), HTTP-only Sessions, CSRF Tokens, Brevo SMTP |
| **Testing** | Pytest, Starlette `TestClient`, Transactional PostgreSQL Rollback Fixtures |

---

## Repository Structure

```text
CareerOrbit AI/
├── backend/
│   ├── alembic/                # Database schema migrations
│   ├── app/
│   │   ├── api/v1/             # Versioned REST endpoints (auth, onboarding, careers, skill-gap, roadmap, missions, career-twin, progress)
│   │   ├── core/               # Settings, Argon2id/OTP security, rate limiter, structured logging, exception handlers
│   │   ├── db/                 # SQLAlchemy engine & session management
│   │   ├── models/             # PostgreSQL ORM models
│   │   ├── schemas/            # Strict Pydantic request/response contracts
│   │   └── services/           # Domain business logic & SMTP email service
│   ├── tests/                  # Automated integration & security test suite
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/                # Next.js App Router pages ((auth) & (dashboard) route groups)
│   │   ├── components/         # Reusable UI & layout components
│   │   ├── context/            # AuthContext session & CSRF state provider
│   │   └── lib/                # Typed fetch wrapper with automatic CSRF header injection
│   └── package.json
├── .gitignore
└── README.md
```

---

## Local Development Setup

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 15+

### 1. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Update DATABASE_URL (and SMTP credentials if testing real email delivery) in backend/.env

alembic upgrade head
uvicorn app.main:app --reload
```
Backend API runs at `http://127.0.0.1:8000` (Swagger docs at `http://127.0.0.1:8000/docs`).

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:3000`.

### 3. Running Automated Tests
```bash
cd backend
pytest -q
```