# Incubyte Event Ticket Booking System
## Planned REST API Specification

**Status: PLANNED.** The API is not implemented by this repository document. These endpoint details preserve the assessment scope and add proposed response conventions for implementation.

- **Base URL:** `http://localhost:8000`
- **API prefix:** `/api`
- **Authentication:** Bearer JWT access tokens, where required
- **Authentication format:** `Authorization: Bearer <access_token>`
- **Roles:** `CUSTOMER`, `ADMIN`

## 1. Error response format

The following JSON structure is a proposed implementation convention. The assessment requires clear errors but does not prescribe a response body:

```json
{
  "error": {
    "code": "DUPLICATE_EVENT_CODE",
    "message": "An event with this event code already exists.",
    "details": []
  }
}
```

Validation details may use:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "tickets",
        "message": "Must be a whole number of at least 1."
      }
    ]
  }
}
```

Relevant proposed statuses:

| Status | Use |
|---|---|
| `200` | Successful read, update, login, or cancellation |
| `201` | Successful registration, event creation, or booking |
| `204` | Successful event deletion with no response body |
| `400` | Invalid domain request when a domain conflict status is not more appropriate |
| `401` | Missing or invalid authentication |
| `403` | Valid authentication without required role or ownership |
| `404` | Event or booking not found |
| `409` | Duplicate event code, insufficient seats, past/started event, already-cancelled booking, or other state/database conflict |
| `422` | Pydantic/request field validation |

## 2. Authorization matrix

| Operation | Public | Authenticated CUSTOMER | Authenticated ADMIN |
|---|---:|---:|---:|
| Register | Allowed | Allowed | Allowed |
| Login | Allowed | Allowed | Allowed |
| Create event | Denied | Denied | Allowed |
| View upcoming events | Planned as protected by assessment's Events (Protected) grouping | Allowed | Allowed |
| Search events | Planned as protected by assessment's Events (Protected) grouping | Allowed | Allowed |
| Update event | Denied | Denied | Allowed |
| Delete event | Denied | Denied | Allowed |
| Book event | Planned as protected by assessment grouping | Allowed | Allowed by role if not prohibited by policy |
| Add seats | Denied | Denied | Allowed |
| View individual seat layout | Allowed | Allowed | Allowed |
| Configure or remove individual seats | Denied | Denied | Allowed |
| View my bookings | Denied | Allowed for own bookings | Allowed for own bookings only |
| View all bookings | Denied | Denied | Allowed |
| Cancel booking | Denied | Allowed only for own eligible booking | Allowed only for own eligible booking |

The assessment labels Events and Bookings as protected but does not require each read endpoint to be restricted to a role. The selected policy above protects these endpoint groups, allows CUSTOMER and ADMIN reads/customer booking, reserves event mutation and seat addition for ADMIN, and restricts the all-bookings ledger to ADMIN.

Public registration always creates `CUSTOMER` accounts. An ADMIN role is never assigned through public registration.

## 3. Authentication endpoints

### 1. POST /api/auth/register

- **Description:** Register a public customer account.
- **Authentication:** Not required.
- **Required role:** Public.
- **Path parameters:** None.
- **Query parameters:** None.
- **Request headers:** `Content-Type: application/json`

```json
{
  "name": "Alex Smith",
  "email": "alex@example.com",
  "password": "A-secure-password"
}
```

**Validation:**
- `name` is required.
- `email` is required and valid; stored/compared using a normalized unique value.
- `password` is required and uses a secure password policy selected in implementation.
- `role` is not accepted as a public registration field and cannot promote the account.

**Success:** `201 Created`

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Alex Smith",
  "email": "alex@example.com",
  "role": "CUSTOMER",
  "created_at": "2026-12-11T10:30:00Z"
}
```

**Relevant errors:**
- `422` validation failure.
- `409` duplicate email.

Example:

```json
{
  "error": {
    "code": "DUPLICATE_EMAIL",
    "message": "An account with this email already exists.",
    "details": []
  }
}
```

### 2. POST /api/auth/login

- **Description:** Authenticate a user and issue a JWT access token.
- **Authentication:** Not required.
- **Required role:** Public.
- **Path parameters:** None.
- **Query parameters:** None.
- **Request headers:** `Content-Type: application/json`

```json
{
  "email": "alex@example.com",
  "password": "A-secure-password"
}
```

