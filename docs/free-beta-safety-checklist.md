# KINGDOM HOST — Free Beta Safety Checklist

Use this checklist before inviting outside users. The current app saves deployment metadata and queue requests; it does not execute user code.

## Authentication & account
- [ ] Test GitHub login, logout, and session expiry on Android and desktop
- [ ] Test email/password registration, login, and password recovery
- [ ] Confirm protected pages and APIs reject signed-out requests
- [ ] Confirm one account cannot access another account's project, jobs, or logs
- [ ] Verify the one-slot-per-account database constraint under simultaneous requests

## Source and deployment reservation
- [ ] Confirm only public GitHub repository URLs are accepted
- [ ] Confirm repo metadata is checked again at reservation time
- [ ] Confirm commit SHA is pinned to the inspected version
- [ ] Confirm no GitHub token or bot secret is requested in the source form
- [ ] Confirm reservation expiry and delete/free-slot behavior are clear to members

## Queue and logs
- [ ] Confirm action allowlist is only prepare/start/stop/restart
- [ ] Confirm idempotency keys prevent duplicate queue records
- [ ] Confirm queue/log endpoints verify project ownership
- [ ] Confirm queue records never imply a job was actually executed
- [ ] Confirm logs never expose credentials, environment variables, or private source

## Public launch information
- [ ] Publish Terms of Service and Acceptable Use Policy
- [ ] Publish a privacy notice explaining stored account and repository metadata
- [ ] Provide a support and abuse-report contact
- [ ] Clearly label runner, live metrics, and real bot execution as unavailable
- [ ] Do not advertise 24/7 uptime or live hosting before the isolated worker is tested

## Secure runner gate — do not enable member code execution until all are proven
- [ ] Per-project isolation and least-privilege execution
- [ ] CPU, memory, disk, process, and time limits enforced outside user code
- [ ] Network egress restrictions and abuse controls
- [ ] Safe build pipeline and dependency limits
- [ ] Secret injection without displaying secrets in logs
- [ ] Reliable stop/kill control, cleanup, and worker health monitoring
- [ ] Queue lease, retry, timeout, and recovery tests
- [ ] Audit trail and operator emergency shutdown
- [ ] Security testing with hostile test projects in a disposable environment

**Beta rule:** Only announce features verified in production. Queue entries and database records are not running deployments.
