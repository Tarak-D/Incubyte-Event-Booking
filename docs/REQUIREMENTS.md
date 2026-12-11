# Incubyte Event Ticket Booking System
## Assessment Requirements Traceability Matrix

**Source of truth:** *TDD Kata: Event Ticket Booking System*, original four-page Incubyte assessment supplied for this project. Requirement wording and scope below follow that assessment; selected technologies and the planned file locations are identified separately from assessment mandates.

## 1. Project scope and current baseline

The objective is to design, build, and test a full-stack Event Ticket Booking System. The assessment evaluates API development, database management, frontend implementation, testing, and modern development workflows, including AI tools.

This matrix covers the backend REST API, persistent data, token-based authentication, event and booking rules, React single-page frontend, engineering practices, AI usage, repository rules, and submission deliverables.

### Current implementation baseline

These are repository observations, not claims that the assessment is complete:

- The backend directory exists but contains no implementation files.
- The frontend is a React/Vite starter with Tailwind CSS v4 configured, a design foundation, and one starter-page smoke test. It does not yet implement booking-system pages or behavior.
- `docs/`, `prompts/`, and `screenshots/` exist but are empty. There is no root `README.md`.
- The existing frontend build succeeded and its test run passed one test. These results validate only the current starter foundation, not the assessment features.
- The local history currently contains one root commit, `fd3b8b9` (`2026-12-11 15:07:09 +05:30`). The repository does not record the assessment receipt timestamp, so the required date comparison is not yet verified.
- The configured origin is `https://github.com/Tarak-D/Incubyte-Event-Booking.git`. This does not by itself mean the assessment has been submitted.

### Status definitions

| Status | Meaning |
|---|---|
| `NOT_STARTED` | No implementation for the requirement is evidenced yet. |
| `IN_PROGRESS` | Work exists, but the requirement is only partially satisfied. |
| `IMPLEMENTED` | The requirement is implemented, but relevant verification evidence is not yet recorded. |
| `VERIFIED` | The implementation exists and relevant test or other direct verification evidence passes. |

Planned test scenarios in this document are **not executed evidence**. All implementation locations labeled “planned” are proposals, not existing files. No requirement is marked `VERIFIED` based solely on a plan or on the starter smoke test.

## 2. Mandatory versus optional requirements

### Mandatory assessment expectations

- Implement the backend API using one allowed language/framework option and connect it to a persistent database; an in-memory database alone is insufficient.
- Support registration, login, and token-based authentication; implement the listed event and booking endpoints and business rules.
- Build a modern React single-page application using HTML5, CSS3, and Tailwind, with the specified user and admin functionality.
- Write tests before implementing functionality. The assessment expects a visible Red-Green-Refactor history, especially for backend logic, and asks for high coverage with meaningful cases.
- Follow clean, readable, maintainable coding practices, SOLID principles and other design best practices; use meaningful documentation/comments and clear naming.
- Use Git, commit frequently with descriptive messages, meet the fresh-repository and first-commit-date rules, and avoid plagiarism.
- Be transparent about AI usage. Add AI co-author attribution to every AI-assisted commit, include the exact `My AI Usage` section in the README, and preserve complete assessment-related AI histories as specified.
- Provide the required repository/bundle submission, README, screenshots, test report, and AI histories.

### Optional or conditional items and suggested techniques

- **Optional:** A link to a deployed live application is listed as “Optional, Brownie Points.”
- **Alternative submission method:** Submit either a public GitHub repository link or a Git bundle. The bundle procedure applies if that option is chosen.
- **Choices, not fixed mandates:** The PDF permits several backend stacks, persistent databases, and token-authentication approaches. This project has selected Python, FastAPI, PostgreSQL, SQLAlchemy, JWT, Pydantic, and Pytest; only the broader allowed-stack, persistent-database, and token-authentication requirements are mandated.
- The named technologies, category examples, request-body examples, and example AI tools in the PDF illustrate acceptable approaches; they do not require every listed alternative or example.
- No numeric test-coverage threshold is specified. Do not invent one.

## 3. Requirement traceability matrix

`Test Evidence` distinguishes planned test scenarios from evidence actually present. Business-rule rows include their relevant endpoint and both positive and negative scenarios as requested.

