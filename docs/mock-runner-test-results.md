# Mock Runner Test Results

Use this report only for tests in the non-executing mock environment. Do not mark tests passed without running them and recording evidence.

## Test run metadata
- Date/time (UTC): TBD
- Tester: TBD
- Environment / deployment: TBD
- Tested commit SHA: TBD
- Report status: NOT RUN

## Results
| ID | Test | Result | Evidence / notes |
|---|---|---|---|
| M01 | Unauthenticated queue request rejected | NOT RUN | |
| M02 | Non-owner cannot view job queue | NOT RUN | |
| M03 | Non-owner cannot view project logs | NOT RUN | |
| M04 | Invalid action rejected | NOT RUN | |
| M05 | Malformed body rejected | NOT RUN | |
| M06 | Idempotency key prevents duplicate job | NOT RUN | |
| M07 | Owner can queue allowed mock action | NOT RUN | |
| M08 | Queue state is presented as database state | NOT RUN | |
| M09 | Mock worker output is clearly labeled simulated | NOT RUN | |
| M10 | Secrets are absent from responses and logs | NOT RUN | |
| M11 | Retry cap and stale lease behavior documented | NOT RUN | |
| M12 | No arbitrary member code is executed | NOT RUN | |
| M13 | No unverified live CPU/RAM/uptime metrics displayed | NOT RUN | |
| M14 | Database failure state is communicated honestly | NOT RUN | |

## Defects and blockers
- Critical: TBD
- High: TBD
- Medium / low: TBD

## Release decision
**NO-GO / NOT TESTED** until test evidence is entered, all critical checks pass, and an independent security review approves the real runner design.

## Current capability boundary
The existing site stores deployment records and queue requests. This report does not imply a worker is connected, or that projects are built or running. A real sandboxed execution service requires separate implementation and security testing.