# KINGDOM HOST — Metadata Runner Protocol Test Report

**Scope:** Pure validation of runner request metadata and mock lifecycle transitions only.
**Test files:** `runtime/runner-protocol.test.ts`, `runtime/mock-adapter.test.ts`
**Test command:** `npm run test:runner`
**Verified CI result:** PASS — GitHub Actions Quality Checks run #42, commit `fd27f17cbc47d300ac9af5286b483b4f451f8a68`
**Workflow:** https://github.com/solankeamar085-arch/kingdom-host/actions/runs/50453430425

## Coverage authored and run in CI

### Metadata protocol validation
- Valid metadata request is accepted.
- Unknown fields (including arbitrary command field) are rejected.
- Source-code and environment-secret fields are rejected.
- Unsupported protocol version and action are rejected.
- Malformed deployment ID, idempotency key, and timestamp are rejected.
- Null and array inputs are rejected.

### Mock lifecycle adapter
- Prepare transitions pending to queued.
- Start transitions queued to starting.
- Stop transitions running to stopping.
- Invalid start from pending is rejected without changing state.
- Repeated stop from stopped is rejected.
- Mock log identifies itself as mock and includes deployment ID.

## Safety interpretation

These are unit tests of a metadata validator and a mock adapter, **not** a real worker security boundary. They do not test authenticated HTTP route behavior, authorization against live database records, cross-user access denial, real worker dispatch, container isolation, network restrictions, resource quotas, source downloads, builds, or process execution. A real worker must independently implement and test these controls.

## Current product state

KINGDOM HOST remains a repository-inspection and deployment-record application with a metadata-only job queue. No member source is downloaded, built, or run. This passing CI run must not be interpreted as runtime, container-isolation, or public-beta certification. Launch remains **NO-GO** until a secure runner is implemented and the end-to-end safety checks pass.
