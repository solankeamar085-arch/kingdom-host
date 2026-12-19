# Mock Runner Execution Checklist

This checklist is for a private, non-executing mock runner only. It does not authorize running member-supplied code.

## Test environment
- [ ] Use a private test deployment and synthetic test account.
- [ ] Confirm no production secrets are copied into the mock environment.
- [ ] Confirm all runner responses are simulated and clearly labeled MOCK.
- [ ] Record commit SHA, test date, tester, and environment.

## Queue lifecycle
- [ ] `prepare` can be queued once with a valid idempotency key.
- [ ] Repeating the same idempotency key does not create a second job.
- [ ] `start`, `stop`, and `restart` are accepted only for the deployment owner.
- [ ] Unsupported actions and malformed request bodies are rejected.
- [ ] Simulated worker can report queued, leased, running, succeeded, and failed states.
- [ ] Expired leases can be marked stale without pretending a process is running.
- [ ] Retry limits and backoff are visible and testable.

## Authorization and privacy
- [ ] Unauthenticated requests are rejected.
- [ ] A different member cannot inspect deployment jobs or logs.
- [ ] Responses never expose environment variables, OAuth credentials, or database URLs.
- [ ] Errors shown to members are sanitized; internal diagnostics remain owner/admin-only.

## UI and observability
- [ ] Queue refresh shows database state, not fabricated live process status.
- [ ] Logs are labeled simulated until a real worker is connected.
- [ ] Missing worker, stale job, and database outage states are clearly explained.
- [ ] No CPU/RAM/network/uptime metric is shown as real without a source.

## Release gate
- [ ] All mock checks pass and the report is reviewed.
- [ ] No arbitrary user code execution is enabled.
- [ ] A real runner proposal receives separate security review and isolation testing.

**Current limitation:** This checklist does not build, deploy, or connect a worker. Real hosting remains unavailable until a secure isolated runtime is implemented and tested.