| ID | Requirement | Category | Planned Implementation | Test Evidence | Status |
|---|---|---|---|---|---|
| OBJ-01 | Design, build, and test a full-stack Event Ticket Booking System covering API development, database management, frontend implementation, testing, modern development workflows, and AI tools. | Project objective — mandatory | Backend under `backend/app/`; SPA under `frontend/src/`; project workflow and submission docs at the repository root and under `docs/` (all paths planned except current frontend scaffold). | No end-to-end system evidence. The existing frontend build and one starter smoke test do not verify the full-stack objective. | IN_PROGRESS |
| BE-01 | Choose one permitted backend stack: Node.js/TypeScript with Express/NestJS, Python with Django/FastAPI, or Ruby with Rails. **Selected:** Python with FastAPI. | Backend technology — one permitted choice | `backend/app/main.py` and `backend/app/api/` (planned). | No backend implementation or tests present. | NOT_STARTED |
| BE-02 | Connect the application to a persistent database such as PostgreSQL, MongoDB, or SQLite; an in-memory database alone is insufficient. **Selected:** PostgreSQL. | Backend infrastructure — mandatory | `backend/app/db/`, SQLAlchemy models, and database migrations (planned). | No database configuration, migration, or persistence test present. | NOT_STARTED |
| BE-03 | Users can register and log in; use token-based authentication, such as JWT, to secure applicable endpoints. **Selected:** JWT. | Backend authentication — mandatory | `backend/app/api/routes/auth.py`, `backend/app/core/security.py`, and auth dependencies (planned). | No authentication implementation or tests present. | NOT_STARTED |
| BE-04 | Use the project’s selected supporting tools: SQLAlchemy, Pydantic, and Pytest. These are selected implementation choices, not specific libraries required by the PDF. | Selected implementation choices | SQLAlchemy persistence/models, Pydantic request/response schemas, and Pytest tests under `backend/app/` and `backend/tests/` (planned). | None of these backend files or tests are present. | NOT_STARTED |
| EVT-01 | Every event has a unique ID. | Event data — mandatory | `backend/app/models/event.py` and event schema (planned). | Planned: create/read events and verify each persisted event has a distinct ID. No test exists. | NOT_STARTED |
| EVT-02 | Every event has an event code. | Event data — mandatory | Event model/schema and event create/update validation (planned). | Planned: create/read an event and confirm its event code is present. No test exists. | NOT_STARTED |
| EVT-03 | Every event has a name. | Event data — mandatory | Event model/schema (planned). | Planned: create/read an event with its name. No test exists. | NOT_STARTED |
| EVT-04 | Every event has a venue. | Event data — mandatory | Event model/schema (planned). | Planned: create/read an event with its venue. No test exists. | NOT_STARTED |
| EVT-05 | Every event has a category (examples in the PDF: concert, conference, sports, theatre). | Event data — mandatory | Event model/schema and event search (planned). | Planned: persist and return a category; search by category. No test exists. | NOT_STARTED |
| EVT-06 | Every event has a date and time. | Event data — mandatory | Event model/schema with date/time handling (planned). | Planned: persist and return event date/time; exercise upcoming, search-range, and past-event behavior. No test exists. | NOT_STARTED |
| EVT-07 | Every event has a ticket price. | Event data — mandatory | Event model/schema and booking price calculation (planned). | Planned: persist and return ticket price; verify booking total uses the price at booking time. No test exists. | NOT_STARTED |
| EVT-08 | Every event has a number of seats available. | Event data — mandatory | Event model and transactional booking/seat-management services (planned). | Planned: create/read available seats and verify booking/add-seats changes. No test exists. | NOT_STARTED |
| API-AUTH-01 | `POST /api/auth/register` — register a user. | Backend API — Auth | `backend/app/api/routes/auth.py` and registration service/schema (planned). | Planned API tests for successful registration and invalid/duplicate registration input. No test exists. | NOT_STARTED |
| API-AUTH-02 | `POST /api/auth/login` — log in a user. | Backend API — Auth | `backend/app/api/routes/auth.py` and login/token service (planned). | Planned API tests for successful login/token issuance and rejected invalid credentials. No test exists. | NOT_STARTED |
| API-EVENT-01 | `POST /api/events` — add a new event; Admin only. | Backend API — Events (Protected group) | `backend/app/api/routes/events.py`, event service, and Admin authorization dependency (planned). | Planned tests for Admin creation and non-Admin rejection. No test exists. | NOT_STARTED |
| API-EVENT-02 | `GET /api/events` — view a list of all upcoming events. | Backend API — Events (Protected group) | `backend/app/api/routes/events.py` and upcoming-event query (planned). | Planned tests that upcoming events are returned and past events are excluded. No test exists. | NOT_STARTED |
| API-EVENT-03 | `GET /api/events/search` — search by name, venue, category, date range, or price range. | Backend API — Events (Protected group) | `backend/app/api/routes/events.py` and event search/query service (planned). | Planned API tests for each named search dimension and range. No test exists. | NOT_STARTED |
| API-EVENT-04 | `PUT /api/events/:id` — update an event’s details; Admin only. | Backend API — Events (Protected group) | `backend/app/api/routes/events.py`, event service, and Admin authorization dependency (planned). | Planned tests for Admin update, non-Admin rejection, and missing event handling. No test exists. | NOT_STARTED |
| API-EVENT-05 | `DELETE /api/events/:id` — delete an event; Admin only. | Backend API — Events (Protected group) | `backend/app/api/routes/events.py`, event service, and Admin authorization dependency (planned). | Planned tests for Admin deletion and non-Admin rejection. No test exists. | NOT_STARTED |
| API-BOOK-01 | `POST /api/events/:id/book` — book tickets; request body carries the number of tickets, e.g. `{ "tickets": 2 }`; available seats decrease by that amount. | Backend API — Bookings (Protected group) | `backend/app/api/routes/bookings.py` or booking route module, booking service, and transaction (planned). | Planned tests for valid ticket quantity, booking record, and seat decrement. No test exists. | NOT_STARTED |
| API-BOOK-02 | `POST /api/events/:id/add-seats` — add seats, e.g. `{ "seats": 50 }`; Admin only. | Backend API — Bookings (Protected group) | `backend/app/api/routes/events.py` or seat-management route module and Admin authorization dependency (planned). | Planned tests for Admin seat addition and non-Admin rejection. No test exists. | NOT_STARTED |
| API-BOOK-03 | `GET /api/bookings/me` — view the logged-in user’s bookings. | Backend API — Bookings (Protected group) | `backend/app/api/routes/bookings.py` and user-scoped booking query (planned). | Planned test that the authenticated user sees their bookings, not another user’s. No test exists. | NOT_STARTED |
| API-BOOK-04 | `POST /api/bookings/:id/cancel` — cancel a booking, restricted to the user who made it and subject to the cancellation rules. | Backend API — Bookings (Protected group) | `backend/app/api/routes/bookings.py` and cancellation service (planned). | Planned owner, event-time, seat-restoration, and duplicate-cancellation tests. No test exists. | NOT_STARTED |
| BR-01 | Event codes are unique. Creating or updating an event with a code that already exists is rejected with a clear error. | Business rule — event identity | Planned: unique database constraint in `backend/app/models/event.py` plus validation/error mapping in the event service. | Endpoint: `POST /api/events`, `PUT /api/events/:id`. Positive (planned): create a unique code and update to an unused code. Negative (planned): duplicate code on create and on update returns a clear error. No executed test evidence. | NOT_STARTED |
| BR-02 | Ticket quantity is a whole number of at least one. | Business rule — booking validation | Planned: request validation in booking schema and `backend/app/services/booking_service.py`. | Endpoint: `POST /api/events/:id/book`. Positive (planned): book a whole quantity of one or more. Negative (planned): reject zero, a negative quantity, or a fractional quantity. No executed test evidence. | NOT_STARTED |
| BR-03 | Ticket quantity cannot exceed available seats. | Business rule — booking validation | Planned: availability check in `backend/app/services/booking_service.py` within the booking transaction. | Endpoint: `POST /api/events/:id/book`. Positive (planned): book no more than available seats. Negative (planned): reject a quantity greater than available seats. No executed test evidence. | NOT_STARTED |
| BR-04 | Invalid booking requests must not change available seats. | Business rule — booking integrity | Planned: validate before mutation and commit atomically in `backend/app/services/booking_service.py`. | Endpoint: `POST /api/events/:id/book`. Positive (planned): a valid booking decrements seats by its quantity. Negative (planned): an invalid quantity or insufficient-seat request is rejected and leaves the seat count unchanged. No executed test evidence. | NOT_STARTED |
| BR-05 | An event whose date and time have passed cannot be booked. | Business rule — event eligibility | Planned: compare event date/time with the booking time in `backend/app/services/booking_service.py`. | Endpoint: `POST /api/events/:id/book`. Positive (planned): a not-yet-started event can be booked when other rules pass. Negative (planned): a past event is rejected. No executed test evidence. | NOT_STARTED |
| BR-06 | Every successful booking stores the user, event, ticket quantity, total price, booking date/time, and a status of `confirmed` or `cancelled`. | Business rule — booking record | Planned: `backend/app/models/booking.py`, booking schema, and `backend/app/services/booking_service.py`. | Endpoint: `POST /api/events/:id/book` (record creation); cancellation endpoint updates status. Positive (planned): verify all required fields and initial `confirmed` status are stored. Negative (planned): a rejected booking does not create a successful booking record. No executed test evidence. | NOT_STARTED |
| BR-07 | Total price is the ticket price at the time of booking multiplied by ticket quantity. | Business rule — price snapshot | Planned: calculate and persist total in `backend/app/services/booking_service.py` and booking model. | Endpoint: `POST /api/events/:id/book`. Positive (planned): total equals booking-time ticket price × quantity. Negative (planned): verify a total based on a different price or quantity is not accepted/stored. No executed test evidence. | NOT_STARTED |
| BR-08 | Only the user who made a booking may cancel it. | Business rule — cancellation authorization | Planned: ownership check in `backend/app/services/cancellation_service.py` or booking service. | Endpoint: `POST /api/bookings/:id/cancel`. Positive (planned): owner can request cancellation before event start. Negative (planned): a different user is rejected. No executed test evidence. | NOT_STARTED |
| BR-09 | Cancellation is allowed only before the event starts. | Business rule — cancellation eligibility | Planned: event-time check in cancellation service. | Endpoint: `POST /api/bookings/:id/cancel`. Positive (planned): owner cancels before event start. Negative (planned): cancellation at or after start is rejected. No executed test evidence. | NOT_STARTED |
| BR-10 | Successful cancellation marks the booking `cancelled` and returns its tickets to available seats. | Business rule — cancellation state | Planned: atomic booking status and event-seat update in cancellation service. | Endpoint: `POST /api/bookings/:id/cancel`. Positive (planned): status changes to `cancelled` and the booked quantity is restored. Negative (planned): a cancellation rejected by authorization/time eligibility does not perform the successful cancellation effects. No executed test evidence. | NOT_STARTED |
| BR-11 | A booking cannot be cancelled twice. | Business rule — cancellation idempotency | Planned: status guard in cancellation service and transaction. | Endpoint: `POST /api/bookings/:id/cancel`. Positive (planned): first eligible cancellation succeeds. Negative (planned): a second cancellation is rejected and seats are not restored a second time. No executed test evidence. | NOT_STARTED |
| FE-01 | Build a modern single-page application using HTML5, CSS3, Tailwind, and React. | Frontend technology — mandatory | Existing scaffold: `frontend/index.html`, `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/index.css`; complete SPA remains planned. | Current evidence: `npm run build` succeeded and `npm run test` passed one starter smoke test. These do not verify the event-booking application. | IN_PROGRESS |
| FE-02 | Provide a user registration form. | Frontend functionality — mandatory | Planned: `frontend/src/pages/RegisterPage.tsx` and auth form components. | Planned UI/API integration tests for rendering, validation, and successful/rejected registration. No feature test exists. | NOT_STARTED |
| FE-03 | Provide a user login form. | Frontend functionality — mandatory | Planned: `frontend/src/pages/LoginPage.tsx` and auth form components. | Planned UI/API integration tests for rendering, validation, and successful/rejected login. No feature test exists. | NOT_STARTED |
| FE-04 | Provide a dashboard or homepage displaying all upcoming events. | Frontend functionality — mandatory | Planned: `frontend/src/pages/DashboardPage.tsx`, event query client, and event cards. | Planned test that upcoming events render and past events are not shown. No feature test exists. | NOT_STARTED |
| FE-05 | Provide functionality to search and filter events. | Frontend functionality — mandatory | Planned: event search/filter controls on the dashboard and corresponding API client. | Planned tests for name, venue, category, date range, and price range filters. No feature test exists. | NOT_STARTED |
| FE-06 | Each event has a `Book` button that lets the user choose how many tickets to book. | Frontend functionality — mandatory | Planned: `frontend/src/components/events/EventCard.tsx` and booking quantity control/dialog. | Planned UI test for the button and selecting a ticket quantity; integration test for booking. No feature test exists. | NOT_STARTED |
| FE-07 | Disable booking when an event is sold out or has already started. | Frontend functionality — mandatory | Planned: booking eligibility state in event card/booking control. | Planned tests for sold-out and already-started event states; button must be disabled in both. No feature test exists. | NOT_STARTED |
| FE-08 | Provide a `My Bookings` page listing the logged-in user’s bookings. | Frontend functionality — mandatory | Planned: `frontend/src/pages/MyBookingsPage.tsx` and booking list/card components. | Planned test that the signed-in user’s booking list is displayed. No feature test exists. | NOT_STARTED |
| FE-09 | Show a `Cancel` button on bookings that can still be cancelled. | Frontend functionality — mandatory | Planned: booking card cancellation control and eligibility display on My Bookings. | Planned tests for eligible and ineligible bookings and cancellation result. No feature test exists. | NOT_STARTED |
| FE-10 | For Admin users, provide forms/UI to add, update, and delete events. | Frontend functionality — mandatory | Planned: `frontend/src/pages/AdminEventsPage.tsx`, event form, and event management controls. | Planned tests for Admin controls/actions and absence or rejection for non-Admin users. No feature test exists. | NOT_STARTED |
| FE-11 | Provide Admin UI to add seats to an event. | Frontend functionality — mandatory | Planned: seat-management control/dialog in the Admin event UI. | Planned tests for entering seats and displaying the updated availability. No feature test exists. | NOT_STARTED |
| FE-12 | Make the application visually appealing, responsive, and provide a great user experience. | Frontend design — mandatory qualitative expectation | Planned: responsive layouts, visual hierarchy, accessible controls, and the established hybrid SaaS design foundation in `frontend/src/index.css`. | Current CSS foundation exists; no finished booking UI or responsive behavior tests/review are present. | IN_PROGRESS |
| ENG-01 | Write tests before implementing functionality. | Engineering practice — expected | Planned: write backend and frontend behavior tests first in `backend/tests/` and `frontend/src/` test files. | One existing starter smoke test is present; no feature-first test evidence is present. | IN_PROGRESS |
| ENG-02 | Show a clear Red-Green-Refactor pattern in commit history, especially for backend logic. | Engineering practice — expected | Planned: keep focused commits that expose failing test, passing implementation, and refactoring stages. | Current history contains one root commit only; no feature cycle or backend history is evidenced. | NOT_STARTED |
| ENG-03 | Aim for high test coverage with meaningful test cases. | Engineering practice — expected | Planned: meaningful unit/API/UI tests across business rules; no numeric threshold is specified by the assessment. | One starter smoke test exists; no assessment-feature coverage report exists. | NOT_STARTED |
| ENG-04 | Write clean and readable code. | Engineering practice — expected | Apply consistent formatting and straightforward implementation in planned backend modules and frontend components/services. | Backend is empty and frontend remains a starter; no assessment-level code review evidence exists. | NOT_STARTED |
| ENG-05 | Follow SOLID principles and other best practices in software design. | Engineering practice — expected | Apply appropriate design principles to planned backend and frontend modules. | No assessment implementation or design review evidence exists. | NOT_STARTED |
| ENG-06 | Keep the code maintainable. | Engineering practice — expected | Use a maintainable structure for planned backend modules and frontend components/services. | Backend is empty and frontend remains a starter; no assessment-level maintainability review exists. | NOT_STARTED |
| ENG-07 | Ensure code is well-documented with meaningful comments. | Engineering practice — expected | Add comments where they clarify non-obvious behavior in implementation modules (planned). | No assessment implementation or documentation review evidence exists. | NOT_STARTED |
| ENG-08 | Use clear naming conventions. | Engineering practice — expected | Use consistent, descriptive names for API schemas, models, services, React pages/components, and tests. | No assessment-level naming review exists. | NOT_STARTED |
| ENG-09 | Use Git for version control. | Engineering practice — mandatory | Continue using the existing repository and preserve its history. | Git repository and origin exist; one root commit is visible. | IN_PROGRESS |
| ENG-10 | Commit changes frequently. | Engineering practice — expected | Make small, focused commits throughout implementation. | Only one commit is currently visible; frequent development commits are not evidenced. | NOT_STARTED |
| ENG-11 | Use clear, descriptive commit messages that narrate the development journey. | Engineering practice — expected | Use descriptive messages for future feature/test/refactor commits. | Existing root commit subject is `chore: Initialize frontend foundation`; no development journey is yet recorded. | IN_PROGRESS |
| AI-01 | AI tools are encouraged and expected; be transparent about AI usage. | AI usage — mandatory expectation | Track tools and assessment-related sessions; document actual use in root `README.md` (planned). | This repository has no root README or AI usage record yet. | IN_PROGRESS |
| AI-02 | Every commit where an AI tool was used must include the AI as a co-author. | AI usage — mandatory | For each AI-assisted commit, add the appropriate `Co-authored-by: AI Tool Name <AI@users.noreply.github.com>`-style trailer at the end, preceded by two empty lines as specified in the assessment. Do not rewrite existing history. | Current root commit has no co-author trailer in the visible subject; whether AI was used for that commit is unknown. No commits were created for this documentation task. | IN_PROGRESS |
| AI-03 | Root `README.md` must have a section titled exactly `My AI Usage`. | AI usage — mandatory | Add a heading with the exact title in root `README.md` (planned). | Root README is absent. | NOT_STARTED |
| AI-04 | List all AI tools used. | AI usage — mandatory README content | List only tools actually used on the assessment in `My AI Usage` (planned). | No AI usage section exists. | NOT_STARTED |
| AI-05 | Explain how each AI tool was used. | AI usage — mandatory README content | Describe actual uses for each listed tool in `My AI Usage` (planned). | No AI usage section exists. | NOT_STARTED |
| AI-06 | Reflect on how AI impacted the workflow. | AI usage — mandatory README content | Add a candid workflow reflection to `My AI Usage` (planned). | No AI usage section exists. | NOT_STARTED |
| AI-07 | Be prepared to discuss AI usage in detail during the interview and explain responsible/effective use. | AI usage — mandatory interview expectation | Keep accurate records and prepare to discuss tool use and decisions (planned). | No interview preparation evidence recorded. | NOT_STARTED |
| AI-08 | Preserve complete AI chat histories; include every session used on this assessment. Store them in root `prompts/` exactly as tool exports/saves them or as public share links. | AI usage — mandatory history | Preserve original exports/share links under `prompts/` (planned; existing folder is empty). | No history exports or share links are present in `prompts/`. | NOT_STARTED |
| AI-09 | Do not summarize, edit, or convert the preserved histories. | AI usage — mandatory history integrity | Keep each export in its original format without rewriting it (planned). | No history exports are present to inspect. | NOT_STARTED |
| AI-10 | Redact credentials, personal information, and local paths when appropriate. If a tool cannot export/store history, preserve a complete copy of each conversation in `prompts/` and name the tool. | AI usage — mandatory privacy/fallback | Store original exports where possible; otherwise save a complete, tool-named conversation copy, applying only the permitted redactions (planned). | No exports or fallback copies are present. | NOT_STARTED |
| SUB-01 | Submit a public Git repository link or a Git bundle link. | Submission deliverable — mandatory, choose one | Use the configured repository link or create and submit a verified Git bundle. | Origin is configured to `https://github.com/Tarak-D/Incubyte-Event-Booking.git`; no submission evidence is recorded. | IN_PROGRESS |
| SUB-02 | Provide a comprehensive root `README.md` with a clear explanation of the project. | Submission deliverable — mandatory | Create root `README.md` with the project explanation (planned). | Root README is absent. | NOT_STARTED |
| SUB-03 | Include detailed local setup and run instructions for both backend and frontend in the README. | Submission deliverable — mandatory | Add separate backend and frontend setup/run instructions to root `README.md` (planned). | Root README and backend implementation are absent. | NOT_STARTED |
| SUB-04 | Include screenshots of the final application in action in the README. | Submission deliverable — mandatory | Capture final application screenshots under `screenshots/` and reference them in root `README.md` (planned). | `screenshots/` is empty; no final application exists yet. | NOT_STARTED |
| SUB-05 | Include the mandatory `My AI Usage` section in the README. | Submission deliverable — mandatory | Root README section with exact heading and required disclosures (planned). | Root README is absent. | NOT_STARTED |
| SUB-06 | Provide a test report showing the results of the test suite. | Submission deliverable — mandatory | Record actual test commands and results in a report, for example `docs/TEST_REPORT.md`, or another clearly documented submission location (planned). | A starter test has been run, but no persistent assessment test report exists. | NOT_STARTED |
| SUB-07 | Include complete AI history for every assessment session in root `prompts/`, in original export format or as public share links. | Submission deliverable — mandatory | Preserve each complete session export/link under `prompts/` (planned). | `prompts/` is empty. | NOT_STARTED |
| SUB-08 | Optionally provide a link to a deployed live application. | Submission deliverable — optional, “Brownie Points” | Deploy and record a live link only if pursued (optional). | No deployed application or link is evidenced. | NOT_STARTED |
| SUB-09 | If submitting a Git bundle: commit all work, run `git bundle create <your-full-name>.bundle --all`, verify it with `git bundle verify <your-full-name>.bundle`, and upload it using the assessment’s provided upload link. | Submission procedure — conditional on bundle option | Follow the assessment’s bundle steps if choosing bundle submission; do not create a bundle unless that option is selected. | No bundle or verification result exists. | NOT_STARTED |
| FRESH-01 | Start a new repository for this kata. | Fresh repository — mandatory | Continue in the dedicated Incubyte Event Booking repository; do not reuse/adapt an earlier assessment repository. | Current repository has one visible root commit and the event-booking origin; prior-repository reuse cannot be established from this metadata alone. | IN_PROGRESS |
| FRESH-02 | The repository’s first commit must be dated after receipt of the assessment. | Fresh repository — mandatory | Preserve history; compare the first commit timestamp with the actual receipt timestamp. | First commit is `fd3b8b9`, dated `2026-12-11 15:07:09 +05:30`; receipt time is not recorded here, so the comparison remains unverified. | IN_PROGRESS |
| FRESH-03 | Repositories reused or adapted from earlier Incubyte assessments (including Sweet Shop or Car Dealership katas) will be rejected. | Fresh repository — mandatory | Keep this implementation in the dedicated new repository and do not reuse/adapt earlier kata work. | Repository metadata alone cannot verify the originality/reuse history. | IN_PROGRESS |
| FRESH-04 | Plagiarism is strictly forbidden; do not submit code copied from other repositories or developers. | Originality — mandatory | Produce original work; AI may augment the developer’s work but does not permit copied submissions. | No originality audit has been performed; no claim of completion is made. | IN_PROGRESS |

