# Runner Job CAS — implementation notes

## Implemented

- Server-only helper: `runtime/runner-job-cas.ts`
- Validates job ID and known states before writing.
- Applies the runner lifecycle transition policy.
- Uses Prisma `updateMany` with both job ID and expected status in the WHERE predicate. PostgreSQL performs this conditional update atomically.
- A single changed row means success; zero changed rows are reported as conflict or not found.
- Fail-closed handling for Prisma known request errors.

## Limitations / next acceptance work

- This CAS currently protects RunnerJob.status only; it does not update Deployment.status in the same transaction.
- No state version column is present in the current Prisma schema; this implementation uses expected status as the CAS predicate.
- The follow-up existence read is diagnostic only and may race; it must not be used for authorization or correctness decisions.
- No worker authentication, lease ownership, heartbeat validation, process execution, or runtime isolation is implemented here.
- Add mocked unit tests and real PostgreSQL concurrency/integration tests before relying on this helper in worker production flows.
