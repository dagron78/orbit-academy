# Accounts on the VPS

The game is static and updates itself from `origin/main`. Accounts need one extra piece
that a git pull cannot start: `orbit-api.mjs` running beside Caddy, with `/api/*` proxied to it.
The claude.ai artifact and `file://` copies cannot reach it and simply hide the sign-in row.

## One-time setup (on the box)

1. **Start the API**, from the `server/` folder of the checkout Caddy serves:

   ```sh
   cd <checkout>/server && docker compose up -d && curl -s localhost:8790/api/me
   ```
   The last line should print `{"error":"signed out"}`.

2. **Route `/api/*` to it.** In the orbit site's block of the Caddyfile, add:

   ```
   handle /api/* {
       reverse_proxy 127.0.0.1:8790
   }
   ```
   Then `caddy reload --config /etc/caddy/Caddyfile` (or `systemctl reload caddy`).
   If Caddy itself runs in a container, `127.0.0.1` is the container, not the box: put the API on
   Caddy's Docker network instead and proxy to `orbit-api:8790`.

3. **Check from anywhere:** `curl -s https://orbit.187-77-207-11.sslip.io/api/me` prints
   `{"error":"signed out"}`, and the mission grid shows "Sign in to keep your progress".

## Running it

- **Data:** one SQLite file, `orbit-accounts.db`, in the `orbit-accounts` Docker volume.
- **Back up:** `docker compose exec orbit-api node -e "new (require('node:sqlite').DatabaseSync)('/data/orbit-accounts.db').exec(\"VACUUM INTO '/data/backup.db'\")"`
  then copy `backup.db` out with `docker compose cp orbit-api:/data/backup.db .`
- **After a push that changes `server/`:** `docker compose restart orbit-api`.
- **Logs:** `docker compose logs -f orbit-api`.
- **No email, no password reset** (players may be children). A forgotten password means a new
  account; the save code still moves progress by hand.
