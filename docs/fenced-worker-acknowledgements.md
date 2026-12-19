# Fenced worker acknowledgements

The server-only helper `runtime/fenced-worker-ack.ts` updates a RunnerJob status only when all of these still match in the same SQL UPDATE:

- job ID
- expected current status
- authenticated worker ID recorded on the lease
- current fencing token
- lease expiry is later than PostgreSQL NOW()

The transition must also be allowed by the existing state policy. A stale, expired, or replaced worker lease gets a generic `stale_lease` result; it cannot overwrite the newer worker's status.

## Security and operational limits

- This helper is not an HTTP route and does not authenticate workers. Authenticate/authorize the service before calling it.
- The claim and acknowledgement helpers are database primitives only; no worker daemon, heartbeat scheduler, process supervisor, or user-code sandbox is included.
- A production worker must also fence every side effect (logs, artifacts, deployment status, process operations), not only RunnerJob status.
- Add integration tests against PostgreSQL with two worker identities and forced lease expiry before enabling the API.

## Tests

Pure fencing-token validation tests cover exact match, old generations, zero/negative values, non-numbers, and unsafe integers. Database concurrency and stale acknowledgement integration tests remain a release gate.
