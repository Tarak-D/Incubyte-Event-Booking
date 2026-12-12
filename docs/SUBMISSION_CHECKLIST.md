# Submission Checklist

## Engineering evidence

- [ ] Provide genuine TDD Red-Green-Refactor evidence if required (for example, recorded failing test, implementation, and passing test).
- [ ] Do not claim TDD from test presence alone. The reviewed Git history contains feature commits that combine implementation and tests; it does not demonstrate a separate red/green/refactor sequence.
- [ ] Review the assessment-facing Git history for clear, descriptive commits. Feature commits include `chore: Initialize frontend foundation`, `docs: Finalize assessment requirements and architecture`, `feat: complete Eventra frontend screens`, `feat: complete Eventra frontend and accessibility`, and `feat: integrate Eventra frontend with backend APIs`.
- [x] Latest integration commit `ed743b2` contains `Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>`.
- [ ] Confirm any other AI-assisted commits requiring attribution have appropriate co-author trailers; do not rewrite published history without approval.

## Documentation and artifacts

- [x] Root README includes setup, stack, features, tests, and My AI Usage disclosure.
- [x] Test report distinguishes previously reported automated results from unverified manual end-to-end flows.
- [ ] Capture genuine screenshots of the running application at useful desktop/mobile sizes. Avoid credentials, personal data, and fabricated UI/data. The repository's `screenshots/` directory currently has no files.
- [ ] Add complete, genuine AI conversation exports to `prompts/` if required by the assessment. The repository's `prompts/` directory currently has no files; do not create or reconstruct fake exports.
- [ ] Resolve the `CustomerProfile.test.tsx` 5-second timeout and rerun the frontend suite; the latest run had 75 passing tests and 1 failure.
- [ ] Re-run final checks on the exact submission revision and retain their actual output if required.

## AI usage disclosure

ChatGPT and GitHub Copilot were used as development assistants for planning, implementation support, troubleshooting, tests, and review. Review and verification were performed by the developer with AI assistance; the report does not claim that every end-to-end flow was manually tested. Preserve complete exports separately when available.
