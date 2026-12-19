# Database-backed worker job scope authorization

`authorizeWorkerJobScope` limits requests to three internal POST route names. Claim is a separate provisioned-worker operation and does not trust a client-supplied deployment/action. Heartbeat and acknowledgement require a job row whose lease worker matches the authenticated worker and whose lease has not expired. Optional deployment/action values must match the database job.

This is a narrow scope helper, not a route handler or complete protocol. Call only after bounded body parsing, envelope/HMAC verification, and secret lookup. The request body must be parsed and passed into this helper by a trusted route; do not treat a body hash alone as job authorization. Claim must still use the atomic DB claim primitive, and acknowledgement must validate fencing token before any state mutation. Integration tests against PostgreSQL remain required.