## 4. API endpoint inventory

The assessment groups the event endpoints under **Events (Protected)** and booking endpoints under **Bookings (Protected)**. Admin-only and booking-owner restrictions are preserved below. The endpoint paths are written exactly as supplied; `:id` denotes the assessment’s path parameter notation.

| Group | Method and path | Assessment behavior / access |
|---|---|---|
| Auth | `POST /api/auth/register` | Register a user. |
| Auth | `POST /api/auth/login` | Log in a user. |
| Events (Protected) | `POST /api/events` | Add an event; Admin only. |
| Events (Protected) | `GET /api/events` | List all upcoming events. |
| Events (Protected) | `GET /api/events/search` | Search by name, venue, category, date range, or price range. |
| Events (Protected) | `PUT /api/events/:id` | Update event details; Admin only. |
| Events (Protected) | `DELETE /api/events/:id` | Delete an event; Admin only. |
| Bookings (Protected) | `POST /api/events/:id/book` | Book tickets; body example `{ "tickets": 2 }`; decrease available seats by that amount. |
| Bookings (Protected) | `POST /api/events/:id/add-seats` | Add seats; body example `{ "seats": 50 }`; Admin only. |
| Bookings (Protected) | `GET /api/bookings/me` | List the logged-in user’s bookings. |
| Bookings (Protected) | `POST /api/bookings/:id/cancel` | Cancel a booking subject to owner, event-time, and repeat-cancellation rules. |

