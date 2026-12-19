# KINGDOM HOST — Worker Queue Safety Review

**Review status:** static review checklist, not an independent security audit or live database test.

## Known design protections
- Worker requests use a strict metadata-only envelope; source code, arbitrary shell commands, and secrets are excluded from protocol fields.
- Worker authentication pipeline is intended to validate HMAC, scope, timestamp, and consume a one-time nonce.
- Job lease updates use conditional database operations and fencing tokens.
- Recovery and nonce cleanup helpers use bounded batches.
- State transitions are restricted by a shared transition table.
- Browser-facing control request body and same-origin checks are in place; database-backed rate limiting is implemented for selected routes.

## Critical gaps to close
1. **No isolated execution host:** current web app/Render/Vercel does not execute user workloads. Never enable member execution here.
2. **Claim authorization:** verify every authenticated worker can claim only explicitly assigned eligible jobs; avoid trusting caller-supplied job IDs as authority.
3. **Worker-side fencing:** the real worker must check lease/fencing before every side effect and kill stale workload processes.
4. **Actual DB proof:** migrations have not been confirmed applied; run Neon disposable-branch integration and concurrent claim/ack/recovery tests.
5. **Scheduler:** lease recovery and nonce cleanup helpers are not scheduled or exposed through a protected maintenance service.
6. **Deployment status consistency:** acknowledgement currently updates job metadata; define atomic, ownership-checked deployment status reconciliation separately.
7. **Observability:** add append-only audit history, correlation IDs, safe error redaction, alerting, and admin worker revocation.
8. **Runtime isolation:** dedicated unprivileged sandbox, quotas, default-deny network, secret isolation, stop/cleanup verification and kill switch are absent.
9. **Public beta gate:** security review, abuse reporting, backup/restore drill, terms/privacy/AUP review, and invite-only test evidence remain required.

## Recommended next implementation sequence
- Add a claim authorization test matrix and resolve worker-to-job assignment policy.
- Add DB integration tests on a disposable Neon branch for concurrent claim, heartbeat, ack, and lease recovery.
- Add protected scheduler/maintenance architecture only after access controls are reviewed.
- Provision a separate worker host and test isolation before any real deployment UI is enabled.

## Honest current product claims
The dashboard can reserve and display deployment records and metadata job state. It must not claim live process execution, real CPU/RAM metrics, active bot uptime, or functional start/stop until verified worker infrastructure is connected.
