# Incubyte Event Ticket Booking System
## Finalized Architecture

**Status: PLANNED architecture.** This document describes the intended implementation. It does not claim that backend, database, authentication, bookings, or deployment functionality currently exists. The original four-page Incubyte assessment is the controlling source of truth.

## A. Project overview

The project is an assessment implementation of a full-stack Event Ticket Booking System. Its mandatory scope is a REST API, persistent database-backed state, JWT-equivalent token authentication, event administration and discovery, user bookings and cancellation, a React SPA, testing, maintainable development practices, and transparent AI usage.

The planned system provides separate Customer and Admin experiences while preserving the assessment's explicit endpoints and business rules. Payment processing, notifications, social login, and other unrelated capabilities are excluded.

## B. Technology stack

| Technology | Responsibility | Assessment or selected choice |
|---|---|---|
| React | Single-page customer/admin UI | Assessment mandates React. |
| TypeScript | Frontend type safety | Selected implementation choice. |
| HTML5 / CSS3 | Document and presentation foundations | Assessment mandates HTML5 and CSS3. |
| Tailwind CSS v4 | Utility-first responsive styling and design tokens | Assessment mandates Tailwind; v4 is the selected version. |
| shadcn/ui | Accessible reusable UI primitives | Selected implementation choice. |
| React Router | SPA route and protected-route management | Selected implementation choice. |
| Axios | HTTP API client | Selected implementation choice. |
| Lucide React | Consistent UI icons | Selected implementation choice. |
| Python | Backend implementation language | One permitted assessment stack; FastAPI is selected. |
| FastAPI | REST API framework | Selected implementation choice. |
| Pydantic | Request/response validation and serialization | Selected implementation choice. |
| SQLAlchemy | ORM and database repository support | Selected implementation choice. |
| PostgreSQL | Persistent relational database | Selected implementation choice; persistent database is mandatory. |
| Alembic | SQLAlchemy schema migrations | Selected implementation choice. |
| JWT access tokens | Stateless authenticated identity | One permitted token approach; JWT is selected. |
| Secure password hashing | Protect stored passwords | Selected security implementation choice. |
| Pytest / HTTPX | Backend unit, integration, and API tests | Selected testing tools. |
| Vitest / React Testing Library | Frontend component tests | Selected testing tools. |
| Playwright | Additional browser-level end-to-end verification | Selected optional testing tool. |

The assessment permits Node.js/TypeScript, Python/Django or FastAPI, or Ruby/Rails and permits databases including PostgreSQL, MongoDB, or SQLite. Python + FastAPI + PostgreSQL is the project decision. The exact proposed libraries and UI structure below are implementation choices, not invented mandatory assessment features.

## C. High-level architecture

```mermaid
flowchart LR
    U[Customer / Admin]
    F[React Frontend]
    A[FastAPI REST API]
    SEC[Authentication and Authorization]
    R[API Routes]
    S[Service Layer]
    D[Repository / Data Access]
    O[SQLAlchemy ORM]
    P[(PostgreSQL)]

    U --> F
    F --> A
    A --> SEC
    SEC --> R
    R --> S
    S --> D
    D --> O
    O --> P
```

- **React frontend:** renders customer and admin experiences and calls the API.
- **FastAPI REST API:** receives HTTP requests, applies Pydantic validation, and converts application errors into consistent HTTP responses.
- **Authentication and authorization:** validates credentials/JWTs and authorizes CUSTOMER or ADMIN operations.
- **API routes:** maps the assessment endpoints to application operations.
- **Service layer:** owns business-rule orchestration, including booking and cancellation transactions.
- **Repository/data access:** isolates SQLAlchemy queries and persistence operations.
- **SQLAlchemy ORM:** maps entities and manages database operations.
- **PostgreSQL:** stores users, events, bookings, constraints, and transactional state.

## D. Backend architecture

### Planned module boundaries

```text
backend/
  app/
    api/routes/          API route modules
    core/                configuration, security, exception definitions
    db/                  SQLAlchemy engine, session, migrations integration
    models/              ORM entities
    repositories/        database access abstraction
    schemas/             Pydantic request and response schemas
    services/            business rules and transaction orchestration
    main.py              FastAPI application composition
  tests/
    unit/
    integration/
    api/
```

These paths are proposed architecture, not evidence of implementation.