## 5. Business rule inventory

The following inventory corresponds one-to-one with `BR-01`–`BR-11`. For each rule, the matrix records a planned backend location, relevant endpoint, and planned positive and negative test scenarios. No scenario in this inventory has been executed yet.

| ID | Rule summary | Planned backend location | Relevant endpoint | Planned positive scenario | Planned negative scenario |
|---|---|---|---|---|---|
| BR-01 | Event code unique on create and update; duplicate rejected clearly. | `backend/app/models/event.py`; event service | `POST /api/events`, `PUT /api/events/:id` | Create unique code; update to unused code. | Duplicate code on create and update returns clear error. |
| BR-02 | Ticket quantity is a whole number ≥ 1. | Booking schema/service | `POST /api/events/:id/book` | Book a whole quantity of at least one. | Reject zero, negative, or fractional quantity. |
| BR-03 | Quantity cannot exceed available seats. | Booking service/transaction | `POST /api/events/:id/book` | Book quantity at or below availability. | Reject quantity above availability. |
| BR-04 | Invalid booking must not change seats. | Booking service/transaction | `POST /api/events/:id/book` | Valid booking decrements by requested quantity. | Invalid request rejected with unchanged seat count. |
| BR-05 | Past event cannot be booked. | Booking service | `POST /api/events/:id/book` | Book an event that has not passed/started. | Reject an event whose date and time have passed. |
| BR-06 | Successful booking stores all required fields and an allowed status. | Booking model/service | `POST /api/events/:id/book`; `POST /api/bookings/:id/cancel` | Persist user, event, quantity, total, booking date/time, and `confirmed` status. | Rejected booking does not create a successful booking record. |
| BR-07 | Total uses ticket price at booking time × quantity. | Booking service/model | `POST /api/events/:id/book` | Verify exact booking-time price multiplication. | Reject/identify a total using another price or quantity. |
| BR-08 | Only booking owner can cancel. | Cancellation service | `POST /api/bookings/:id/cancel` | Owner cancels before event starts. | Different user’s cancellation is rejected. |
| BR-09 | Cancellation only before event starts. | Cancellation service | `POST /api/bookings/:id/cancel` | Cancellation before start is accepted if other rules pass. | At/after event start is rejected. |
| BR-10 | Successful cancellation marks cancelled and returns tickets to availability. | Cancellation service/transaction | `POST /api/bookings/:id/cancel` | Verify status and exact seat restoration. | Ineligible/unauthorized cancellation does not perform successful cancellation effects. |
| BR-11 | Booking cannot be cancelled twice. | Cancellation service/status guard | `POST /api/bookings/:id/cancel` | First eligible cancellation succeeds. | Second cancellation rejected; seats are not restored twice. |

