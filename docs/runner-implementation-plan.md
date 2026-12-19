# KINGDOM HOST — Runner Implementation Plan

## Goal
Move from deployment-record-only UI toward a real hosted workload platform without falsely claiming live hosting, bypassing isolation, or creating surprise costs. Current public web app is the control plane; it must never execute member code itself.

## Stage 0 — Current baseline
- GitHub public-repository inspection and pinned commit SHA.
- One deployment record per account enforced by the database.
- Queue job model and read-only queue history UI.
- Console shows saved application logs and clearly labels runner integration as pending.
- No source archive fetch, build, process start, or user-code execution.

## Stage 1 — Operational control plane (no user code)
- Define worker protocol, heartbeat authentication, readiness states, lease, and capability reporting.
- Add admin-only worker registration/revocation and operational audit trail.
- Add server-side freshness checks and show runner status separately from deployment status.
- Add a harmless fixed health workload only after a dedicated worker exists.
- Keep job dispatch disabled until a worker is authenticated and marked healthy.

## Stage 2 — Dedicated sandbox proof of concept
- Deploy a separate worker on a platform that supports isolated containers and resource quotas.
- Use a disposable sandbox per test workload; no privileged mode, host filesystem mounts, Docker socket, or control-plane secrets.
- Enforce CPU, RAM, disk, process, execution-time, and log-size caps.
- Restrict egress and block private network / cloud metadata destinations.
- Run only a fixed, harmless test image; verify stop, cleanup, limits, and failure reporting.
- Record real worker acknowledgements and process states.

## Stage 3 — Restricted member project pilot
- Accept one documented runtime at a time.
- Download source in a restricted fetch stage and verify the pinned commit.
- Treat all repository files, package scripts, and dependency install hooks as untrusted.
- Build and run in separate disposable sandboxes; never run builds in Next.js or a privileged worker host.
- Add abuse controls, rate limits, automatic expiry, deletion cleanup, and operator kill switch.
- Test with a small invited pilot before public signup is allowed to launch workloads.

## Stage 4 — Public launch gates
Launch only when:
- Isolation and resource caps have been independently tested.
- Worker authentication, job ownership, idempotency, retries, and stale leases are verified.
- Real process health and logs are displayed accurately.
- Capacity, storage, egress, uptime, and free-tier limits are measured.
- Abuse reporting, incident response, privacy, and deletion policies are ready.
- No marketing says unlimited or 24/7 unless actual service guarantees support it.

## Budget reality
₹0 is a useful constraint for developing the web app and testing architecture, but a reliable public code runner may require paid compute or a constrained provider. Do not enable arbitrary public code execution on a free web host just to keep costs at zero. If free worker capacity is unavailable, continue building the control plane and a local/fixed-workload proof of concept rather than expose an unsafe runner.

## Next concrete engineering task
Implement a dedicated worker health protocol and operator-only worker status view, without job dispatch or member-code execution, then test deployment/build and authentication before proceeding.
