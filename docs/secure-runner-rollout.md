# Secure Runner Rollout Plan

## Current state

KINGDOM HOST is a web control plane on Vercel with Neon Postgres. It authenticates members, inspects public GitHub repository metadata, and stores one deployment record per account. The `RunnerJob` queue model is groundwork only. No member source is downloaded, built, or executed.

## Do not execute member code on the web app

Vercel Next.js routes and the Render web service are control-plane components, not a safe place to execute arbitrary member projects. Never run a repository's install scripts, build scripts, or bot process inside a request handler or the web app container. Do not expose a Docker socket or host credentials to member workloads.

## Runner components needed

1. **Control API** — authenticated, owner-checked, allowlisted actions (`prepare`, `start`, `stop`, `restart`); request idempotency and rate limits.
2. **Queue** — persist jobs with bounded attempts, lease, heartbeat, sanitized errors, and cancellation state.
3. **Worker agent** — separate service with narrow credentials; claims jobs atomically and reports state.
4. **Build sandbox** — disposable isolated environment, pinned source commit, resource/time limits, no privileged mode, no host mounts.
5. **Runtime sandbox** — one isolated workload per deployment; CPU, memory, disk, process and network limits; health checks and graceful stop.
6. **Network policy** — block cloud metadata and private/internal addresses; control outbound traffic and protect against abuse.
7. **Logs and metrics** — redact secrets, cap output and retention, and report only real worker telemetry.
8. **Operator controls** — worker pause/kill switch, failed-job inspection, resource quotas, abuse reporting, and cleanup.

## Staged implementation

- **Stage 0 (current):** dashboard, auth, repo metadata inspection, deployment record, queue schema/history.
- **Stage 1:** authenticated action-request API and idempotent queue insertion only; clearly label actions as queued and not executed.
- **Stage 2:** worker claim/lease/heartbeat protocol tested with harmless mock jobs; no user code execution.
- **Stage 3:** sandbox proof-of-concept with a trusted sample app, network restrictions, and resource caps.
- **Stage 4:** controlled private beta for a single runtime, source pinning, audit and recovery tests.
- **Stage 5:** enable member code only after isolation, abuse controls, quotas, monitoring, and persistent runtime are validated.

## Free-tier reality

A zero-cost web tier can support the control panel and small metadata operations, but it does not guarantee persistent always-on bot execution, sufficient build resources, or safe multi-tenant sandboxing. Render Free services may sleep when idle. Do not advertise 24/7 uptime or enable Start/Stop until a worker and runtime have passed real tests and the hosting provider permits this workload.

## Release acceptance checklist

- [ ] Member can only access their own deployment and jobs.
- [ ] Repeated requests with the same idempotency key do not create duplicate jobs.
- [ ] Worker lease expiry and retry limits are tested.
- [ ] Worker credentials cannot be read by member code.
- [ ] Build/runtime sandbox cannot access host files, Docker socket, or cloud metadata.
- [ ] Resource and network quotas are enforced.
- [ ] Logs redact tokens and environment secrets.
- [ ] Stop/restart UI reflects worker-confirmed state only.
- [ ] Cleanup and kill switch tested.
- [ ] Real persistent hosting and costs/limits disclosed before public beta.
