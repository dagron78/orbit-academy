# Accounts on the VPS

The game is static and updates itself from `origin/main`. Accounts need one extra piece
that a git pull cannot start: `orbit-api.mjs` running beside Caddy, with `/api/*` proxied to it.
The claude.ai artifact and `file://` copies cannot reach it and simply hide the sign-in row.

## How the box is laid out (seen 18 Dec 2026)

- `/srv/orbit-academy` — git checkout of this repo; cron (`/etc/cron.d/orbit-deploy` →
  `/usr/local/bin/orbit-deploy`) pulls it and copies only the three `.html` pages to `/srv/orbit-site`.
- `/opt/caddy` — Caddy in Docker (`caddy:2`, `network_mode: host`), Caddyfile at `/opt/caddy/Caddyfile`,
  bind-mounted read-only as a single file: **edit it in place** (`cat new > Caddyfile`), because
  `sed -i` swaps the inode and the container keeps seeing the old file.
- The box also runs other people's services (agents, trading jobs, uptime-kuma): touch nothing else.

## One-time setup (on the box)

1. **Start the API** from the checkout:

   ```sh
   cd /srv/orbit-academy/server && docker compose up -d && curl -s localhost:8790/api/me
   ```
   The last line should print `{"error":"signed out"}`.

2. **Route `/api/*` to it.** In the orbit site's block of the Caddyfile, add:

   ```
   handle /api/* {
       reverse_proxy 127.0.0.1:8790
   }
   ```
   Then `docker exec caddy caddy validate --config /etc/caddy/Caddyfile` and
   `docker exec caddy caddy reload --config /etc/caddy/Caddyfile`. Caddy is on the host network, so
   `127.0.0.1:8790` is the API's published port.

3. **Check from anywhere:** `curl -s https://orbit.187-77-207-11.sslip.io/api/me` prints
   `{"error":"signed out"}`, and the mission grid shows "Sign in to keep your progress".

## Running it

- **Data:** one SQLite file, `orbit-accounts.db`, in the `orbit-accounts` Docker volume.
- **Back up:** `docker compose exec orbit-api node -e "new (require('node:sqlite').DatabaseSync)('/data/orbit-accounts.db').exec(\"VACUUM INTO '/data/backup.db'\")"`
  then copy `backup.db` out with `docker compose cp orbit-api:/data/backup.db .`
- **After a push that changes `server/`:** `cd /srv/orbit-academy/server && docker compose restart orbit-api`
  (cron pulls the code; nothing restarts the process).
- **Logs:** `docker compose logs -f orbit-api`.
- **No email, no password reset** (players may be children). A forgotten password means a new
  account; the save code still moves progress by hand.