## 6. Frontend page and component inventory

The assessment requires functionality, not particular route names or component names. The file names below are proposed locations only. Current `frontend/src/App.tsx` remains the starter page; none of these assessment pages/components are implemented.

| Assessment functionality | Planned page/component location | Status |
|---|---|---|
| Registration form | `frontend/src/pages/RegisterPage.tsx` and auth form components | NOT_STARTED |
| Login form | `frontend/src/pages/LoginPage.tsx` and auth form components | NOT_STARTED |
| Upcoming-events dashboard/homepage | `frontend/src/pages/DashboardPage.tsx`, event list/card | NOT_STARTED |
| Search and filtering | Dashboard search/filter controls and event API client | NOT_STARTED |
| Book button and ticket quantity choice | `frontend/src/components/events/EventCard.tsx`, booking quantity control/dialog | NOT_STARTED |
| Disable booking for sold-out or already-started event | Event card/booking eligibility state | NOT_STARTED |
| My Bookings listing | `frontend/src/pages/MyBookingsPage.tsx`, booking list/cards | NOT_STARTED |
| Cancellation controls only where cancellable | Booking card and cancellation control | NOT_STARTED |
| Admin add/update/delete events | `frontend/src/pages/AdminEventsPage.tsx`, event form and management controls | NOT_STARTED |
| Admin add seats | Admin event seat-management control | NOT_STARTED |
| Responsive, visually appealing experience | Responsive layouts and styling in frontend pages/components and CSS | NOT_STARTED |

