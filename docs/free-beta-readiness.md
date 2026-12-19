# KINGDOM HOST — Free Beta Readiness Checklist

This checklist is for a safe, honest public beta. It does not enable member code execution.

## Current product capabilities
- GitHub OAuth and email/password sign-in
- Member dashboard and database-backed account/deployment records
- One deployment slot per account enforced by the database
- Public GitHub repository metadata inspection
- Owner-checked job queue request/history APIs

## Not available yet
- Downloading or building member source
- Running Discord/Telegram bots or web apps
- Live CPU/RAM/storage/network metrics
- Persistent 24/7 runtime
- Worker-confirmed Start, Stop, or Restart

## Before inviting beta users
- [ ] Verify production login and logout on mobile and desktop
- [ ] Verify unauthenticated dashboard/API access is rejected
- [ ] Verify member A cannot read, change, or enqueue work for member B
- [ ] Verify one deployment slot remains enforced under concurrent requests
- [ ] Verify repository URL validation rejects private, malformed, and non-GitHub URLs
- [ ] Verify job action allowlist and idempotency behavior
- [ ] Verify errors do not leak OAuth tokens, passwords, database URLs, or environment secrets
- [ ] Add a clear support/contact and abuse-report path
- [ ] Publish Terms, Privacy, and Acceptable Use Policy
- [ ] Label runtime/runner features as unavailable in the UI
- [ ] Do not promise free always-on hosting or uptime until a real isolated worker is tested

## Beta release rule
Only announce features that have been tested in production. Keep the runner disconnected and member-code execution disabled until sandbox isolation, resource quotas, network controls, logs, cleanup, and an operator kill switch are proven.
