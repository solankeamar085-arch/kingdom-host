# KINGDOM HOST — Sandbox Architecture & Threat Model

**Decision: use a separate, disposable execution host for untrusted member projects. Do not run member code inside the Next.js/Vercel/Render control panel. This document is a design, not proof of a working sandbox. Public hosting remains NO-GO.**

## Goals

- Keep the website, authentication, database, worker credentials and other members' projects outside the execution boundary.
- Treat every uploaded archive, Git repository, build script, dependency, runtime process and network response as untrusted.
- Support one free deployment slot per account only after the resource policy is enforced by the backend and runtime.
- Prefer an auditable small first release (one supported runtime and a narrow project type) over claiming support for every language and bot type.

## Proposed components

1. **Control plane (existing web app):** authentication, account ownership, deployment metadata, one-slot enforcement, validated job creation, status display and operator audit.
2. **Queue/database:** only minimal job identifiers, deployment ID, approved action, pinned source revision, attempt count and lease/fencing metadata. Never place bot tokens or raw secrets in claim responses.
3. **Worker gateway:** authenticate each worker request with HMAC, freshness, nonce/replay protection, registry enrollment and explicit scope. Fail closed on DB or secret-store errors.
4. **Isolated execution host:** separate machine/account from the control plane; launches one disposable sandbox per deployment/job. Worker service itself runs unprivileged and cannot access the host's container-management socket from member processes.
5. **Sandbox supervisor:** creates, monitors, stops and destroys execution sandboxes; enforces resource caps and reports lifecycle metadata only.
6. **Storage/logging:** separate project filesystem and bounded log stream; sanitize log control characters, limit retention and size, and prevent logs from leaking environment secrets.

## Threats and required controls

| Threat | Required control |
|---|---|
| Malicious build/start script | Disposable isolated sandbox; never execute in control plane |
| Container escape / host access | Hardened runtime, patched host, no privileged mode, no host socket, minimal mounts; independent security review |
| CPU/RAM/disk/process exhaustion | Hard cgroup/runtime quotas, disk quota, process count, build/run timeout, queue backpressure |
| Secret theft | Separate control-plane secrets; per-project secret injection only at runtime; mask logs; never expose worker HMAC secret to sandbox |
| Network abuse / scanning | Egress deny-by-default; explicitly reviewed destinations and rate limits; block metadata/private/control-plane networks |
| Cross-account file/data access | Per-deployment ownership, isolated volumes, restrictive permissions, teardown and verified cleanup |
| Forged/replayed worker calls | HMAC over exact raw body + method/path, timestamp window, one-use DB nonce, registry authorization |
| Duplicate/stale jobs | Atomic DB claim, lease expiry, fencing tokens, idempotent acknowledgements and bounded recovery |
| Malicious archives | Reject traversal, symlinks and special files; cap compressed/uncompressed size, entry count and extraction time |
| Abuse / illegal content | AUP, reporting, moderation, audit trail, operator kill switch and rapid account/deployment suspension |

## First-release scope recommendation

- Start with a single narrow runtime (for example, a small Node.js application) and an explicit template.
- Build and run in separate bounded phases; build dependencies are untrusted too.
- Pin source to a commit SHA; do not deploy a moving branch without recording the resolved revision.
- Reject unsupported projects with a clear message rather than silently running arbitrary commands.
- Keep database hosting, arbitrary APIs, Telegram/Discord bot token handling and unrestricted network access out of the first beta until their threat models are reviewed.

## Acceptance gates (must be demonstrated, not merely documented)

- Sandbox has no access to host filesystem except a narrowly scoped project volume, host sockets, cloud metadata, control-plane credentials or other deployments.
- Non-root identity, read-only base image, dropped capabilities, syscall restrictions, seccomp/AppArmor or equivalent hardening, and patched runtime are verified.
- CPU, memory, disk, PIDs, network and build/run duration are measured and hard-limited under adversarial load.
- Network egress policy is tested against private IP ranges, metadata endpoints, internal services and abuse destinations.
- Stop/kill is bounded and confirmed; crashed or expired jobs are reclaimed safely; cleanup removes processes and project data.
- Secret masking and log size/retention controls pass tests.
- Archive/source validation, worker authentication/replay, database concurrency, cross-account isolation and abuse-response drills pass.
- Independent review and written operator sign-off before any public member code execution.

## Cost and honest product status

A true sandbox host, monitoring, bandwidth, storage, backups and abuse response may exceed a zero-cost hobby allowance. Free web hosting tiers are not a reliable always-on bot execution platform. Do not advertise 24/7 uptime, unlimited resources or production-grade isolation until infrastructure and tests prove it.

**Current state:** queue claim is implemented in the control plane; the actual sandbox supervisor, source acquisition/build/run, enforced quotas, restricted networking, live process logs/metrics and adversarial isolation evidence are not yet implemented.
