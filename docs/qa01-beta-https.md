# QA-01: beta owner portal HTTPS

Status: repository fixes prepared and locally verified; **not applied to beta**. Server/hosting access and Café/Stays demo credentials were not available. The supplied deployment address is `http://16.179.61.140`, not a DNS hostname.

## Evidence and cause

On 12 December 2026, a credential-free request to `http://16.179.61.140/login?qa=QA-01` returned `200 OK`, `Server: nginx/1.24.0 (Ubuntu)`, and the HTML page rather than an HTTPS redirect. A request to `https://16.179.61.140/` failed to connect to port 443. Thus the exposed beta entry point serves sign-in over HTTP and has no reachable TLS listener. The precise remote virtual host, firewall and certificate settings could not be inspected without deployment access.

The checked-in production Compose publishes only internal HTTP services. The CI workflow deploys those services but does not provision a host TLS site or certificate. The separate `nginx/nginx.conf` example targets `app.heylane.in`, not the supplied beta IP, and uses a different frontend port from production Compose. It cannot be assumed to be installed on beta.

Other source findings:

- The browser already chooses relative `/api/v1` outside localhost, including the beta IP. That is correct but inherits HTTP when the page itself is HTTP.
- Inner frontend Nginx overwrote `X-Forwarded-Proto` with its internal HTTP `$scheme`.
- Fastify trusted forwarded headers from every source (`trustProxy: true`).
- A product-image preview used a hardcoded HTTP loopback fallback; saved absolute HTTP asset URLs were returned unchanged.
- The generic static-image regex could intercept `/uploads/*.jpg` before its proxy location when routing all traffic through the frontend container.

## Changes

- Added a renderable host Nginx site for `16.179.61.140` or a later DNS name. It serves HTTPS using the matching certificate, redirects HTTP GET/HEAD with the full `$request_uri`, refuses insecure mutations with 426, preserves ACME challenge access, overwrites forwarded protocol/host at the edge, and sends browser API/uploads through the same HTTPS origin. It adds HSTS and an insecure-asset upgrade policy.
- The ACME-only bootstrap configuration returns 503 for application pages until a certificate is installed; it never exposes sign-in during bootstrap.
- Inner Nginx preserves HTTPS only from private proxy peers and ignores malformed protocol chains; `/api/` and `/uploads/` now take precedence over static regex locations. Removed an unnecessary cookie-path/SameSite rewrite.
- API proxy trust is explicitly configured by `TRUSTED_PROXY_CIDRS`; unset means no proxy trust for direct local development. Compose supplies private ranges for its isolated internal network. Prefer the exact network CIDR on the real host. Published API/frontend ports in root Compose now bind loopback, as production Compose already did, to prevent bypassing TLS through public container ports.
- Shared URL handling routes old own-host HTTP API/uploads URLs through the current HTTPS origin and upgrades other explicit HTTP URLs on an HTTPS page before the request. Malformed asset URLs do not throw during rendering. Local HTTP development stays supported. The image comparison preview now uses this shared resolver.

### Authentication and cookies

This source does **not** issue authentication cookies. `IdentityController` returns JSON access/refresh tokens; `AuthGuard` reads a bearer token; the frontend stores access tokens in memory/sessionStorage/localStorage and refresh tokens in localStorage. Refresh posts that token in JSON; sign-out calls `/auth/logout-everywhere` and clears local storage. Registering the cookie plugin and using `withCredentials` do not create cookies.

There is therefore no current auth cookie name to update. The host HTTPS proxy defensively applies `Secure` to any upstream cookie (`proxy_cookie_flags ~ secure`), which was verified with a dummy fixture cookie. Existing cookie attributes/path/domain are preserved. Authentication storage was not redesigned as part of this deployment fix. Actual deployed cookies must still be inspected after access is available in case beta runs different code.

HTTP and HTTPS browser storage have different origins: existing HTTP sessions will not transfer automatically. Sign in again once on HTTPS; never copy real tokens through an HTTP redirect. Subsequent HTTPS reload/sign-out are the checks below.

## Required deployment steps (not executed)

