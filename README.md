# KINGDOM HOST

**Your Projects. Your Cloud. Your Kingdom.**

A free-first hosting platform concept for bots, applications, websites, APIs, scripts, and databases. The first release is planned to have exactly one free deployment slot per account, with no paid plans or billing UI.

## Current verified project scope
- [x] Next.js website and member dashboard deployed on Vercel
- [x] GitHub OAuth sign-in configured; owner has confirmed login works
- [x] Neon PostgreSQL + Prisma database
- [x] Database-enforced one deployment record per account
- [x] Authenticated public GitHub repository metadata and file-layout inspection
- [x] Deployment details page with source commit reference
- [x] Owner-protected queue and saved-log APIs/UI
- [x] Status page reports website/dashboard and database page-load health separately from runtime status
- [x] Queue actions are stored as requests; responses explicitly state no worker executes them
- [x] Secure runner architecture, safety checklist, mock test plan, and beta launch gates documented

## Not yet available
- [ ] Secure isolated worker to build or run member code
- [ ] Real start/stop/restart process controls
- [ ] Live console streaming or real workload logs
- [ ] Verified CPU, RAM, storage, network, or uptime metrics
- [ ] Secure project file manager, backups, restore, and cleanup automation
- [ ] Expiry notifications and renewal automation
- [ ] Admin operations, abuse response workflow, and independent runner security review

## Current release state
**Owner preview / records and queue only. Not a live code-hosting service or public hosting beta.** Do not advertise 24/7 uptime or code execution until a secure runtime is implemented and tested. Never run untrusted project code inside the web application process.

## Run locally
Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Free beta launch gate
See [`docs/free-beta-launch-gate.md`](docs/free-beta-launch-gate.md) for required evidence and staged launch criteria.

## Runner safety
See [`docs/secure-runner-blueprint.md`](docs/secure-runner-blueprint.md), [`docs/free-beta-safety-checklist.md`](docs/free-beta-safety-checklist.md), and [`docs/mock-runner-execution-checklist.md`](docs/mock-runner-execution-checklist.md). Mock tests do not execute user code and do not mean a real worker is connected.