**Validation:**
- `email` is required and valid.
- `password` is required.
- Credentials must match an existing user.

**Success:** `200 OK`

```json
{
  "access_token": "<jwt-access-token>",
  "token_type": "bearer",
  "role": "CUSTOMER"
}
```

**Relevant errors:**
- `422` validation failure.
- `401` invalid credentials.

### 3. GET /api/auth/me

- **Description:** Return the authenticated user's account details.
- **Authentication:** Required; Bearer access token.
- **Required role:** Authenticated `CUSTOMER` or `ADMIN`.
- **Path parameters:** None.
- **Query parameters:** None.
- **Request headers:** `Authorization: Bearer <access_token>`
- **Request JSON:** None.

**Success:** `200 OK`

Returns the existing `UserResponse` fields:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Alex Smith",
  "email": "alex@example.com",
  "role": "CUSTOMER",
  "created_at": "2026-12-11T10:30:00Z"
}
```

The response does not include a password or password hash.

**Relevant errors:** `401 Unauthorized` for a missing, invalid, or expired access token.

## 4. Event endpoints

`ticket_price` and `total_price` are decimal amounts (serialized as decimal strings in JSON). The API does not convert or currency-format these values; the frontend formats them as Indian Rupees (INR) for display.

### 4. POST /api/events

- **Description:** Create a new event.
- **Authentication:** Required.
- **Required role:** `ADMIN`.
- **Path parameters:** None.
- **Query parameters:** None.
- **Request headers:** `Authorization: Bearer <access_token>` and `Content-Type: application/json`

```json
{
  "event_code": "CONF-2027-001",
  "name": "Cloud Architecture Conference",
  "venue": "Convention Hall",
  "category": "conference",
  "event_datetime": "2027-02-20T18:30:00Z",
  "ticket_price": "499.00",
  "available_seats": 250,
  "booking_mode": "legacy_aggregate"
}
```

**Validation:**
- `event_code`, `name`, `venue`, `category`, `event_datetime`, `ticket_price`, and `available_seats` are required.
- `event_code` is unique.
- `ticket_price` is a positive fixed decimal.
- `available_seats` is a non-negative whole number.
- `event_datetime` is timezone-aware.

**Success:** `201 Created`

```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "event_code": "CONF-2027-001",
  "name": "Cloud Architecture Conference",
  "venue": "Convention Hall",
  "category": "conference",
  "event_datetime": "2027-02-20T18:30:00Z",
  "ticket_price": "499.00",
  "available_seats": 250,
  "booking_mode": "legacy_aggregate"
}
```

**Relevant errors:** `401`, `403`, `422`, `409`.

### 5. GET /api/events

- **Description:** Return all upcoming events.
- **Authentication:** Required under the assessment's protected Events grouping.
- **Required role:** `CUSTOMER` or `ADMIN`.
- **Path parameters:** None.
- **Query parameters:** None proposed.
- **Request headers:** `Authorization: Bearer <access_token>`
- **Request JSON:** None.

**Success:** `200 OK`

```json
[
  {
    "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "event_code": "CONF-2027-001",
    "name": "Cloud Architecture Conference",
    "venue": "Convention Hall",
    "category": "conference",
    "event_datetime": "2027-02-20T18:30:00Z",
    "ticket_price": "499.00",
    "available_seats": 250,
    "booking_mode": "legacy_aggregate"
  }
]
```

**Validation:** Exclude events whose date/time has passed.

**Relevant errors:** `401`.

### 6. GET /api/events/search

- **Description:** Search events by name, venue, category, date range, or price range.
- **Authentication:** Required under the assessment's protected Events grouping.
- **Required role:** `CUSTOMER` or `ADMIN`.
- **Path parameters:** None.
- **Query parameters:** `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price`.
- **Request headers:** `Authorization: Bearer <access_token>`
- **Request JSON:** None.

Example:

```text
GET /api/events/search?name=cloud&category=conference&start_date=2027-02-01&end_date=2027-02-28&min_price=100&max_price=600
```

**Validation:**
- Query values are optional and composable.
- Date ranges must be valid and start before or at end.
- Price ranges must be valid and minimum not greater than maximum.
- Name and venue matching behavior is a proposed implementation detail.

**Success:** `200 OK`

```json
[
  {
    "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "event_code": "CONF-2027-001",
    "name": "Cloud Architecture Conference",
    "venue": "Convention Hall",
    "category": "conference",
    "event_datetime": "2027-02-20T18:30:00Z",
    "ticket_price": "499.00",
    "available_seats": 250
  }
]
```

**Relevant errors:** `401`, `422`.

### 7. PUT /api/events/{id}

- **Description:** Update an existing event.
- **Authentication:** Required.
- **Required role:** `ADMIN`.
- **Path parameters:** `id` is the event ID.
- **Query parameters:** None.
- **Request headers:** `Authorization: Bearer <access_token>` and `Content-Type: application/json`

All event fields are required for this contract:

```json
{
  "event_code": "CONF-2027-002",
  "name": "Updated Cloud Architecture Conference",
  "venue": "Main Convention Hall",
  "category": "conference",
  "event_datetime": "2027-02-20T19:30:00Z",
  "ticket_price": "525.00",
  "available_seats": 300
}
```

**Validation:**
- `event_code`, `name`, `venue`, `category`, `event_datetime`, `ticket_price`, and `available_seats` are all required.
- `event_code` must remain unique, excluding the event being updated.
- `ticket_price` must be a valid fixed-point price.
- `available_seats` must be a non-negative whole number and may not be reduced below confirmed legacy tickets. For assigned-seat events it must match availability derived from active seats and assignments; configure seats through the seat-layout endpoint.
- `event_datetime` must be timezone-aware.

**Success:** `200 OK`

```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "event_code": "CONF-2027-002",
  "name": "Updated Cloud Architecture Conference",
  "venue": "Main Convention Hall",
  "category": "conference",
  "event_datetime": "2027-02-20T19:30:00Z",
  "ticket_price": "525.00",
  "available_seats": 300,
  "booking_mode": "legacy_aggregate"
}
```

**Relevant errors:** `401`, `403`, `404`, `422`, `409`.

### 8. DELETE /api/events/{id}

- **Description:** Delete an event as an Admin operation.
- **Authentication:** Required.
- **Required role:** `ADMIN`.
- **Path parameters:** `id` is the event ID.
- **Query parameters:** None.
- **Request headers:** `Authorization: Bearer <access_token>`
- **Request JSON:** None.

**Success:** `204 No Content`

No response body is returned. Deletion must use a safe referential-integrity policy that preserves booking history.

**Relevant errors:** `401`, `403`, `404`, `409`.

## 5. Booking endpoints

### 9. POST /api/events/{id}/book

- **Description:** Book a ticket quantity for a legacy event or selected seats for an assigned-seat event.
- **Authentication:** Required.
- **Required role:** `CUSTOMER`.
- **Path parameters:** `id` is the event ID.
- **Query parameters:** None.
- **Request headers:** `Authorization: Bearer <access_token>` and `Content-Type: application/json`

```json
{
  "tickets": 2
}
```

Assigned-seat events use the same endpoint with a seat-ID selection:

```json
{
  "seat_ids": ["3fa85f64-5717-4562-b3fc-2c963f66afa6"]
}
```

**Validation:**
- Supply exactly one of `tickets` or `seat_ids`.
- Legacy events require a positive whole `tickets` quantity; assigned-seat events require a non-empty list of unique `seat_ids`.
- Every selected seat must belong to the event, be active, and have no active assignment.
- `tickets` is derived from the number of selected seats for assigned-seat bookings.
- Event exists and is not past/started.
- Event and requested seats are locked during booking. The database partial unique index also prevents multiple active assignments to a seat.
- Invalid requests do not modify available seats.
- Total price uses the ticket price at booking time multiplied by the ticket quantity or selected-seat count.

**Success:** `201 Created`

```json
{
  "id": "a4b7e8a1-31ab-4f0d-b43c-1fa9a92fce12",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "event_id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "tickets": 2,
  "total_price": "998.00",
  "booked_at": "2026-12-11T10:45:00Z",
  "status": "confirmed",
  "seats": []
}
```

**Relevant errors:** `401`, `403`, `404`, `422`, `409`.
Use `409` for unavailable seats, insufficient legacy availability, and past or started event conflicts. Assigned-seat responses include seat objects with `seat_id`, `row_label`, and `seat_number`; legacy responses return an empty `seats` list.

### 10. POST /api/events/{id}/add-seats

- **Description:** Add seats to an event.
- **Authentication:** Required.
- **Required role:** `ADMIN`.
- **Path parameters:** `id` is the event ID.
- **Query parameters:** None.
- **Request headers:** `Authorization: Bearer <access_token>` and `Content-Type: application/json`

```json
{
  "seats": 50
}
```

**Validation:**
- `seats` must be a positive whole number.
- Event must exist.
- Assigned-seat events must use the explicit seat-layout endpoint instead.

**Success:** `200 OK`

```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "available_seats": 300
}
```

**Relevant errors:** `401`, `403`, `404`, `422`, `409`.

### Individual seat layout endpoints

The seat endpoints require the additive `20261212_03` migration to be applied. Existing events remain in `legacy_aggregate` mode until an administrator configures an explicit layout. Existing bookings are never assigned seats automatically.

#### GET /api/events/{id}/seats

- **Authentication:** Not required.
- **Description:** Return the event's configured seats with derived `available`, `booked`, or `retired` status. A legacy event returns an empty seat list and `booking_mode: "legacy_aggregate"`.

#### PUT /api/events/{id}/seats

- **Authentication:** Required; `ADMIN` role.
- **Description:** Replace the desired explicit seat layout and enable assigned-seat mode.
- **Request body:** `{"seats":[{"row_label":"A","seat_number":1},{"row_label":"A","seat_number":2}]}`
- Row labels are trimmed and normalized to uppercase; labels must be 1–16 characters and seat numbers positive integers. Duplicate row/number pairs are rejected.
- A confirmed legacy booking prevents the mode transition. Omitted booked seats cannot be removed; seats with assignment history are retired, while seats without history may be removed. Retired seats cannot be reactivated.
- The response contains `event_id`, `booking_mode`, and each seat's `id`, row, number, and derived status. Assigned-seat bookings are accepted by `POST /api/events/{id}/book`.

#### DELETE /api/events/{id}/seats/{seat_id}

- **Authentication:** Required; `ADMIN` role.
- **Description:** Remove an unbooked seat or retire a seat with booking history. A currently booked seat cannot be removed.
- **Success:** `200 OK`, with `seat_id`, `retired`, and the updated `available_seats` count.

### 11. GET /api/bookings/me

- **Description:** Return the authenticated user's bookings.
- **Authentication:** Required.
- **Required role:** `CUSTOMER` or `ADMIN`.
- **Path parameters:** None.
- **Query parameters:** None proposed.
- **Request headers:** `Authorization: Bearer <access_token>`
- **Request JSON:** None.

**Success:** `200 OK`

```json
[
  {
    "id": "a4b7e8a1-31ab-4f0d-b43c-1fa9a92fce12",
    "event": {
      "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
      "event_code": "CONF-2027-001",
      "name": "Cloud Architecture Conference",
      "event_datetime": "2027-02-20T18:30:00Z"
    },
    "tickets": 2,
    "total_price": "998.00",
    "booked_at": "2026-12-11T10:45:00Z",
    "status": "confirmed",
    "seats": []
  }
]
```

**Validation:** Return only bookings owned by the authenticated user.

**Relevant errors:** `401`.

### 12. GET /api/admin/bookings

- **Description:** Return a paginated booking ledger for administrators.
- **Authentication:** Required Bearer access token.
- **Required role:** `ADMIN`.
- **Path parameters:** None.
- **Query parameters:**
  - `status`: optional `confirmed` or `cancelled` filter.
  - `search`: optional search across booking ID, customer name/email, and event code/name (maximum 100 characters).
  - `limit`: optional page size from 1 to 100; defaults to 25.
  - `offset`: optional zero-based offset; defaults to 0.
- **Request headers:** `Authorization: Bearer <access_token>`
- **Request JSON:** None.

**Success:** `200 OK`. The response contains `items`, `total`, `limit`, and `offset`. Each item contains the booking ID, customer name and email, event ID/code/name, ticket quantity, decimal `total_price`, `booked_at`, and booking `status`. The current booking model does not store a cancellation timestamp, so none is returned. Password hashes and authentication data are not included.

**Relevant errors:** `401` for missing or invalid authentication, `403` for a non-admin user, and `422` for invalid query parameters.

### 13. POST /api/bookings/{id}/cancel

- **Description:** Cancel a booking owned by the authenticated user.
- **Authentication:** Required.
- **Required role:** The authenticated booking owner; `ADMIN` may only cancel their own booking under this rule unless a separate policy is explicitly introduced.
- **Path parameters:** `id` is the booking ID.
- **Query parameters:** None.
- **Request headers:** `Authorization: Bearer <access_token>`
- **Request JSON:** No request body required.

**Validation:**
- Booking exists.
- Authenticated user is the booking owner.
- Booking is not already cancelled.
- Event has not started.
- Cancellation atomically changes status to `cancelled`; legacy bookings restore their ticket quantity, while assigned bookings release their active seat assignments and recalculate availability.

**Success:** `200 OK`

```json
{
  "id": "a4b7e8a1-31ab-4f0d-b43c-1fa9a92fce12",
  "status": "cancelled",
  "tickets_restored": 2,
  "available_seats": 250
}
```

**Relevant errors:** `401`, `403`, `404`, `409`.
Use `409` for an already-cancelled booking and for cancellation of a past or started event. Use `403` only when the authenticated user is not the booking owner.

## 6. Business rules

### BR-01: Unique event code

- **Related endpoints:** `POST /api/events`, `PUT /api/events/{id}`
- **Expected behavior:** Event codes are unique across all events. Creating or updating with an existing code is rejected clearly.
- **Relevant error:** `409 Duplicate Event Code`, or the proposed `DUPLICATE_EVENT_CODE` JSON code.
- **Planned test:** Positive: unique code accepted on create/update. Negative: duplicate code rejected on create and update without changing the event.

### BR-02: Ticket quantity

- **Related endpoint:** `POST /api/events/{id}/book`
- **Expected behavior:** `tickets` is a whole number of at least 1.
- **Relevant error:** `422` validation for field type/range or for a quantity outside the allowed domain.
- **Planned test:** Positive: book 1 or more valid whole tickets. Negative: reject zero, negative, fractional, string, or otherwise invalid quantity.

### BR-03: Ticket quantity cannot exceed seats

- **Related endpoint:** `POST /api/events/{id}/book`
- **Expected behavior:** Reject a quantity greater than currently available seats.
- **Relevant error:** `409` insufficient seats or proposed `INSUFFICIENT_SEATS`.
- **Planned test:** Positive: quantity equal to or below availability succeeds. Negative: quantity above availability fails.

### BR-04: Invalid booking leaves seats unchanged

- **Related endpoint:** `POST /api/events/{id}/book`
- **Expected behavior:** Validation, authorization, past-event, and insufficient-seat failures do not modify available seats or create a successful booking.
- **Relevant error:** `401`, `403`, `409`, or `422`.
- **Planned test:** Positive: valid booking decrements seats once. Negative: each invalid case is verified against unchanged seat count.

### BR-05: Past events cannot be booked

- **Related endpoint:** `POST /api/events/{id}/book`
- **Expected behavior:** An event whose date/time has passed or has started is rejected.
- **Relevant error:** `409` with proposed `PAST_EVENT` or `EVENT_ALREADY_STARTED`.
- **Planned test:** Positive: future event can be booked. Negative: past or started event is rejected.

### BR-06: Booking record

- **Related endpoint:** `POST /api/events/{id}/book`
- **Expected behavior:** A successful booking stores user, event, quantity, total price, booking timestamp, and status `confirmed` (or later `cancelled`).
- **Relevant error:** No successful record should exist for a rejected booking.
- **Planned test:** Positive: persisted record contains all required fields and initial status. Negative: invalid booking creates no successful booking.

### BR-07: Booking-time total price

- **Related endpoint:** `POST /api/events/{id}/book`
- **Expected behavior:** Persist `ticket_price_at_booking_time * tickets` as `total_price`.
- **Relevant error:** A wrong or recomputed price must not be accepted; database/service validation prevents it.
- **Planned test:** Positive: expected decimal total is stored. Negative: changing event price after booking does not alter a stored historical total.

### BR-08: Cancellation owner

- **Related endpoint:** `POST /api/bookings/{id}/cancel`
- **Expected behavior:** Only the user who made the booking may cancel it.
- **Relevant error:** `403` owner/authorization failure.
- **Planned test:** Positive: owner cancels. Negative: another authenticated user receives forbidden and no state changes.

### BR-09: Cancellation before event starts

- **Related endpoint:** `POST /api/bookings/{id}/cancel`
- **Expected behavior:** Cancellation is permitted only before the event starts.
- **Relevant error:** `409` with proposed `PAST_EVENT` or `EVENT_ALREADY_STARTED`.
- **Planned test:** Positive: future event cancellation succeeds. Negative: cancellation at or after event start fails.

### BR-10: Cancellation restores seats

- **Related endpoint:** `POST /api/bookings/{id}/cancel`
- **Expected behavior:** Successful cancellation sets status to `cancelled` and adds the booking quantity to available seats atomically.
- **Relevant error:** State/authorization/time failures leave status and seats unchanged.
- **Planned test:** Positive: status and availability change together. Negative: rejected cancellation does not restore seats.

### BR-11: No duplicate cancellation

- **Related endpoint:** `POST /api/bookings/{id}/cancel`
- **Expected behavior:** A booking already cancelled cannot be cancelled again.
- **Relevant error:** `409` proposed `BOOKING_ALREADY_CANCELLED`.
- **Planned test:** Positive: first eligible cancellation succeeds. Negative: second call fails and seats are not restored twice.

## 7. API workflows

### Registration and login

```mermaid
sequenceDiagram
    actor User
    participant UI as React SPA
    participant API as FastAPI
    participant Auth as Auth Module
    participant DB as PostgreSQL

    alt Register
        User->>UI: Submit name, email, password
        UI->>API: POST /api/auth/register
        API->>Auth: Hash password and create CUSTOMER
        Auth->>DB: Insert user
        DB-->>Auth: User record
        Auth-->>API: Created user
        API-->>UI: 201 response
    else Login
        User->>UI: Submit email, password
        UI->>API: POST /api/auth/login
        API->>Auth: Verify password
        Auth->>DB: Read user
        DB-->>Auth: User record
        Auth-->>API: Validated JWT
        API-->>UI: 200 access token
    end
