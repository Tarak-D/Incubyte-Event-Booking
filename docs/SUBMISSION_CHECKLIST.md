# Submission Checklist

## Engineering verification

- [x] Record the latest backend unit tests: 25 passed.
- [x] Record the latest backend integration tests: 35 passed across `test_auth.py`, `test_database.py`, and `test_events_bookings.py`.
- [x] Record the latest frontend tests: 144 passed across 18 files; lint and production build passed.
- [x] Record the isolated PostgreSQL migration and clarify that the development database was not used.
- [x] Distinguish automated results from the manually verified booking and admin flows.
- [x] State that complete TDD Red-Green-Refactor evidence is not claimed.
- [ ] If the assessment requires TDD evidence, provide genuine contemporaneous Red-Green-Refactor records. Do not reconstruct or fabricate them.
- [ ] Review the final submission revision and its Git history before submitting.

## Documentation and artifacts

- [x] README documents project setup, isolated integration-test setup, current feature scope, limitations, and AI usage.
- [x] Test report records the latest automated results, manual checks, migration scope, and verification limits.
- [x] Include the genuine application screenshots in `screenshots/` (20 screenshots are present and committed).
- [ ] Provide both genuine AI conversation exports if required by the assessment. The original GitHub Copilot session export is present at `prompts/github-copilot/01-documentation-reconciliation.json`; the original ChatGPT export is still pending. Keep this item open until both exports are available; do not fabricate or reconstruct them.

## AI usage disclosure

Development involved both direct developer implementation and GitHub Copilot assistance; ChatGPT also assisted with planning, implementation, troubleshooting, and testing. Some AI-assisted or mixed commits contain explicit Copilot co-author trailers, while others do not. Existing Git history has been preserved and will not be rewritten to add retrospective trailers; not every AI-assisted commit has a co-author trailer. AI output does not replace developer review or verification. The original ChatGPT conversation export is still pending, and complete historical Red-Green-Refactor evidence is not established.
