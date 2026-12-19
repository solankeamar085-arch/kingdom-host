# KINGDOM HOST — Free Beta Launch Gate

This is a launch decision checklist, not proof that the platform is ready. Complete each item with evidence before inviting public users.

## Current honest product scope
- [x] Website and member dashboard exist.
- [x] GitHub login configured and tested by owner.
- [x] Deployment records are database-backed and limited to one slot per account.
- [x] Public repository metadata inspection is clearly described.
- [x] Queue requests and owner-scoped queue/log views exist.
- [x] Status page distinguishes database health from unavailable runtime.
- [ ] Secure execution worker is implemented and independently tested.
- [ ] Build/run/stop/restart operate on real isolated workloads.
- [ ] Real resource metrics and process logs have verified sources.
- [ ] Backup, restore, deletion, and cleanup are tested end-to-end.
- [ ] Abuse reporting, admin response, and incident procedure are ready.
- [ ] Terms, Privacy, and acceptable-use policy reviewed for actual service.
- [ ] Cross-account authorization and rate-limit tests completed with evidence.
- [ ] Security review approves runner isolation and network policy.

## Release states
1. **Owner preview:** records, dashboard, and docs only; no arbitrary code execution.
2. **Private mock test:** simulated worker states only; test evidence required.
3. **Internal runtime test:** only trusted sample workloads in isolated infrastructure.
4. **Invite-only beta:** limited accounts and resource caps after security review.
5. **Public free beta:** only after all critical gates pass and operational support is staffed.

## Decision
Current decision: **OWNER PREVIEW / NO-GO FOR PUBLIC HOSTING BETA**.

Do not advertise 24/7 uptime, live CPU/RAM metrics, or code execution until those capabilities are implemented, measured, and verified. Keep the first release free-only and enforce one deployment slot in the database. Never run untrusted project code directly inside the web application process.

## Evidence to attach
- Commit and deployment URL
- Test report with actual outcomes and logs
- Security review sign-off
- Resource and network isolation measurements
- Recovery/cleanup test evidence
- Known limitations and support contact