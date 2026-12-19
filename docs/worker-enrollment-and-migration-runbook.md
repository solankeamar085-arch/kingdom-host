# KINGDOM HOST — Worker Enrollment & Database Migration Runbook

**Status: operator preparation only. No worker is enabled by this document. Hosting remains NO-GO until the sandbox and runtime acceptance gates pass.**

## 1. Before touching production

- Confirm the latest GitHub Quality Checks workflow is green.
- Confirm the intended Neon project/branch and take a backup or restore point if available.
- Review the migration files and Prisma schema diff. Never paste secrets into SQL, chat, commits, logs, or screenshots.
- Keep all worker registry permissions disabled until a dedicated, isolated worker is deployed and security-tested.
- Do not create a public worker-registration endpoint or allow a member account to enroll a worker.

## 2. Apply schema migrations

From a trusted development/deployment environment with the correct `DATABASE_URL` set privately:

1. Inspect pending migrations with `npx prisma migrate status`.
2. Review the migration SQL in the repository, especially the WorkerRegistry and WorkerNonce table/index changes.
3. Apply only reviewed migrations using `npx prisma migrate deploy`.
4. Run `npx prisma migrate status` again and verify the expected migration is recorded.
5. Check that the new tables exist. Do not enable a worker merely because the migration succeeded.

Do not run schema changes against a production database from an untrusted phone shell or paste database connection strings into public places.

## 3. Worker identity and secret

- Choose a unique worker ID matching `^[A-Z0-9_]{8,80}$`, for example a non-production test ID.
- Generate a strong random secret using the project's server-side secret generator or a trusted password manager.
- Store it only in the worker's secret manager/environment as `KINGDOM_WORKER_SECRET_<WORKER_ID>` and in the server's protected environment. Never store it in the repo, browser, deployment source, or database row.
- Compare a SHA-256 fingerprint out-of-band if provisioning requires confirming both sides received the same secret; never send the secret itself.
- Have a documented rotation and immediate revocation procedure before first use.

## 4. Registry enrollment (keep disabled)

The WorkerRegistry row grants explicit permission. Provisioning must be performed by a trusted operator using a restricted database/admin channel, not an app endpoint.

Initial enrollment must set:
- `enabled = false`
- `canClaimJobs = false`

Only after the worker identity, secret delivery, route authentication, replay protection, scope policy, isolated runtime, resource/network controls, kill switch, and end-to-end tests have all passed may an operator consider enabling it. Enabling claim permission alone does not make code execution safe.

## 5. Required validation before any beta

- Authentication rejects missing, invalid, stale, altered, and replayed requests.
- Registry disable/revoke immediately blocks future claims.
- PostgreSQL concurrency test shows no duplicate job claims.
- Worker lease expiry, fencing, acknowledgement, recovery and retry are verified against a real DB.
- Runtime executes only in a dedicated sandbox with non-root identity, no host socket or platform credentials, strict CPU/RAM/disk/process/time limits, and network deny-by-default.
- Stop/kill, cleanup, logs, abuse reporting, and operator kill switch are tested.
- Run adversarial acceptance tests and Android/mobile UI smoke tests; record results.
- Keep public free beta closed until all release gates are signed off.

## 6. Current limitation

The claim API returns metadata only. The platform still does not fetch member source, build it, execute it, enforce runtime quotas, or provide genuine process logs/live metrics. A green CI run proves repository checks and test scenarios, not safe hosting or a production worker.
