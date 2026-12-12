# Eventra — Incubyte Event Ticket Booking

Eventra is a full-stack event ticket booking assessment project. It combines a React customer/admin frontend with a FastAPI API and PostgreSQL persistence.

## Features

- Customer registration, sign-in, event discovery/search, legacy quantity booking, numbered-seat selection, booking history, and cancellation.
- Admin event publishing and inventory, booking ledger, and individual-seat inventory operations.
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

Run backend unit tests from `backend`:

```powershell
.\.venv\Scripts\python.exe -m pytest tests\unit -q --confcutdir=tests\unit
```

Backend integration tests must use the dedicated test PostgreSQL service, not `backend/.env` or the development database. From the repository root, create a local `.env.test` from `.env.test.example` and replace both password placeholders with the same random test-only password. Then start and migrate the isolated service:

```powershell
docker compose -p eventra-seat-test --env-file .env.test -f docker-compose.test.yml up -d --wait
.\backend\migrate-test-database.ps1
.\backend\run-integration-tests.ps1 tests/integration
```

The integration runner validates `TEST_DATABASE_URL` and refuses targets other than the isolated `eventra_seat_test` database on localhost port `55432`. Migration `20261212_03` was applied and verified on that test database only. Never point integration tests at a shared or production database.

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for the recorded results and verification limits.

## Verification scope and limitations

Automated backend and frontend results, the isolated migration result, and the manually verified browser flows are summarized in [docs/TEST_REPORT.md](docs/TEST_REPORT.md). Manual checks covered legacy aggregate booking; individual-seat booking, assigned seat labels in My Bookings, cancellation and seat release; and the Admin Booking Operations ledger with Seat Explorer synchronization. This does not claim that every possible end-to-end journey was exercised.

The project does not implement a payment gateway, profile editing, or administrator cancellation of customer bookings.

## My AI Usage

ChatGPT and GitHub Copilot assisted with planning, implementation, troubleshooting, and testing. Their output was reviewed and verified against the project; AI assistance does not replace human review. No complete TDD Red-Green-Refactor sequence is claimed. Genuine AI conversation exports have not yet been added; see [docs/SUBMISSION_CHECKLIST.md](docs/SUBMISSION_CHECKLIST.md).