- **API layer:** HTTP routing, request parsing, authorization dependencies, and response/error conversion.
- **Service layer:** event, booking, and cancellation business rules; it does not belong in route functions.
- **Repository layer:** focused CRUD/query operations that keep SQLAlchemy details out of services.
- **Database models:** SQLAlchemy entities for `User`, `Event`, and `Booking`.
- **Pydantic schemas:** strict request validation and typed response serialization.
- **Authentication module:** password hashing, credential verification, JWT creation, and JWT validation.
- **Authorization dependencies:** require authentication and enforce CUSTOMER or ADMIN role restrictions.
- **Configuration:** environment-based settings for database URL, JWT signing key, and token lifetime. Settings must fail safely when required secrets are missing.
- **Exception handling:** a global exception/HTTP mapping for validation, authentication, authorization, missing resources, duplicate codes, seat conflicts, past events, cancellation errors, and database conflicts.

## E. Database architecture

### Entity relationships

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : creates
    EVENTS ||--o{ BOOKINGS : receives

    USERS {
        uuid id PK
        string name
        string email UK
        string password_hash
        enum role
        timestamptz created_at
    }

    EVENTS {
        uuid id PK
        string event_code UK
        string name
        string venue
        string category
        timestamptz event_datetime
        decimal ticket_price
        integer available_seats
    }

    BOOKINGS {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        integer tickets
        decimal total_price
        timestamptz booked_at
        enum status
    }
```

### USERS

- `id`: primary key.
- `name`: required display name.
- `email`: required, normalized, and unique.
- `password_hash`: one-way password hash only.
- `role`: `CUSTOMER` or `ADMIN`.
- `created_at`: timezone-aware creation timestamp.

### EVENTS

- `id`: primary key.
- `event_code`: required and unique.
- `name`: required.
- `venue`: required.
- `category`: required; assessment examples include concert, conference, sports, and theatre.
- `event_datetime`: required timezone-aware event start.
- `ticket_price`: positive fixed-point decimal.
- `available_seats`: non-negative integer.

`ticket_price` should use `NUMERIC`, for example `NUMERIC(12, 2)`, to avoid binary floating-point rounding. The exact precision is a proposed implementation detail.

### BOOKINGS

- `id`: primary key.
- `user_id`: foreign key to `USERS.id`.
- `event_id`: foreign key to `EVENTS.id`.
- `tickets`: positive integer.
- `total_price`: fixed-point decimal snapshot of booking-time price multiplied by quantity.
- `booked_at`: timezone-aware timestamp.
- `status`: `confirmed` or `cancelled`.

`user_id` and `event_id` are foreign keys. An index is planned on `BOOKINGS(user_id)`, `BOOKINGS(event_id)`, and `BOOKINGS(status)`. Additional indexes may be used for event date, code, category, and search fields. The exact index set is an optimization decision.

The relationship is many bookings to one user and many bookings to one event. `USERS.id` and `EVENTS.id` are the parent keys. Referential integrity must be enforced by database constraints.

## F. Authentication and security

### Registration and login

- Public registration creates only `CUSTOMER` accounts.
- Registration validates `name`, email format, and password strength/requirements chosen securely by the implementation.
- Login returns a JWT access token after credential verification.
- Passwords are hashed using a dedicated password-hashing library and are never stored in plaintext.

### JWT and authorization

- The JWT subject identifies the user and includes a role or resolves role server-side.
- Middleware/dependencies validate the token signature, expiry, and subject.
- Protected event and booking routes require a valid token.
- `CUSTOMER` may only access their own bookings and perform allowed customer actions.
- `ADMIN` may create, update, and delete events and add seats.
- Public registration must not accept or honor a role field that can promote a user.

### Admin provisioning

Admin accounts are not created by public registration. The proposed implementation uses a secure backend seed command or interactive mechanism. Seed credentials must come from environment variables or secure interactive input and must never be hardcoded or committed. If a seed command is not implemented, no account is assigned Admin role merely by public registration.

### Secret management

- Database credentials, JWT signing keys, and seed credentials remain environment-provided.
- `.env` files and environment secrets are excluded from source control.
- HTTP is appropriate for local-only documentation; production deployment security would require HTTPS and deployment-specific settings, which are not additional assessment functionality.

## G. Booking transaction design

The booking service is responsible for transaction-level integrity. The planned PostgreSQL flow is:

1. Validate `tickets` as a positive integer before any mutation.
2. Validate the event exists and has not started.
3. Begin a database transaction.
4. Lock the event row with `SELECT ... FOR UPDATE`, or use a concurrency-safe atomic conditional update.
5. Recheck availability within the locked transaction.
6. Reject insufficient availability without changing seat count.
7. Snapshot the event's current `ticket_price`.
8. Calculate `total_price = ticket_price_at_booking_time * tickets`.
9. Insert the booking as `confirmed`.
10. Deduct seats from the event.
11. Commit both operations atomically.

With row locking, concurrent requests serialize for the event. An alternative atomic conditional update may compare `available_seats >= tickets` and decrement it in one statement. In all cases, seat values must never be negative.

Invalid quantity, insufficient seats, unknown events, past events, or missing authentication must be rejected before a successful booking is committed. Validation or authorization failures must not insert a booking or change available seats.

Any database exception or constraint conflict triggers rollback. A rollback restores the event row and removes any uncommitted booking changes. HTTP response mapping may report validation, conflict, or insufficient-seat errors, but must not expose secrets or internal SQL.

### Cancellation transaction design

The planned cancellation flow:

1. Require authentication.
2. Begin a transaction.
3. Lock the booking and event rows in a stable order or use equivalent conditional updates.
4. Verify the booking belongs to the authenticated user.
5. Verify the booking status is `confirmed`.
6. Verify the event has not started.
7. Set the booking status to `cancelled`.
8. Add the original booking ticket quantity back to `available_seats`.
9. Commit atomically.

A second cancellation fails because status is no longer `confirmed`. Cancellation by a non-owner is forbidden. Cancellation at or after the event start is forbidden. Authorization, eligibility, or booking-state failure triggers rollback and leaves both status and availability unchanged.

## H. Event management

### Planned policy

- Event codes are unique at both application validation and database constraint levels.
- Create event validates all required fields and preserves a clear duplicate-code error.
- Update event permits the assessment fields and validates uniqueness excluding the current event.
- Delete event is assessed as an Admin operation; it must use a safe referential-integrity policy.
- Upcoming events are events whose date/time has not passed.
- Search supports name, venue, category, date range, and price range.
- Add seats is an Admin operation and atomically increases available seats.

For deletion, the selected implementation decision is to archive or prevent deletion when a booking history would be broken. A hard delete may occur only when no bookings exist or when a reversible/archival design preserves the historical booking record. This policy is proposed because the assessment requires event deletion but does not prescribe referential-integrity behavior.

For updates, `available_seats` must not be reduced below the number of seats already committed to non-cancelled bookings. The assessment does not prescribe this rule; it is a proposed integrity safeguard. Event updates must not introduce a past-time or negative-seat state contrary to the booking model.

## I. Frontend architecture

The frontend is planned as one shared React design system serving two intentionally different experiences:

- **Premium customer-facing event discovery:** spacious, visual, image-led event cards, refined typography, clear ticket and date hierarchy, restrained gradients and subtle motion. Customer pages prioritize scanning, search, comparison, booking confidence, and responsive mobile purchase flows.
- **Data-dense administrative management dashboard:** compact tables, explicit status indicators, efficient forms and bulk context, clear action placement, and unambiguous success/error feedback. Admin pages prioritize accuracy, speed, and safe event and seat management.
- **Shared design system:** shadcn/ui primitives, Tailwind CSS v4 tokens, Lucide React icons, shared typography, spacing, colors, radius, shadows, loading, empty, validation, and notification patterns. Reuse is mandatory across both experiences while maintaining their different information densities.

### Planned customer pages

- Login
- Registration
- Events Dashboard
- Event Details
- Booking Confirmation
- My Bookings
- Profile / Logout

### Planned admin pages

- Admin Overview
- Manage Events
- Create Event
- Edit Event
- Add Seats
- Delete Event

These routes and pages are proposed UI structures, not additional assessment mandates.

### Planned frontend organization

- Reusable components: layout, navigation, event cards, booking controls, forms, dialogs, tables, loading states, and error states.
- Routing: React Router separates public and protected views.
- API service layer: Axios modules or typed service functions map to backend endpoints.
- Authentication state: stores only the access token and derived user role according to secure frontend practice; this is not a substitute for server authorization.
- Protected routes: redirect unauthenticated users and prevent rendering unauthorized role-specific pages.
- Role-based navigation: customers see customer routes; admins see event-management navigation.
- Loading/error states: display consistent loading, validation, unauthorized, not-found, conflict, and server errors.
- Responsive design: desktop, tablet, and mobile layouts using Tailwind and the existing hybrid premium SaaS design foundation.

## J. Error handling

The backend is planned to expose a consistent JSON structure described in [API.md](./API.md). Proposed status mapping:

| Category | Proposed status |
|---|---|
| Pydantic/request validation | `422` for field or quantity validation |
| Authentication failure or missing token | `401` |
| Authenticated but insufficient role/ownership | `403` |
| Missing event, booking, or user resource | `404` |
| Duplicate event code or database uniqueness conflict | `409` |
| Insufficient seats | `409` Conflict |
| Past or started event booking | `409` Conflict |
| Past or started event cancellation | `409` Conflict |
| Already-cancelled booking | `409` Conflict |
| Invalid cancellation ownership | `403` Forbidden |
| Invalid cancellation request not due to ownership | `409` Conflict |
| Database conflicts or concurrent write failure | `409` |

Status codes and JSON fields are finalized proposed API conventions. The assessment mandates clear errors but does not prescribe exact status codes or response bodies. Use `409` consistently for domain conflicts involving insufficient seats, past or started events, and already-cancelled bookings.

## K. TDD and quality strategy

### Red-Green-Refactor

1. **Red:** write a failing test for one behavior.
2. **Green:** implement the smallest behavior that makes the test pass.
3. **Refactor:** improve structure without changing behavior and rerun tests.

Testing is planned to cover backend and frontend work:

- Unit tests for Pydantic/domain and service behavior.
- Integration tests for repositories and SQLAlchemy transactions.
- API tests using Pytest and HTTPX for each endpoint.
- Frontend component tests using Vitest and React Testing Library.
- Additional browser end-to-end tests using Playwright where useful.
- Explicit tests for all BR-01 through BR-11 business rules.
- Positive, negative, authorization, and transaction/rollback scenarios.
- Database conflict and concurrent booking tests appropriate to PostgreSQL.

No coverage percentage is invented because the assessment provides no numeric threshold.

## L. Architecture diagrams

### 1. System architecture

```mermaid
flowchart TD
    C[Customer] --> FE[React SPA]
    A[Admin] --> FE
    FE --> API[FastAPI REST API]
    API --> AUTH[JWT Authentication and RBAC]
    AUTH --> ROUTES[API Routes]
    ROUTES --> SERVICES[Service Layer]
    SERVICES --> REPOS[Repositories]
    REPOS --> DB[(PostgreSQL)]
```

### 2. Booking workflow

```mermaid
sequenceDiagram
    actor Customer
    participant UI as React Frontend
    participant API as FastAPI
    participant Tx as Booking Service / Transaction
    participant DB as PostgreSQL

    Customer->>UI: Submit ticket quantity
    UI->>API: POST /api/events/{id}/book
    API->>API: Validate JWT and ticket count
    API->>Tx: Start booking operation
    Tx->>DB: Begin transaction and lock event
    DB-->>Tx: Event and current seats
    alt Valid and seats available
        Tx->>DB: Create booking and deduct seats
        DB-->>Tx: Commit successful
        Tx-->>API: Confirmed booking
        API-->>UI: 201 Created
    else Invalid quantity
        Tx->>DB: Rollback
        Tx-->>API: Domain error
        API-->>UI: 422 Unprocessable Entity
    else Past or started event
        Tx->>DB: Rollback
        Tx-->>API: Domain conflict
        API-->>UI: 409 Conflict
    else Insufficient seats
        Tx->>DB: Rollback
        Tx-->>API: Domain conflict
        API-->>UI: 409 Conflict
    end
```

### 3. Cancellation workflow

```mermaid
sequenceDiagram
    actor Customer
    participant UI as React Frontend
    participant API as FastAPI
    participant Tx as Cancellation Service
    participant DB as PostgreSQL

    Customer->>UI: Request cancellation
    UI->>API: POST /api/bookings/{id}/cancel
    API->>Tx: Authenticate and start cancellation
    Tx->>DB: Lock booking and event
    DB-->>Tx: Booking, owner, status, event time
    alt Owner, confirmed, and before start
        Tx->>DB: Set cancelled and restore tickets
        DB-->>Tx: Commit successful
        Tx-->>API: Cancelled booking
        API-->>UI: 200 response
    else Unauthorized owner
        Tx->>DB: Rollback
        Tx-->>API: Cancellation error
        API-->>UI: 403 Forbidden
    else Already cancelled or past/started event
        Tx->>DB: Rollback
        Tx-->>API: Cancellation conflict
        API-->>UI: 409 Conflict
    end
```

### 4. Database entity relationships

```mermaid
erDiagram
    USERS {
        uuid id PK
        string email UK
        enum role
    }
    EVENTS {
        uuid id PK
        string event_code UK
        decimal ticket_price
        integer available_seats
    }
    BOOKINGS {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        integer tickets
        decimal total_price
        enum status
    }
    USERS ||--o{ BOOKINGS : creates
    EVENTS ||--o{ BOOKINGS : receives
```

## M. Final architecture principles

- SOLID principles and separation of concerns.
- Route functions remain thin; business rules stay in services.
- Repositories isolate ORM details.
- Pydantic provides validation at API boundaries.
- SQLAlchemy and PostgreSQL enforce persistence constraints.
- Passwords and secrets remain protected.
- Admin provisioning is separated from public registration.
- Transaction boundaries protect both booking and cancellation integrity.
- Clean naming and maintainable module boundaries support testing and future changes.
- Planned UI structures are intentionally responsive and role-aware but do not expand the assessment scope with extra features.
