# Test-Driven Development Evidence

## Scope and evidence standard

The developer confirms using test-first development for selected work, particularly the Seat Explorer and exploratory City Operations work. This is a contributor-provided process statement. The repository contains tests for these areas, but test files alone do not prove when the tests were written or that they failed before implementation.

The Git history does not establish a complete Red-Green-Refactor sequence for either feature. This document does not reconstruct missing failure output, test runs, or chronology. It does not claim that the whole application was developed using strict TDD.

## Seat Explorer

### Implemented behavior

The admin Seat Explorer uses the events and seat-layout APIs rather than a static event catalogue. It shows event availability, supports adding a validated quantity for legacy aggregate events, allows administrators to configure explicit row labels and seat numbers, displays available/booked/retired seat states, and protects booked or retired seats from unsafe layout changes. Seat removal is available only for available seats; backend rules preserve seats with booking history.

### Checked-in automated tests

[`frontend/src/AdminSeatExplorer.test.tsx`](../frontend/src/AdminSeatExplorer.test.tsx) contains these test cases:

- `loads real events and does not display the old static catalog`
- `shows a loading state while the events API request is pending`
- `shows the API error and retries the event request`
- `shows the requested empty state when the API returns no events`
- `selects by backend event ID and displays actual available seats only`
- `adds a validated quantity to the selected backend event and refreshes availability`
- `rejects invalid quantity "%s" without calling the add-seats API` (parameterized for empty, zero, fractional, and over-limit values)
- `shows permission errors without changing the displayed availability`
- `shows network failures without changing the displayed availability`
- `displays backend validation errors for an otherwise valid add request`
- `keeps API-confirmed availability visible if the follow-up refresh fails`
- `allows admins to configure explicit row labels and seat numbers`
- `shows real seat states and removes only available seats`
- `prevents a layout edit from omitting a booked seat`

The API client cases in [`frontend/src/api/events.test.ts`](../frontend/src/api/events.test.ts) are `retrieves the selected event seat layout`, `configures explicit seat definitions`, `removes or retires a seat through the event seat API`, and `posts the requested quantity to the selected event and returns live availability`. These are frontend tests with mocked API calls; they do not independently verify PostgreSQL behavior.

The project test report records 144 frontend tests passing across 18 files. That is the previously verified suite result, not a result rerun while preparing this document.

### What Git history establishes

Commit `554dee9` added `AdminSeatExplorer.tsx` and `AdminSeatExplorer.test.tsx` together. Commit `e31ae1d` modified both files together. The history therefore confirms implementation and test artifacts, but not a separately recorded failing test followed by an implementation and refactor.

## City Operations

### Explored scope and current status

The developer reports exploring and attempting this feature locally. The planned map integration required a Google Maps API key; the decision was made not to continue with that integration, and the map feature was dropped from the final deliverable.

The repository still contains a limited admin route titled City Operations. It displays event data and explicit unavailable states for geographic coordinates, booking activity, and aggregate capacity. It does not provide a Google Maps integration, event map markers, or a production-ready map-based operations feature. The route should not be described as a completed map feature.

### Checked-in automated tests

[`frontend/src/AdminDashboard.test.tsx`](../frontend/src/AdminDashboard.test.tsx) contains these test cases:

- `displays live event data and leaves unsupported aggregate metrics unavailable`
- `shows a loading state while the event request is pending`
- `shows an API error instead of presenting the event feed as empty`
- `shows an empty state when the API returns no events`
- `links to event inventory and publishing routes`

[`frontend/src/AppRouter.test.tsx`](../frontend/src/AppRouter.test.tsx) contains `opens the City Operations admin route for an administrator`. These tests use mocked event API responses and do not test Google Maps integration.

The local exploration and decision to stop the map work are developer-reported. They are not represented as automated or end-to-end verification.

### What Git history establishes

Commit `50338bf` added `AdminDashboard.tsx` and `AdminDashboard.test.tsx` together. Commit `b155970` modified both together. This does not establish a separately committed Red-Green-Refactor sequence or evidence for a completed map implementation.

## Red-Green-Refactor limitation

The checked-in tests document expected behaviors, and the developer confirms test-first work for selected features. The available Git history does not prove the order of test creation and implementation, a recorded failing run, or a distinct refactoring stage. No complete historical Red-Green-Refactor sequence is claimed for these features or for the application as a whole.
