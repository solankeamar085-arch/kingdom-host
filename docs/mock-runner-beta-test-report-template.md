# KINGDOM HOST — Mock Runner Test Report Template

> Fill this in only after running tests in an isolated test environment. Do not mark tests passed based on this template alone.

## Run metadata
- Test run ID:
- Date/time (UTC):
- Branch / commit:
- Environment: isolated test database / mock worker
- Tester:
- Test suite version:

## Results summary
- Total cases:
- Passed:
- Failed:
- Blocked / not run:
- Overall result: NOT RUN / PASS / FAIL

## Case results
| Case | Expected result | Actual result | PASS / FAIL / BLOCKED | Evidence / issue |
|---|---|---|---|---|
| Allowed actions | Allow only prepare/start/stop/restart, enqueue only | | | |
| Unknown action | Reject before write | | | |
| Authentication | Unauthenticated request denied | | | |
| Ownership | Cross-member access denied | | | |
| Idempotency | Same key does not create duplicate | | | |
| Key validation | Invalid key rejected | | | |
| Enqueue semantics | 202; explicitly no execution yet | | | |
| Retry safety | Bounded retry; no duplicate deployment | | | |
| Lease / heartbeat | One worker owns lease; expired lease recoverable | | | |
| State transitions | Invalid transitions rejected | | | |
| Logs privacy | Owner-only, bounded, redacted | | | |
| Cleanup | Temporary mock workspace cleaned | | | |
| Kill switch | Worker claim disabled safely | | | |
| Audit trail | Events recorded with actor/time/action | | | |

## Security blockers
- [ ] Cross-member authorization verified
- [ ] No secrets in logs or test output
- [ ] No arbitrary project code executed
- [ ] Test database and mock worker isolated
- [ ] Retry / timeout / output caps verified
- [ ] Kill switch verified
- [ ] Independent security review completed

## Decision
- Decision: NO-GO / MOCK-ONLY / READY FOR INTERNAL SANDBOX REVIEW
- Blocking issues:
- Reviewer:
- Notes:

**Important:** A passing mock protocol suite does not certify a production sandbox. Public execution remains disabled until real isolation, resource limits, network policy, secret protection, cleanup, monitoring, and abuse controls are implemented and reviewed.