Access needed: an SSH login or hosting-console session with permission to inspect/reload the active Nginx site, manage a certificate and renewal, adjust port 443 ingress, and deploy rebuilt API/frontend images. No usable login was present in the workspace. GitHub deployment credentials were also unavailable in this session.

1. Inspect the active beta Nginx virtual host, current TLS termination (if any), firewall/security-group rules, and actual frontend upstream port. Production Compose defaults to 6004; root Compose defaults to 3004. Back up the active site. Replace only the beta site's configuration, preserving unrelated sites; do not enable duplicate beta server blocks. Allow inbound TCP 443 and retain 80 for redirects/ACME. Keep backend/container ports private.
2. Deploy the API/frontend changes with `VITE_API_URL=/api/v1` and the same database/uploads volumes and runtime secrets. Set `TRUSTED_PROXY_CIDRS` to the actual private proxy network and/or loopback for the deployment. The Compose fallback trusts private address ranges, appropriate only when these services are isolated as shown; never publish the API on all interfaces.
3. Use a current Certbot **5.4 or newer** for IP webroot certificates. An IP certificate is valid here; a DNS domain is not mandatory. Let's Encrypt IP certificates use the short-lived profile, so automated renewal is mandatory. [Official IP certificate instructions](https://letsencrypt.org/2026/03/11/shorter-certs-certbot).

The following commands are a host runbook, **not commands executed against beta**. They assume the repository is checked out on the host, host Nginx is the TLS edge, Certbot is installed at `/snap/bin/certbot`, and the active beta site has been identified. Adjust the upstream port to the inspected deployment. Do not replace an existing load-balancer TLS setup with host TLS without inspecting it first.

```bash
cd /path/to/HeyLane_System
sudo install -d -m 755 /var/www/certbot

# Render ACME-only bootstrap; review before installing over the active beta site.
node deploy/render-beta-nginx.mjs --host 16.179.61.140 --http-only > /tmp/heylane-beta-acme.conf
# Install this into the identified active beta site's configuration.
# After installation:
sudo nginx -t
sudo systemctl reload nginx

/snap/bin/certbot --version
# Set ACME_EMAIL to the certificate administrator's real email before running.
sudo /snap/bin/certbot certonly --non-interactive --agree-tos \
  --email "$ACME_EMAIL" --cert-name 16.179.61.140 \
  --webroot --webroot-path /var/www/certbot \
  --preferred-profile shortlived --ip-address 16.179.61.140

# This must be the publicly trusted issuance, not an ACME staging certificate.
# Match --panel-port to the real upstream (6004 production, 3004 root Compose).
node deploy/render-beta-nginx.mjs --host 16.179.61.140 --panel-port 6004 > /tmp/heylane-beta-https.conf
# Review and install into the identified active beta site, then:
sudo nginx -t
sudo systemctl reload nginx
```

Certbot IP certificates must be loaded manually into Nginx; the template uses `/etc/letsencrypt/live/16.179.61.140/fullchain.pem` and `privkey.pem`. Never commit the private key. Configure and confirm a root-owned renewal timer/cron, for example a six-hour check with a deploy hook that tests/reloads Nginx:

```cron
17 */6 * * * root /snap/bin/certbot renew --quiet --deploy-hook 'nginx -t && systemctl reload nginx'
```

Use the host's normal timer instead if it already provides sufficiently frequent renewal. Validate renewal (`certbot renew --dry-run`) and certificate expiry monitoring. Verify the certificate's IP SAN matches the address and Chrome trusts the chain without any bypass flags.

4. After configuration, run without `-k` or certificate-ignore flags:

```bash
curl -sSI 'http://16.179.61.140/login?next=%2Fhotel%2Fcategories&qa=QA-01'
# Expect 308 and Location: https://16.179.61.140/login?next=%2Fhotel%2Fcategories&qa=QA-01
curl -fsSI 'https://16.179.61.140/login'
```

5. Use separate Chrome profiles for the Café and Stays demo accounts. Get credentials through the authorized credential source, not logs or this report. Open the HTTP URL, verify the equivalent HTTPS destination and valid certificate, and evaluate `window.isSecureContext === true`. In Network/Console, verify the first sign-in request and all authenticated/refresh/API/image requests use HTTPS with no mixed-content errors. Inspect any auth cookies for Secure. Reload, use authenticated data, sign out, then confirm the session is gone and a protected request fails. Check both roles separately. Do not save passwords/tokens in evidence.

