# Eventra — Incubyte Event Ticket Booking

Eventra is a full-stack event ticket booking assessment project. It combines a React customer/admin frontend with a FastAPI API and PostgreSQL persistence.

## Features

- Customer registration, sign-in, event discovery/search, ticket booking, booking history, and cancellation.
- Admin event management and seat-inventory operations.
- JWT authentication with CUSTOMER and ADMIN roles.
- Transactional booking and cancellation rules to protect seat availability.

## Technology

- **Frontend:** React, TypeScript, Vite, Tailwind CSS v4, React Router, Axios, Vitest, React Testing Library.
- **Backend:** Python 3.12, FastAPI, SQLAlchemy, Alembic, Pytest, JWT, Argon2.
- **Database:** PostgreSQL, run locally with Docker Compose.

## Architecture

The frontend SPA calls the FastAPI REST API through a centralized Axios client. FastAPI routes delegate business rules to services, which use SQLAlchemy models and PostgreSQL transactions. Alembic manages schema migrations.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md), and [docs/API.md](docs/API.md). The running API's interactive OpenAPI page is at `http://localhost:8000/docs`.

## Local setup

Prerequisites: Python 3.12, Node.js/npm, and Docker with Docker Compose.

### PostgreSQL

From the repository root, copy `backend/.env.example` to `backend/.env`. Replace the local database password placeholders and set a strong `JWT_SECRET_KEY` (at least 32 characters). Keep `.env` local; never commit secrets.

```powershell
Copy-Item backend\.env.example backend\.env
docker compose up -d postgres
```

### Backend

```powershell
Set-Location backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

The API listens on `http://localhost:8000`; database and CORS settings are read from environment variables / `backend/.env`.

### Frontend

In another terminal:

```powershell
Set-Location frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

The frontend runs at `http://localhost:5173`. `VITE_API_BASE_URL` defaults to the local API URL shown in `.env.example`.

## Tests and checks

Run frontend checks from `frontend`:

```powershell
npm run test
npm run lint
npm run build
```

Run backend checks from `backend`:

```powershell
.\.venv\Scripts\python.exe -m pytest
.\.venv\Scripts\python.exe -m alembic check
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m compileall -q app tests
```

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for the recorded results and verification limits.

## My AI Usage

ChatGPT was used for requirements discussion and planning; GitHub Copilot assisted with implementation, troubleshooting, tests, and review. For the profile-test timeout investigation, the failure was not reproducible with the supported Node runtime; the test was streamlined to use paste events for its form-preview purpose, then the frontend suite, lint, and build passed. A later auth-test connection timeout was traced to unavailable PostgreSQL/Docker; after PostgreSQL was restored, the complete backend suite passed (26 tests, one third-party deprecation warning). AI output was reviewed against the project and is not a substitute for human verification. The latest integration commit includes a Copilot co-author trailer. Complete conversation exports have not yet been added to `prompts/`; see [docs/SUBMISSION_CHECKLIST.md](docs/SUBMISSION_CHECKLIST.md).
