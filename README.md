# KINGDOM HOST

Fresh project. Original codebase only; no legacy files or UI imported.

## Current phase
- [x] Mobile-first landing page and hosting UI concept
- [x] Clearly marked dashboard preview
- [x] One deployment slot / 7-day renewal policy concept
- [x] Google/GitHub OAuth sign-in (email/password and email verification not implemented)
- [x] PostgreSQL database and Auth.js schema
- [x] Backend-enforced one-deployment-per-account rule
- [x] Authenticated public GitHub repository metadata/file-layout inspection (no code execution)
- [ ] Actual bot deployment worker and isolated runtime (safety requirements documented in `runtime/README.md`)
- [ ] Console/log streaming and secure file management
- [ ] Expiry notifications and renewal automation
- [ ] Admin panel, abuse controls, audit logs, monitoring
- [ ] Security review and public launch checks

## Run locally
Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Important
This is a frontend starter, not a live bot hosting service. Do not collect passwords, API keys, or bot secrets until secure backend/authentication is implemented. Public bot hosting requires a real server and safe isolation for untrusted user code.
