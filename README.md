# Eventra — Event Ticket Booking System

Eventra is a full-stack event booking assessment project with a React and TypeScript customer/admin interface, a FastAPI REST API, and PostgreSQL persistence. Customers can discover events, book legacy ticket quantities or explicitly configured numbered seats, manage their bookings, and cancel eligible reservations. Administrators manage events, seat layouts, and the booking ledger.

<p>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript 6"></a>
  <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8"></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"></a>
  <a href="https://www.python.org/"><img src="https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white" alt="Python 3.12"></a>
  <a href="https://fastapi.tiangolo.com/"><img src="https://img.shields.io/badge/FastAPI-REST_API-009688?logo=fastapi&logoColor=white" alt="FastAPI REST API"></a>
  <a href="https://www.postgresql.org/"><img src="https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 17"></a>
  <a href="https://pytest.org/"><img src="https://img.shields.io/badge/Backend_tests-Pytest-0A9EDC?logo=pytest&logoColor=white" alt="Backend tests with Pytest"></a>
  <a href="https://vitest.dev/"><img src="https://img.shields.io/badge/Frontend_tests-Vitest-6E9F18?logo=vitest&logoColor=white" alt="Frontend tests with Vitest"></a>
</p>

**Repository:** [Tarak-D/Incubyte-Event-Booking](https://github.com/Tarak-D/Incubyte-Event-Booking)

## Contents

- [Project overview](#project-overview)
- [Features](#features)
- [Booking modes](#booking-modes)
- [Application screenshots](#application-screenshots)
- [Architecture](#architecture)
- [Repository structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Local setup](#local-setup)
- [Environment configuration](#environment-configuration)
- [Database migrations](#database-migrations)
- [Testing and previously verified results](#testing-and-previously-verified-results)
- [Manual verification](#manual-verification)
- [Test-Driven Development (TDD)](#test-driven-development-tdd)
- [Assessment Evidence and Transparency](#assessment-evidence-and-transparency)
- [Documentation](#documentation)
- [Known limitations](#known-limitations)
- [Development and contributions](#development-and-contributions)
- [My AI Usage](#my-ai-usage)

## Project overview

Eventra was built for the Incubyte Software Craftsperson Apprenticeship assessment. The project brings together a persistent API-backed event catalogue, authenticated customer bookings, role-protected administration, and automated tests.

The implementation emphasizes explicit request validation, role-based access, database-backed records, and transaction-safe booking and cancellation. Existing events default to legacy aggregate booking; numbered-seat booking is enabled only when an administrator configures a real seat layout.

## Features

### Customer

- Register and sign in with JWT-based authentication.
- Browse and search upcoming events.
- Book event tickets by quantity for legacy events, or select actual numbered seats where configured.
- View booking history, including assigned seat labels when available.
- Cancel eligible bookings; assigned seats are released on cancellation.
- Access an account menu for profile, bookings, and logout.

### Admin

- Publish and manage events using backend-supported fields.
- View the admin booking ledger with search, status filtering, and pagination.
- Configure explicit seat rows and numbers, inspect actual seat status, and retire/remove eligible seats.
- Access the admin dashboard and profile/settings screen.
- Use the shared account menu to reach City Operations and log out.

### Booking management

- Preserve the existing aggregate availability flow for legacy events.
- Persist bookings, selected seat assignments, booking totals, and status in PostgreSQL.
- Prevent concurrent active assignment of the same numbered seat through transactional checks and a PostgreSQL partial unique index.
- Preserve booking history when assigned seats are released or retired.

## Booking modes

| Mode | Customer selection | Inventory source |
|---|---|---|
| **Legacy aggregate** | Select a ticket quantity. No numbered seats are assigned. | The event’s existing `available_seats` count. |
| **Assigned seats** | Select one or more available seats from the event’s configured rows. | Explicit seat records and their derived status. |

The additive seat migration defaults existing events to `legacy_aggregate`. Existing bookings are not given fabricated seat assignments, and available-seat counts are not treated as total capacity. Administrators configure numbered seats explicitly before an event uses assigned-seat booking.

## Application screenshots

Screenshots below are existing project captures in [`screenshots/`](screenshots/). They illustrate selected screens and states; they are not a claim that every route or flow was captured.

### Customer experience

<table>
  <tr>
    <td align="center"><img src="screenshots/1.0-customer-home.png" width="100%" alt="Eventra customer home, capture 1.0"><br><sub>Customer home — capture 1.0</sub></td>
    <td align="center"><img src="screenshots/1.1-customer-home.png" width="100%" alt="Eventra customer home, capture 1.1"><br><sub>Customer home — capture 1.1</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/1.2-customer-home.png" width="100%" alt="Eventra customer home, capture 1.2"><br><sub>Customer home — capture 1.2</sub></td>
    <td align="center"><img src="screenshots/1.3-customer-home.png" width="100%" alt="Eventra customer home, capture 1.3"><br><sub>Customer home — capture 1.3</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/5.0-customer-dashboard.png" width="100%" alt="Eventra customer dashboard"><br><sub>Customer dashboard</sub></td>
    <td></td>
  </tr>
</table>

### Event discovery and seat selection

<table>
  <tr>
    <td align="center"><img src="screenshots/2.0-event-seat-selection.png" width="100%" alt="Event detail and numbered seat selection, capture 2.0"><br><sub>Event detail and seat selection — capture 2.0</sub></td>
    <td align="center"><img src="screenshots/2.1-event-seat-selection.png" width="100%" alt="Event detail and numbered seat selection, capture 2.1"><br><sub>Event detail and seat selection — capture 2.1</sub></td>
  </tr>
</table>

### My bookings and customer profile

<table>
  <tr>
    <td align="center"><img src="screenshots/3.0-my-bookings.png" width="100%" alt="My Bookings, capture 3.0"><br><sub>My Bookings — capture 3.0</sub></td>
    <td align="center"><img src="screenshots/3.1-my-bookings.png" width="100%" alt="My Bookings, capture 3.1"><br><sub>My Bookings — capture 3.1</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/3.2-my-bookings.png" width="100%" alt="My Bookings, capture 3.2"><br><sub>My Bookings — capture 3.2</sub></td>
    <td align="center"><img src="screenshots/4.0-customer-profile.png" width="100%" alt="Customer profile, capture 4.0"><br><sub>Customer profile — capture 4.0</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/4.1-customer-profile.png" width="100%" alt="Customer profile, capture 4.1"><br><sub>Customer profile — capture 4.1</sub></td>
    <td></td>
  </tr>
</table>

### Admin dashboard and event management

<table>
  <tr>
    <td align="center"><img src="screenshots/6.0-admin-dashboard.png" width="100%" alt="Admin dashboard"><br><sub>Admin dashboard</sub></td>
    <td align="center"><img src="screenshots/7.0-admin-event-inventory.png" width="100%" alt="Admin event inventory"><br><sub>Event inventory</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/8.0-admin-publish-event.png" width="100%" alt="Publish Event, capture 8.0"><br><sub>Publish Event — capture 8.0</sub></td>
    <td align="center"><img src="screenshots/8.1-admin-publish-event.png" width="100%" alt="Publish Event, capture 8.1"><br><sub>Publish Event — capture 8.1</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/11.0-admin-profile.png" width="100%" alt="Admin profile and settings screen"><br><sub>Admin profile and settings</sub></td>
    <td></td>
  </tr>
</table>

### Admin booking operations and seat explorer

<table>
  <tr>
    <td align="center"><img src="screenshots/9.0-admin-booking-operations.png" width="100%" alt="Admin booking operations ledger"><br><sub>Booking Operations</sub></td>
    <td align="center"><img src="screenshots/10.0-admin-seat-explorer.png" width="100%" alt="Admin Seat Explorer, capture 10.0"><br><sub>Seat Explorer — capture 10.0</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/10.1-admin-seat-explorer.png" width="100%" alt="Admin Seat Explorer, capture 10.1"><br><sub>Seat Explorer — capture 10.1</sub></td>
    <td></td>
  </tr>
</table>

## Architecture

```mermaid
flowchart LR
    C[Customer / Admin] --> UI[React + TypeScript SPA]
    UI -->|Axios requests with bearer token| API[FastAPI REST API]
    API --> AUTH[JWT authentication and role authorization]
    AUTH --> ROUTES[API routes and Pydantic schemas]
    ROUTES --> SERVICES[Service layer and transaction rules]
    SERVICES --> ORM[SQLAlchemy ORM]
    ORM --> DB[(PostgreSQL)]
    DB --> ORM --> SERVICES --> API --> UI
    MIG[Alembic migrations] --> DB
```

The frontend handles presentation and authenticated API calls. FastAPI routes validate requests and enforce access rules; services coordinate booking, cancellation, and inventory behavior. SQLAlchemy persists application records, while Alembic manages schema revisions.

> [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) is the architecture design document and contains planned architecture material. For the implemented API behavior, use the backend source and its running OpenAPI page when the local API is started.

## Repository structure

```text
.
├── backend/
│   ├── app/
│   │   ├── api/                 FastAPI routes
│   │   ├── core/                Settings, security, and shared errors
│   │   ├── db/                  SQLAlchemy session and Alembic migrations
│   │   ├── models/              SQLAlchemy models
│   │   ├── schemas/             Pydantic request/response schemas
│   │   └── services/            Business and transaction logic
│   ├── tests/
│   │   ├── unit/
│   │   └── integration/
│   ├── alembic.ini
│   └── pyproject.toml
├── frontend/
│   ├── src/                     React application and tests
│   ├── public/                  Static assets
│   └── package.json
├── docs/                        API, architecture, test, and submission docs
├── screenshots/                 Application captures shown above
├── prompts/                     AI conversation artifacts, when available
├── docker-compose.yml           Local development PostgreSQL
├── docker-compose.test.yml      Isolated test PostgreSQL
└── README.md
```

## Prerequisites

- Python **3.12** (the backend requires `>=3.12,<3.13`).
- Node.js and npm compatible with the installed frontend toolchain.
- Docker and Docker Compose.
- PowerShell for the documented Windows commands.

## Local setup

### 1. Configure and start development PostgreSQL

From the repository root, copy the example settings and replace the development password placeholder. Set a private `JWT_SECRET_KEY` of at least 32 characters. Keep `.env` files local and out of version control.

```powershell
Copy-Item backend\.env.example backend\.env
docker compose up -d postgres
```

The development Compose service uses `backend/.env`, database `eventra`, and host port `5432`.

### 2. Install and start the backend

```powershell
Set-Location backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

The API is available locally at `http://localhost:8000`; interactive OpenAPI is at `http://localhost:8000/docs`. These are local development addresses, not hosted deployment URLs.

To provision an administrator, configure `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` locally, then run `.\.venv\Scripts\python.exe -m app.cli seed-admin` from `backend`. Public registration creates customer accounts; it does not grant administrator privileges.

### 3. Install and start the frontend

In another terminal:

```powershell
Set-Location frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

Vite serves the frontend at `http://localhost:5173`. `VITE_API_BASE_URL` defaults to `http://localhost:8000`.

## Environment configuration

Use the committed example files as templates. Replace placeholders locally; do not copy credentials into this README or commit local `.env` files.

| File | Purpose | Important settings |
|---|---|---|
| [`backend/.env.example`](backend/.env.example) → `backend/.env` | Development API and PostgreSQL | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `DATABASE_URL`, `JWT_SECRET_KEY`; optional CORS and admin-seed settings. |
| [`frontend/.env.example`](frontend/.env.example) → `frontend/.env` | Frontend API target | `VITE_API_BASE_URL`. |
| [`.env.test.example`](.env.test.example) → `.env.test` | Isolated integration-test database only | `POSTGRES_TEST_DB`, `POSTGRES_TEST_USER`, `POSTGRES_TEST_PASSWORD`, `TEST_DATABASE_URL`. Use a separate test-only password. |

The `.env.test` file is ignored by Git. Integration tests use the guarded test runner and must not be pointed at the development or production database.

## Database migrations

### Development database

After configuring `backend/.env` and starting the development PostgreSQL service, run migrations from `backend`:

```powershell
.\.venv\Scripts\python.exe -m alembic upgrade head
```

This command targets the configured development `DATABASE_URL`. Do not use it to test integration fixtures.

### Isolated integration-test database

From the repository root, copy `.env.test.example` to `.env.test`, replace both password placeholders with the same random test-only password, then start the separate service:

```powershell
docker compose -p eventra-seat-test --env-file .env.test -f docker-compose.test.yml up -d --wait
.\backend\migrate-test-database.ps1
.\backend\run-integration-tests.ps1 tests/integration
```

The migration script validates the isolated test container and target before applying migration `20261212_03`. The test runner validates `TEST_DATABASE_URL` and refuses targets other than `eventra_seat_test` on `127.0.0.1:55432`. The migration and integration tests described in the report used this isolated database; the development database was not used for those operations.

## Testing and previously verified results

The following are **previously verified results for this project session**, not tests rerun while editing this README:

| Check | Previously verified result | Command / scope |
|---|---:|---|
| Backend unit tests | **25 passed** | From `backend`: `.\.venv\Scripts\python.exe -m pytest tests\unit -q --confcutdir=tests\unit` |
| Backend integration tests | **35 passed** | From the repository root: `.\backend\run-integration-tests.ps1 tests/integration`; 12 `test_auth.py`, 1 `test_database.py`, and 22 `test_events_bookings.py`. |
| Frontend tests | **144 passed across 18 files** | From `frontend`: `npm run test` |
| Frontend lint | **Passed** | From `frontend`: `npm run lint` |
| Frontend production build | **Passed** | From `frontend`: `npm run build` |
| Concurrent assigned-seat booking | **Passed** | One booking succeeds; the competing request receives HTTP 409 `SEAT_UNAVAILABLE`. |
| Isolated migration | **Applied and verified** | Migration `20261212_03` on `eventra_seat_test`; no development database use. |

For scope and context, see [the test report](docs/TEST_REPORT.md).

## Manual verification

The following flows were manually verified in the browser, separately from the automated test results:

- Legacy aggregate ticket booking.
- Individual-seat selection and booking.
- Assigned seat labels in My Bookings.
- Booking cancellation and release of assigned seats.
- Admin Booking Operations ledger and Seat Explorer synchronization.

This is not a claim that every route or every possible end-to-end journey was manually exercised.

## Test-Driven Development (TDD)

Test-first development was used selectively, particularly for the Seat Explorer and exploratory City Operations work; it is not claimed for every feature. The checked-in tests cover these areas, but the available Git history does not prove a complete Red-Green-Refactor sequence. See [TDD evidence](docs/TDD_EVIDENCE.md) for the actual test scope and historical limitations.

## Assessment Evidence and Transparency

- **Automated results:** Previously verified results are 25 backend unit tests passed, 35 backend integration tests passed, and 144 frontend tests passed across 18 files; frontend lint and production build passed. See the [test report](docs/TEST_REPORT.md). They were not rerun for this documentation update.
- **Manual verification:** Legacy and individual-seat booking, assigned-seat labels, cancellation and seat release, and admin booking/Seat Explorer synchronization were manually checked in the browser. This was not exhaustive end-to-end verification; see the [manual verification scope](docs/TEST_REPORT.md#manual-browser-verification).
- **TDD:** Test-first development is reported for selected work only. The [TDD evidence](docs/TDD_EVIDENCE.md) identifies source tests and explains what Git history cannot verify.
- **Conversation exports:** The original GitHub Copilot session export is included at [`prompts/github-copilot/01-documentation-reconciliation.json`](prompts/github-copilot/01-documentation-reconciliation.json). The original ChatGPT export was requested and remained pending at the last documented update; it is not represented as submitted.
- **Incomplete or unavailable features:** There is no payment integration, profile editing, administrator cancellation of customer bookings, or completed City Operations map integration. The current City Operations route is a limited dashboard, not a map-based operations deliverable. Geographic coordinates and booking/venue aggregate metrics are unavailable, and manual verification did not cover every route or journey.

## Documentation

- [API documentation](docs/API.md) — endpoint and business-rule specification. The document labels itself planned; use the application source and local OpenAPI page to confirm runtime behavior.
- [Architecture documentation](docs/ARCHITECTURE.md) — architecture design and planned material.
- [Test report](docs/TEST_REPORT.md) — previously verified automated results, manual scope, and verification limits.
- [TDD evidence](docs/TDD_EVIDENCE.md) — selected feature tests, developer-reported test-first work, and historical limits.
- [Requirements](docs/REQUIREMENTS.md) — assessment requirements.
- [Submission checklist](docs/SUBMISSION_CHECKLIST.md) — remaining submission evidence and artifacts.

## Known limitations

- No payment gateway is implemented.
- There is no admin booking cancellation UI.
- Admin profile editing is unavailable.
- City Operations has no completed Google Maps or other map integration; its current dashboard shows geographic and aggregate-data limitations.
- Test-first development was selective. Git history does not establish a complete Red-Green-Refactor sequence.
- The original Copilot export is included, but the original ChatGPT export remains pending.

## Development and contributions

For local development, use focused changes and the relevant unit or frontend tests. Run database-backed integration tests only through `backend/run-integration-tests.ps1` with the isolated test database configured. Do not run tests or migrations against shared or production data.

Before submitting a contribution, review the changed files, keep documentation aligned with verified behavior, and include the actual test commands and results. Do not add credentials, fabricated screenshots, test output, or reconstructed conversation exports.

The [submission checklist](docs/SUBMISSION_CHECKLIST.md) tracks remaining evidence and artifacts. The screenshots in [`screenshots/`](screenshots/) are existing application captures; the original ChatGPT conversation export remains outstanding.

## My AI Usage

Development involved direct developer implementation and assistance from ChatGPT and GitHub Copilot with planning, implementation, debugging, testing, and documentation. AI-generated suggestions were reviewed and verified by a human; AI assistance does not replace human responsibility for the code or its verification. The original Copilot session export is included at [`prompts/github-copilot/01-documentation-reconciliation.json`](prompts/github-copilot/01-documentation-reconciliation.json). The original ChatGPT export was requested and remained pending at the last documented update; see [the submission checklist](docs/SUBMISSION_CHECKLIST.md). Some AI-assisted or mixed commits have explicit Copilot co-author trailers and some do not. Existing Git history is preserved and will not be rewritten to add retrospective trailers.
