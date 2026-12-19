# Runner Control Rate Limit

- Applies to authenticated POST control requests only.
- Limit: 20 requests per account + forwarded client-IP hash in a fixed 60-second window.
- Storage: Neon/Postgres bucket row with atomic upsert increment, so it works across serverless instances rather than process memory.
- Stored identifier is SHA-256 hashed; raw IP/account composite is not persisted.
- Blocked requests return HTTP 429 and a Retry-After header.
- Bucket rows expire logically after two windows; database cleanup is still needed to physically remove old rows. Add a scheduled cleanup job before public beta.
- Trust proxy forwarding headers only when the deployment platform overwrites them. Verify Vercel's header behavior and do not accept user-controlled forwarding headers on a non-proxy deployment.
- This is a preliminary throttle, not a full WAF or distributed abuse defense. Signup/login throttling and global IP-based protection remain separate launch tasks.