```

### Event booking

```mermaid
sequenceDiagram
    actor Customer
    participant UI as React SPA
    participant API as FastAPI
    participant Booking as Booking Service
    participant DB as PostgreSQL

    Customer->>UI: Choose ticket quantity
    UI->>API: POST /api/events/{id}/book
    API->>Booking: Validate JWT and request
    Booking->>DB: Begin transaction and lock event
    alt Valid booking
        Booking->>DB: Insert confirmed booking and deduct seats
        DB-->>Booking: Commit
        Booking-->>API: Booking response
        API-->>UI: 201 booking
    else Invalid quantity
        Booking->>DB: Rollback
        Booking-->>API: Validation error
        API-->>UI: 422 Unprocessable Entity
    else Past or started event
        Booking->>DB: Rollback
        Booking-->>API: Event conflict
        API-->>UI: 409 Conflict
    else Insufficient seats
        Booking->>DB: Rollback
        Booking-->>API: Seat conflict
        API-->>UI: 409 Conflict
    end
```

### Booking cancellation

```mermaid
sequenceDiagram
    actor Customer
    participant UI as React SPA
    participant API as FastAPI
    participant Cancel as Cancellation Service
    participant DB as PostgreSQL

    Customer->>UI: Cancel eligible booking
    UI->>API: POST /api/bookings/{id}/cancel
    API->>Cancel: Authenticate owner and start cancellation
    Cancel->>DB: Begin transaction and lock booking/event
    alt Eligible
        Cancel->>DB: Set status cancelled and restore seats
        DB-->>Cancel: Commit
        Cancel-->>API: Cancelled booking
        API-->>UI: 200 response
    else Not owner
        Cancel->>DB: Rollback
        Cancel-->>API: Cancellation error
        API-->>UI: 403 Forbidden
    else Already cancelled or past/started event
        Cancel->>DB: Rollback
        Cancel-->>API: Cancellation conflict
        API-->>UI: 409 Conflict
    end
```

### Admin event creation

```mermaid
sequenceDiagram
    actor Admin
    participant UI as React SPA
    participant API as FastAPI
    participant Events as Event Service
    participant DB as PostgreSQL

    Admin->>UI: Submit event details
    UI->>API: POST /api/events
    API->>API: Validate JWT and ADMIN role
    API->>Events: Validate event
    Events->>DB: Insert event
    alt Unique event code
        DB-->>Events: Created event
        Events-->>API: Event
        API-->>UI: 201 response
    else Duplicate code
        DB-->>Events: Unique constraint conflict
        Events-->>API: Conflict
        API-->>UI: 409 response
    end
```