## Checks completed

| Check | Result |
| --- | --- |
| Live beta HTTP page and HTTPS reachability | Reproduced: HTTP 200 instead of redirect; 443 connection refused |
| Live Chrome probe | Browser returned `ERR_BLOCKED_BY_CLIENT`; page did not load. Its error-page secure-context value is **not** evidence about beta |
| URL/render tests | 7 passed: same-origin migration, external upgrade, malformed URL handling, preserved local development, rendered redirect/certificate/upstream, bootstrap isolation, invalid renderer arguments |
| Fastify and identity regression tests | 24 passed: proxy protocol trust/forgery cases plus existing identity service tests |
| Nginx 1.24 local integration | 7 checks passed: syntax, path/query redirect, HTTP POST rejection, HTTPS through both layers, uploaded-image routing, Secure on fixture cookie, CSP header |
| API TypeScript check | Passed |
| Frontend production build | Passed; existing PostCSS/mixed-import/chunk-size warnings |
| Changed tracked files diff whitespace | Passed |
| Compose configuration validation | Root Compose passed `config --quiet`; production Compose passed `config --no-env-resolution --quiet` using dummy image/password variables. No containers were started; Docker engine unavailable locally |
| Beta certificate issuance / remote nginx test / firewall configuration | Not run; server or hosting access required |
| Valid beta certificate / Chrome secure context / no mixed content after rollout | Unverified pending application |
| Café + Stays demo sign-in / reload / refresh / sign-out / actual cookies | Unverified; no supplied demo credentials or deployed fix |

The Nginx integration used a disposable self-signed certificate and loopback fixture API, with certificate checking disabled only for that fixture request. It verifies routing/headers, **not** the validity of a beta certificate. No real passwords were used. No live configuration, account, or certificate was modified.

## Files changed

- `deploy/nginx/beta.conf.template`
- `deploy/render-beta-nginx.mjs`
- `deploy/render-beta-nginx.test.mjs`
- `deploy/qa01-nginx.integration.mjs`
- `deploy/qa01-browser-probe.mjs`
- `deploy/compose.production.yml`
- `docker-compose.yml`
- `frontend/nginx.conf` (existing unrelated directory SSR changes preserved)
- `frontend/src/core/api/transportUrl.js`
- `frontend/src/core/api/transportUrl.test.js`
- `frontend/src/core/api/httpClient.js`
- `frontend/src/modules/inventory/components/SwitchComparisonPreview.jsx`
- `apps/api/src/common/http/trusted-proxy.ts`
- `apps/api/src/common/http/trusted-proxy.spec.ts`
- `apps/api/src/bootstrap.ts`
- `apps/api/src/config/environment.ts`
- `apps/api/.env.example`
- This report.

## Repeat checks

```powershell
node --test --test-isolation=none deploy/render-beta-nginx.test.mjs frontend/src/core/api/transportUrl.test.js
npm run test --workspace=@logisaar/api -- --runTestsByPath src/common/http/trusted-proxy.spec.ts src/modules/identity/identity.service.spec.ts
npm run typecheck --workspace=@logisaar/api
npm --prefix frontend run build
```

The Windows Nginx integration harness expects the official Nginx 1.24.0 binary at `tmp/qa01-nginx-bin/nginx-1.24.0/nginx.exe` and disposable `cert.pem`/`key.pem` under `tmp/qa01-nginx-test`; it uses loopback ports 18080/18081/18082/18443. Run `node deploy/qa01-nginx.integration.mjs` from the repository root. The credential-free Chrome probe is `node deploy/qa01-browser-probe.mjs https://16.179.61.140/login`; it does not bypass certificate errors.

Proxy behavior follows the installed Fastify implementation and [Fastify proxy trust documentation](https://fastify.dev/docs/latest/Reference/Server/#trustproxy). Header/cookie directives follow the [Nginx proxy module reference](https://nginx.org/en/docs/http/ngx_http_proxy_module.html).
