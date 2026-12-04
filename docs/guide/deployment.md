# Deployment & Authentication

Curu-OS supports both **Docker** (with optional server-side password protection and live-mounted scenarios) and **static hosting** (including subpath deployments such as GitHub Pages).

## Docker Deployment (Recommended for Playtesting & Teams)

Every push and `v*` tag to `curu-os` publishes a multi-arch (`linux/amd64`, `linux/arm64`) image to `ghcr.io/q-marijn/curu-os`.

Your scenario pack mounts into the container as a read-only volume so edits to `story.ink`, `docs/*.md`, or `media/*` take effect immediately on browser refresh:

```yaml
services:
  curu-os:
    image: ghcr.io/q-marijn/curu-os:0.7.0
    ports:
      - "8080:80"
    # Optional: require a password before accessing scenarios
    # environment:
    #   - CURU_PASSWORD=change-me
    #   - CURU_SESSION_SECRET=replace-with-random-hex
    #   - CURU_SESSION_TTL_HOURS=24
    volumes:
      - ./scenarios:/usr/share/nginx/html/scenarios:ro
    restart: unless-stopped
```

Start the container:

```bash
docker compose up -d
```

## Environment Variables

| Variable | Default | Scope | Description |
| :--- | :--- | :--- | :--- |
| `CURU_SCENARIOS_DIR` | `public/scenarios` | Vite Dev / CLI | External `scenarios/` directory to serve and validate. |
| `CURU_PASSWORD` | *(unset)* | Dev / Server / Docker | Enables the Curu-OS login screen and protects `/scenarios/*` with `401`. |
| `CURU_SESSION_SECRET` | *(random per boot)* | Server / Docker | HMAC secret for signing session cookies across restarts/replicas. |
| `CURU_SESSION_TTL_HOURS` | `24` | Server / Docker | Session cookie lifetime in hours. |
| `CURU_COOKIE_SECURE` | `auto` | Server / Docker | Sets the `Secure` cookie flag (`auto`, `true`, or `false`). |
| `PORT` | `8080` (`80` in Docker) | Server | HTTP listening port for the Node static + auth server. |

## Static Hosting & Subpath Builds

To export a self-contained static bundle (`dist/`) from a standalone scenario repository:

```bash
npm run build
# or with a custom URL base path (e.g. GitHub Pages):
npx curu-os build --base /my-project/
```
