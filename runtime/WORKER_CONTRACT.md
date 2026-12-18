# KINGDOM HOST — Worker/API Contract (Phase 1)

This document defines the boundary between the Next.js control plane and a future isolated runtime worker. It does not enable code execution or claim that hosting is live.

## Current deployment state
- Website and OAuth login are deployed.
- PostgreSQL stores the deployment reservation.
- Public GitHub URL and repository layout are inspected.
- Customer source code is not downloaded, built, or executed.
- No worker credentials, bot tokens, or runtime start/stop controls should be exposed yet.

## Control-plane job contract

A future worker must poll or receive jobs from a private authenticated backend endpoint. Never accept arbitrary user-supplied worker URLs, shell commands, container image names, or host paths.

A job should contain only:
- an opaque job/deployment ID
- authenticated owner/deployment reference
- approved runtime enum
- normalized public source URL
- pinned commit SHA
- server-assigned resource profile
- expiry timestamp

The worker must re-check the deployment record and expiry with the backend before starting. It must not trust a client request as proof of ownership or slot availability.

## State machine

Allowed transitions:
- pending → queued → building → starting → running
- queued/building/starting → failed
- running → stopping → stopped
- any non-terminal state → expired (server-side expiry enforcement)

Reject unknown transitions and duplicate start jobs. Store a short safe reason code for failures; never expose raw environment values or internal host paths in user-facing logs.

## Worker requirements before any public launch

1. Dedicated Linux host and private worker-to-control-plane authentication.
2. Per-project isolated container/VM; non-root; read-only base; no privileged mode, host mounts, Docker socket, or host networking.
3. Hard CPU, RAM, process, disk, build-time and log-size caps.
4. Build and runtime network policy; block cloud metadata/private infrastructure access and restrict inbound connectivity.
5. Secrets injected only at runtime; redact known secrets from logs; never persist them in build layers.
6. Pin Git commit before build; handle repository changes as a new reviewed deployment.
7. Ownership checks on every control-plane operation; rate limits and audit trail.
8. Reliable stop, cleanup, expiry, abuse reporting and monitoring.
9. Test hostile repositories, resource exhaustion, network abuse, and secret leakage before enabling customers.

## Resource profiles

Resource limits must be server-defined and displayed before reservation. Do not advertise unlimited resources, guaranteed 24/7 uptime, or live metrics until measured on real infrastructure.

## Release gate

Keep runtime hosting disabled until an isolated worker host is provisioned, its credentials are configured privately, tests pass, and logs/monitoring/cleanup are operational. A free web/database tier is not itself a bot runtime.
