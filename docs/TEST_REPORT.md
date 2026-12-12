# Test Report

This report distinguishes automated test results, manual browser verification, and behavior that has not been implemented. Results below are the latest verified results supplied for this project session.

## Automated verification

| Area | Result | Command / scope |
|---|---:|---|
| Backend unit tests | **25 passed** | From `backend`: `.\.venv\Scripts\python.exe -m pytest tests\unit -q --confcutdir=tests\unit` |
| Backend integration tests | **35 passed** | From repository root: `.\backend\run-integration-tests.ps1 tests/integration`; 12 in `test_auth.py`, 1 in `test_database.py`, and 22 in `test_events_bookings.py` |
| Frontend tests | **144 passed across 18 files** | From `frontend`: `npm run test` |
| Frontend lint | **Passed** | From `frontend`: `npm run lint` |
| Frontend production build | **Passed** | From `frontend`: `npm run build` |
| Concurrent assigned-seat booking | **Passed** | `.\backend\run-integration-tests.ps1 tests/integration/test_events_bookings.py::test_concurrent_customers_cannot_book_the_same_individual_seat`; exactly one booking succeeded and the competing request received HTTP 409 `SEAT_UNAVAILABLE` |

All integration tests ran through the guarded runner and only against the isolated PostgreSQL test service described below.

## Database and migration verification

- The isolated PostgreSQL test database is `eventra_seat_test`, running in its dedicated test service on localhost port `55432`.
- Alembic migration `20261212_03` was applied with `.\backend\migrate-test-database.ps1` and verified at the expected revision. The seat tables, constraints, and active-assignment uniqueness index were checked.
- The development database was **not** used for migration or integration testing.
- Integration fixtures remove only records created by their individual tests. Pre-existing events and booking history in the isolated test database were preserved.

## Manual browser verification

The following application flows were manually verified in the browser:

- Legacy aggregate ticket booking.
- Individual-seat selection and booking.
- Assigned seat labels in My Bookings.
- Booking cancellation and release of assigned seats.
- Admin Booking Operations ledger and Seat Explorer synchronization.

These manual checks are separate from automated test results; they do not imply that every application route or every possible end-to-end journey was manually exercised.

## Known limitations and verification boundaries

- No payment gateway is implemented or claimed.
- Profile editing is unavailable.
- Administrators cannot cancel customer bookings.
- Test-first development is reported for selected Seat Explorer and exploratory City Operations work, not the whole application. The available Git history does not establish a complete Red-Green-Refactor sequence; see [TDD_EVIDENCE.md](TDD_EVIDENCE.md).
- The City Operations route is a limited dashboard. Google Maps integration was explored locally but not completed or included in the final deliverable; geographic coordinates and aggregate booking/capacity data are unavailable.
- Genuine application screenshots are present in `screenshots/`. The original GitHub Copilot session export is present at `prompts/github-copilot/01-documentation-reconciliation.json`; the original ChatGPT export remained pending at the last documented update. The complete set of requested conversation exports is therefore still outstanding; see [SUBMISSION_CHECKLIST.md](SUBMISSION_CHECKLIST.md).

## AI usage disclosure

Development involved direct developer implementation and ChatGPT and GitHub Copilot assistance with planning, implementation, debugging, testing, and documentation. AI-generated suggestions were reviewed and human-verified; AI assistance does not replace human responsibility. The Copilot export is included, while the original ChatGPT export remained pending at the last documented update.
