# Subscription Portal Deployment Guide (`subscription-portal`)

> **Zero Codebase Changes Required**: `subscription-portal` (branch `main` / `feat/ui-revamp-univlabs`) supports separate cloud hosting, CDN/static hosting, and same-host Docker Nginx proxies strictly via build args, runtime `/config.json`, or Nginx upstream routing.

### Cross-Team Handoff (Who / Where / Why)
- **Do NOT generate certs on Portal**: Never generate a CA/PEM here for Backend trust. Portal uses public browser HTTPS (Let's Encrypt / CDN / ALB) or receives **only public `ca-cert.pem`** from the **Backend Developer** in the single special case below.

| Item | From / To Whom | Where Configured in Portal | Why Required |
| :--- | :--- | :--- | :--- |
| **`<CLOUD_BACKEND_URL>`** (`https://api.example.com`) | **Receive from Backend Developer** | Build-time `VITE_API_URL` **or** runtime `/config.json` (`apiBaseUrl`, `wsBaseUrl`) *(no `/api` suffix)* | Points the React SPA REST + `/ws` calls at the deployed Backend |
| **`ca-cert.pem`** *(private Backend TLS + Topology B Nginx ONLY)* | **Receive public file from Backend Developer** *(only if Backend uses `npm run gen:certs` self-signed TLS)* | **Nginx proxy**: `proxy_ssl_trusted_certificate /etc/nginx/certs/ca-cert.pem;` + `proxy_ssl_verify on;`. **Browser users (Topology A direct)**: browsers cannot trust private CAs from static files — use public TLS on Backend/CDN (Let's Encrypt/Cloudflare) or trust `ca-cert.pem` in OS cert store for internal staging | Allows Portal's Nginx upstream proxy (or staging browser OS store) to verify Backend's private HTTPS cert |
| **`AUDIT_HMAC_SECRET` / `server.key` / `ca-key.pem`** | **Never received by Portal** | N/A | Portal is a browser UI; Part 11 audit HMAC is strictly Backend <-> Mediator |
| **`<CLOUD_PORTAL_URL>`** (`https://portal.example.com`) | **Share after deploying** -> **Backend Developer** + **Tester** | Backend `PORTAL_BASE_URL` & `CORS_ALLOWED_ORIGINS` | Needed for Backend CORS allowlist and onboarding/reset links |

---

## 1. Runtime URL Resolution & Critical `/ws` Rule

`subscription-portal` resolves its API and WebSocket endpoints dynamically (`src/services/api.ts` + `src/services/realtime.ts`) in strict priority order:

1. Browser override (`localStorage.getItem('ccp_custom_api_url')` / `ccp_custom_ws_url`)
2. Global inline override (`window.__RUNTIME_CONFIG__.apiBaseUrl` / `wsBaseUrl`)
3. Runtime file `/config.json` (`apiBaseUrl`, `wsBaseUrl`)
4. Build-time Vite env (`VITE_API_URL`, `VITE_WS_URL`)
5. Same origin (`window.location.origin`)

> [!IMPORTANT]
> **Omit `/api` Suffix on Direct Cloud URLs**:
> When pointing Portal directly at a separate `csm-backend` domain (`VITE_API_URL` or `/config.json`), set **`https://api.example.com`** (NO trailing `/api`). `csm-backend` mounts Portal routes on both `/portal/*` and `/api/portal/*`, while `realtime.ts` appends `/ws` directly (`wss://api.example.com/ws`). Putting `/api` in `apiBaseUrl` turns WebSocket connections into `/api/ws` unless `VITE_WS_URL` / `wsBaseUrl` explicitly overrides it.

---

## 2. Environment Variables & Config Files

| Setting | Standalone Cloud (Separate Backend Domain) | Same-Origin Reverse Proxy / Docker | Notes |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` *(build arg / `.env.production`)* | `https://api.example.com` | `/api` *(if proxy strips/routes `/api` and `/ws`)* or `""` | Embedded at `npm run build` time |
| `VITE_WS_URL` *(optional build env)* | `wss://api.example.com/ws` | `wss://portal.example.com/ws` | Defaults automatically from `VITE_API_URL` (`https://` -> `wss://`) |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID | Google OAuth Client ID | Required only if Google Sign-In button is active |
| `/config.json` *(runtime JSON in web root)* | `{"apiBaseUrl":"https://api.example.com","wsBaseUrl":"wss://api.example.com"}` | *(not needed)* | Allows changing cloud backend URL without rebuilding static bundle |

---

## 3. Two Supported Cloud Topologies

### Topology A — Standalone Static / CDN / Separate Docker Host (Recommended for Split Cloud Deployments)

Use this when DevOps deploys Portal separately from `csm-backend`.

#### Build with Docker
```bash
docker build \
  --build-arg VITE_API_URL=https://api.example.com \
  -t ccp-subscription-portal:prod .

docker run -d --name subscription-portal -p 80:80 ccp-subscription-portal:prod
```

#### Build Static Bundle (Nginx / S3 + CloudFront / Vercel / Cloudflare)
```bash
npm ci
VITE_API_URL=https://api.example.com npm run build
# Upload dist/ to CDN or static web root
```

#### Zero-Rebuild Runtime Config (`/config.json`)
To repoint an already-built `dist/` or container image without rebuilding, place `/usr/share/nginx/html/config.json` (or static root `config.json`):
```json
{
  "apiBaseUrl": "https://api.example.com",
  "wsBaseUrl": "wss://api.example.com"
}
```
*Ensure `csm-backend` has `CORS_ALLOWED_ORIGINS` set to include `https://portal.example.com`.*

---

### Topology B — Same-Origin Reverse Proxy / Shared Docker Network

`subscription-portal/nginx.conf` is pre-configured to proxy `/portal`, `/api`, `/auth`, `/quality`, `/v1`, `/health`, and `/ws` to `https://csm-backend:4040`.
- **Docker Compose / Kubernetes with service named `csm-backend:4040`**: Works with `--build-arg VITE_API_URL=` *(empty string, uses `window.location.origin`)* or `/api` + explicit `/ws` upgrade on `location /ws`.
- **Separate backend host behind Nginx**: Replace `csm-backend:4040` in your reverse proxy config or prefer Topology A (`VITE_API_URL` / `/config.json`).

---

## 4. Verification Checklist

1. Open `https://portal.example.com` and log in (`csm-admin@univlabs.in`).
2. Confirm browser DevTools Network shows `101 Switching Protocols` on `wss://api.example.com/ws?token=...` (live telemetry connected).
3. **Zero-Touch Tower**: Boot physical Mediator -> verify new tower appears under **Tower Fleet** as `UNASSIGNED` (`Online`).
4. **Onboarding & Password Reset**: Create Customer/User -> verify generated Intralink activation URL opens `/intralink/activate?token=...` without immediate expiry and Portal reset password link contains valid 64-hex `?token=...`.
5. **Postpaid & Suspend Interlock**: Assign `ACTIVE POSTPAID` plan -> wait 15s -> verify Hub unlocks -> run surgery -> test Suspend (`ST_LOCKED` deferred until stop) and Unsuspend recovery.
