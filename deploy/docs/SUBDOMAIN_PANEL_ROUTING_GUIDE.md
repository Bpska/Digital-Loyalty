# HeyLane Platform — Per-Panel Subdomain Routing Guide (`cafe.heylane.in`, `hotel.heylane.in`, etc.)

This step-by-step guide explains how HeyLane routes each business category to its own dedicated subdomain, how to configure **AWS DNS, Wildcard SSL, and Nginx/CloudFront** once, and how to add **new business panel subdomains** (like `gym.heylane.in`, `hostel.heylane.in`) in the future.

---

## 1. Subdomain Mapping

| Business Category | Subdomain | Landing Route |
| :--- | :--- | :--- |
| **Café** (`CAFE`) | `cafe.heylane.in` | `/restaurant/dashboard` |
| **Restaurant** (`RESTAURANT`) | `restaurant.heylane.in` | `/restaurant/dashboard` |
| **Hotel & Stay** (`HOTEL` / `STAY`) | `hotel.heylane.in` | `/hotel/dashboard` |
| **Salon** (`SALON`) | `salon.heylane.in` | `/salon/dashboard` |
| **Pharmacy** (`PHARMACY`) | `pharmacy.heylane.in` | `/pharmacy/dashboard` |
| **Grocery & Kirana** (`KIRANA` / `GROCERY`) | `kirana.heylane.in` | `/kirana/dashboard` |
| **Any Future Panel** (e.g. `GYM`, `HOSTEL`) | `<category>.heylane.in` | `/<category>/dashboard` |

Reserved subdomains (`heylane.in`, `www.heylane.in`, `app.heylane.in`, `admin.heylane.in`, `api.heylane.in`) are excluded from category redirects.

---

## 2. How the Code Works

1. **Subdomain Registry:** [panelSubdomains.js](file:///e:/HeyLane_System/frontend/src/config/panelSubdomains.js)
   - `getPanelSubdomain(category)` resolves any category (including future ones) to its subdomain.
   - `redirectToCategorySubdomainIfNeeded(category, route)` redirects to `https://<subdomain>.heylane.in<route>` on production domains (or `<subdomain>.localhost:3000` when testing subdomains locally), while leaving plain `localhost:3000` / IP testing untouched.
2. **Auth & Root Guards:**
   - [LoginPage.jsx](file:///e:/HeyLane_System/frontend/src/modules/auth/pages/LoginPage.jsx) and [RegisterBusinessPage.jsx](file:///e:/HeyLane_System/frontend/src/modules/auth/pages/RegisterBusinessPage.jsx) redirect owners/staff to their business category's subdomain after sign-in/registration.
   - [LandingGuard.jsx](file:///e:/HeyLane_System/frontend/src/app/routes/guards/LandingGuard.jsx) routes `/` on any business subdomain to its dashboard (if logged in) or `/login` (if guest).
3. **Backend CORS & Cookies:** [bootstrap.ts](file:///e:/HeyLane_System/apps/api/src/bootstrap.ts)
   - Allows `https://*.heylane.in` in production CORS and `http://*.localhost:<port>` in development.
   - Uses `COOKIE_DOMAIN=.heylane.in` in production so cookies work across all `*.heylane.in` subdomains.

---

## 3. Step-by-Step AWS Setup (Do Once — Works for All Future Subdomains!)

### Step 1: Wildcard DNS in Route 53 (or Cloudflare)
Instead of adding a new DNS record every time you launch a new business panel, create **one wildcard record**:
- **Record Name:** `*.heylane.in`
- **Type:** `A` (Alias to CloudFront / ALB) or `CNAME` to your CloudFront / EC2 domain
- **TTL:** `300` (or `60` during migrations)

*(Keep explicit records for `api.heylane.in`, `admin.heylane.in`, `heylane.in`, and `www.heylane.in` — DNS always matches explicit records before `*.heylane.in`.)*

### Step 2: Wildcard SSL Certificate
- **If using AWS CloudFront / ALB (ACM):**
  1. Open **AWS Certificate Manager (ACM)** (`us-east-1` for CloudFront, `ap-south-1` for ALB).
  2. Request a public certificate for:
     - `heylane.in`
     - `*.heylane.in`
  3. Validate via DNS in Route 53.
  4. Attach this certificate to your CloudFront distribution / ALB and add `*.heylane.in` as an Alternate Domain Name (CNAME).
- **If using Nginx + Certbot on EC2 (Stage 1):**
  Use a wildcard DNS-01 Certbot command (or Cloudflare Origin SSL) and set `server_name *.heylane.in;` in Nginx pointing to `/opt/heylane/frontend/dist`:
  ```nginx
  server {
      listen 443 ssl http2;
      server_name *.heylane.in app.heylane.in;

      root /opt/heylane/frontend/dist;
      index index.html;

      location /api/ {
          proxy_pass http://127.0.0.1:4000;
          proxy_set_header Host $host;
          proxy_set_header X-Forwarded-Proto $scheme;
          proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
      }

      location / {
          try_files $uri /index.html;
      }
  }
  ```

### Step 3: Backend Environment (`apps/api/.env`)
Ensure `COOKIE_DOMAIN=.heylane.in` is set in production (this is also the default when `NODE_ENV=production`).

---

## 4. Testing Subdomains Locally on Your PC

Plain `http://localhost:3000` continues to work normally with no redirects.  
To test the subdomain experience locally in Chrome/Edge (which natively resolve `*.localhost` to `127.0.0.1` on Windows without editing the `hosts` file):
1. Start `npm run dev` in `e:\HeyLane_System`.
2. Open:
   - `http://cafe.localhost:3000`
   - `http://hotel.localhost:3000`
   - `http://restaurant.localhost:3000`
   - `http://salon.localhost:3000`
3. Log in with a business account — it will automatically route to that business's `*.localhost:3000` subdomain.

---

## 5. How to Add a New Business Panel Subdomain in the Future (e.g., Gym or Hostel)

Because `*.heylane.in` DNS and wildcard SSL are already configured:
1. **Register the new category** in `PANEL_SUBDOMAINS` in [panelSubdomains.js](file:///e:/HeyLane_System/frontend/src/config/panelSubdomains.js) (e.g. `GYM: { subdomain: 'gym', landingRoute: '/gym/dashboard', label: 'Gym & Fitness' }`).
2. **Add the dashboard route** in `frontend/src/routes/klyroRoutes.jsx` and `getCategoryLandingRoute()` in [sidebarConfig.js](file:///e:/HeyLane_System/frontend/src/config/sidebarConfig.js).
3. **Deploy `frontend`** — `https://gym.heylane.in` works immediately with zero extra DNS or SSL steps!
