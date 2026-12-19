# Runner Job Queue Contract

This is control-plane groundwork only. It does not execute project code and does not mean bot hosting is live.

## Job record

The Prisma `RunnerJob` record tracks a requested lifecycle action:
- `action`: allowlisted action such as `prepare`, `start`, `stop`, or `restart`; never a shell command supplied by a member.
- `status`: `queued`, `claimed`, `running`, `succeeded`, `failed`, or `cancelled`.
- `idempotencyKey`: unique request key to prevent duplicate work from retries.
- `attempt` / `maxAttempts`: bounded retry count.
- `availableAt`: retry scheduling time.
- `leaseUntil` / `heartbeatAt`: worker ownership and liveness signals.
- `lastError`: sanitized diagnostic only; never store credentials or full secret-bearing output.

## Worker protocol (future implementation)

1. API authenticates the member and verifies ownership of the deployment.
2. API accepts only a fixed action enum and creates a queue record; repeated idempotency keys return the existing job.
3. A worker claims a job atomically with a short lease. Expired leases may be reclaimed, with bounded attempts.
4. Worker reports heartbeat and state changes. The control plane records timestamps and sanitized logs.
5. The worker executes only inside a separate disposable sandbox with CPU, memory, process, disk, and network controls.
6. A stop/restart is acknowledged only after the worker reports the corresponding state; API responses must not pretend it happened immediately.
7. Failed or abandoned jobs become visible as failed after bounded retries. An operator kill switch can pause dispatch.

## Safety and rollout

- No worker credentials in the member runtime; no Docker socket or host privileges.
- Block cloud metadata/private network access and restrict outbound traffic by policy.
- Pin source to a reviewed commit SHA before future build execution.
- Do not run repository install scripts or arbitrary commands on the control-plane host.
- Until the sandbox and worker are implemented and tested, deployments remain saved records and jobs must not be dispatched to a real runtime.