## 7. Engineering practice checklist

- [ ] `ENG-01` — Write tests before implementing functionality.
- [ ] `ENG-02` — Show Red-Green-Refactor in commit history, especially backend logic.
- [ ] `ENG-03` — Aim for high coverage with meaningful test cases; no numeric threshold is specified.
- [ ] `ENG-04` — Write clean and readable code.
- [ ] `ENG-05` — Follow SOLID principles and other software design best practices.
- [ ] `ENG-06` — Keep code maintainable.
- [ ] `ENG-07` — Document code with meaningful comments.
- [ ] `ENG-08` — Use clear naming conventions.
- [ ] `ENG-09` — Use Git for version control.
- [ ] `ENG-10` — Commit changes frequently.
- [ ] `ENG-11` — Use clear, descriptive commit messages that narrate development.

## 8. AI usage policy checklist

- [ ] `AI-01` — Use AI transparently; the assessment encourages and expects AI tools.
- [ ] `AI-02` — Add an AI co-author trailer to every AI-assisted commit. Follow the assessment’s instruction to place two empty lines before the trailer; do not rewrite existing history.
- [ ] `AI-03` — Add a root README section titled exactly `My AI Usage`.
- [ ] `AI-04` — List every AI tool actually used.
- [ ] `AI-05` — Explain how each tool was used.
- [ ] `AI-06` — Reflect on AI’s impact on the workflow.
- [ ] `AI-07` — Be prepared to discuss AI usage in detail during the interview.
- [ ] `AI-08` — Preserve every assessment-related AI session completely in root `prompts/`, in its original tool-exported format or as a public share link.
- [ ] `AI-09` — Do not summarize, edit, or convert preserved history.
- [ ] `AI-10` — Redact credentials, personal information, and local paths when appropriate. If a tool cannot export/store history, preserve a complete copy of the conversation in `prompts/` and name the tool.

