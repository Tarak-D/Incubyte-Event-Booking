# Test Report

## Automated results

| Area | Latest recorded result | Command/check |
|---|---:|---|
| Backend automated tests | **26 passed**, 1 third-party deprecation warning | `python -m pytest` from `backend` |
| Frontend automated tests | 76 passed across 13 files, after the test adjustment | `npm run test` from `frontend` |
| Focused profile validation test | Passed after adjustment (575 ms test time) | `npm run test -- --reporter=verbose --testNamePattern="validates profile fields" src/CustomerProfile.test.tsx` |
| Frontend lint | Passed | `npm run lint` |
| Frontend production build | Passed | `npm run build` |
| Alembic migration consistency | Passed; no new upgrade operations detected | `python -m alembic check` |
| Backend dependency consistency | Passed; no broken requirements | `python -m pip check` |
| Git whitespace check | Passed | `git diff --check` |

Frontend commands were run with the installed Node 26.13.0 runtime. The installed jsdom 31 dependency resolves to undici 8.14.1, which requires Node `>=22.19.0`; under the default Node 20 runtime Vitest workers failed to start, so that run is not counted as a test result.

An earlier isolated auth run failed in `test_registration_creates_normalized_customer_without_exposing_hash`: the registration route's database lookup (`app/api/routes/auth.py`, `Session.scalar`) raised `psycopg.errors.ConnectionTimeout` because PostgreSQL/Docker was unavailable. After PostgreSQL became healthy, the complete backend suite passed, confirming the earlier failure was environmental. No backend code was changed.

The integration test fixture uses the configured `DATABASE_URL` (database `eventra`) through the application's global `SessionLocal`; it does not provision or override an isolated test database or wrap each test in a rollback transaction. `cleanup_users` deletes test-created users by unique normalized email after each test, but teardown also requires the same database to be available. Do not run these integration tests against a shared or production database.

## Customer profile timeout investigation

A previous full-suite run recorded 75 passing tests and a 5-second timeout in `CustomerProfile.test.tsx` while validating profile changes. In this investigation, the test passed under Node 26 both before and after the adjustment (885 ms before, 575 ms after); the full suite also passed 76/76 before and after. Thus the original timeout was not reproducible on the supported runtime and no component defect was established.

The test was doing per-character `user.type` simulation for two values although it asserts form validation and local preview submission, not keyboard-by-key behavior. It now uses user-event paste operations, preserving the existing validation, preview, and non-persistence assertions while reducing unnecessary simulated keystrokes.

This sequence does **not** establish a complete, reproducible TDD Red-Green-Refactor cycle: the earlier Red is a recorded full-suite timeout, but it could not be reproduced in the supported runtime before the test-only optimization. Do not claim stronger TDD evidence than this.

## Manual and end-to-end verification

No complete live-browser customer journey (register → login → browse → book → view booking → cancel) is claimed as verified here. Automated tests are not evidence that the full running frontend, API, and database flow was manually exercised. Capture real screenshots and record any manual checks completed before submission; do not present unverified flows as passed.
