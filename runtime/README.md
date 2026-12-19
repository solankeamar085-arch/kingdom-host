# KINGDOM HOST Runtime Worker — Safety Gate

## Current state

The website, Auth.js login, Neon deployment record, one-slot database constraint, and public GitHub repository inspection are connected. This project does **not** run customer code yet. A Vercel deployment is not an always-on bot host.

## Required runtime before enabling "Start"

Use a separate, dedicated Linux worker host with a container runtime. Do not execute repository code inside the Next.js/Vercel application process.

### Worker lifecycle

1. Accept a deployment job only from an authenticated, server-created database record.
2. Fetch the repository using a validated HTTPS GitHub URL; pin the resolved commit SHA before building.
3. Build from a restricted build context; never run build scripts on the website/API host.
4. Run each user's project in a separate container with:
   - non-root UID and read-only base filesystem
   - CPU, memory, process-count and disk quotas
   - no privileged mode, host mounts, Docker socket, or host networking
   - outbound network policy and no inbound ports by default
   - temporary build storage and controlled cleanup
   - secrets injected only at runtime, never baked into image/layers or logs
5. Record state transitions and bounded logs in the backend; redact secret values.
6. Stop expired deployments and remove their containers/build artifacts. Renewal must be checked server-side.
7. Enforce one deployment per account and ownership checks on every action.

## Worker readiness and acceptance tests

See [Worker Readiness & Acceptance Checklist](../docs/worker-readiness-acceptance.md) for the job envelope, service authentication/replay protection, isolation requirements, mandatory adversarial tests, and release gate.

A test is not complete until its evidence is attached and reviewed. Configuration alone is not proof of isolation.

## Safe launch gate

Do not expose a working Start/Stop button or accept bot tokens until the worker, isolation controls, limits, log redaction, stop/expiry behavior, and abuse monitoring have been tested. Repository filename inspection is not a malware/security audit.

## Zero-cost constraint

A free website/database tier does not provide a reliable always-on container host. The worker needs real compute and storage; until a suitable host is provisioned and verified, keep the dashboard honest and runtime disabled.


## Archive intake policy (contract only)

`archive-entry-policy.ts` validates pre-parsed archive entry metadata before a future extraction adapter handles it. It rejects traversal/absolute paths, duplicate paths, links and special files, oversized entries/archives, excessive entry counts and suspicious expansion ratios. It does not parse or extract ZIP/TAR data. A hardened archive library must provide trustworthy entry metadata, extraction must remain inside a dedicated sandbox directory, and paths must be revalidated after canonicalization. The policy tests are not proof that a production archive parser or extractor is safe.


## Continuous lease guard (helper only)

`run-with-worker-lease.ts` runs an injected async task while a bounded heartbeat loop renews its lease. A rejected heartbeat aborts the task signal and returns a lease-loss result; callers must not acknowledge success after lease loss. The executor must honor cancellation and enforce sandbox termination independently. This helper is not yet wired into the lifecycle coordinator or a real sandbox adapter, and its integration/security behavior still requires CI and operational testing.


## Lifecycle lease-guard integration (CI pending)

The worker lifecycle coordinator now wraps its injected handler with `runWithWorkerLease`, passes an `AbortSignal`, and returns without acknowledgement on lease loss or caller cancellation. The coordinator's heartbeat dependency can be supplied through `heartbeatLoop`; the default uses the configured heartbeat client. A lifecycle test verifies that lease rejection aborts the handler and skips acknowledgement. This remains an orchestration boundary: no production sandbox executor is configured, and cancellation is cooperative unless a real sandbox supervisor independently kills the workload.
