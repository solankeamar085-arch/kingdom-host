# Fenced worker acknowledgement

The server-side acknowledgement primitive performs one conditional PostgreSQL UPDATE. It accepts a result only when job ID, current worker lease owner, fencing token, unexpired lease, and expected lifecycle state all match. A successful acknowledgement updates the state and clears the lease. A failed result stores a bounded error message.

This is a DB helper, not an HTTP endpoint. The caller must first enforce bounded request parsing, HMAC verification, nonce replay protection, and scope authorization. Unit tests cover pure input/lifecycle validation; actual database race, stale-worker and route integration tests remain required. No user project code is run by this helper.