## 9. Submission checklist

- [ ] `SUB-01` — Submit either a public GitHub repository link or a Git bundle link.
- [ ] `SUB-02` — Provide a comprehensive root README with a clear project explanation.
- [ ] `SUB-03` — Document local setup and run instructions for both backend and frontend.
- [ ] `SUB-04` — Include screenshots of the final application in action in the README.
- [ ] `SUB-05` — Include the mandatory `My AI Usage` section in the README.
- [ ] `SUB-06` — Provide a test report with actual test-suite results.
- [ ] `SUB-07` — Include complete, original assessment-related AI history under root `prompts/`.
- [ ] `SUB-08` — Optional: provide a live deployed application link.
- [ ] `SUB-09` — If choosing a bundle, commit all work, create it with `git bundle create <your-full-name>.bundle --all`, verify with `git bundle verify <your-full-name>.bundle`, and upload it using the assessment-provided link.

## 10. Fresh repository and originality checklist

- [ ] `FRESH-01` — Use a new repository for this kata.
- [ ] `FRESH-02` — Ensure the first commit is dated after receipt of the assessment; verify against the actual receipt date without rewriting Git history.
- [ ] `FRESH-03` — Do not reuse or adapt repositories from earlier Incubyte assessments, including the cited Sweet Shop and Car Dealership katas.
- [ ] `FRESH-04` — Do not plagiarize or copy code from other repositories/developers; AI assistance does not change this prohibition.

## 11. Final acceptance criteria

The assessment is ready for submission only when all mandatory rows in the traceability matrix are implemented and have appropriate verification evidence; the backend persists data in a non-in-memory database, protects applicable endpoints, and satisfies every business rule; the React SPA implements the listed user and Admin flows responsively; meaningful tests and the expected TDD history are present; the fresh-repository/date and originality rules are met; AI attribution, README disclosures, and complete prompt histories are preserved; and all required submission deliverables are complete.

Do not treat planned file paths, planned test scenarios, the current starter-page smoke test, or a successful build as evidence that unimplemented booking-system requirements are complete. The deployment link and Git bundle procedure are conditional/optional as described above.

---

**Requirement count:** 81 uniquely identified traceability rows (`OBJ-01`, `BE-01`–`BE-04`, `EVT-01`–`EVT-08`, `API-AUTH-01`–`API-AUTH-02`, `API-EVENT-01`–`API-EVENT-05`, `API-BOOK-01`–`API-BOOK-04`, `BR-01`–`BR-11`, `FE-01`–`FE-12`, `ENG-01`–`ENG-11`, `AI-01`–`AI-10`, `SUB-01`–`SUB-09`, and `FRESH-01`–`FRESH-04`).
