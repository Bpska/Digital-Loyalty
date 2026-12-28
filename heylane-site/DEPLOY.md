# Deploying HeyLane (VPS, Docker + nginx)

Two static sites from one repository, served by one nginx container on the VPS:

| Site | Domain | Folder in the container | Direct port (host) |
|---|---|---|---|
| Customer | `heylane.in` | `/usr/share/nginx/html/customer` | 2999 |
| Business | `business.heylane.in` | `/usr/share/nginx/html/business` | 2998 |
| Both, by host name | either | picks the folder from the `Host` header | 2997 |

`heylane.com` is **not** our domain (it is a parked sale page). Nothing in the repo uses it. The dashboard login is `https://app.heylane.in`, a separate app that is not built here.

## What the VPS needs

Nothing new. The contract is unchanged from the previous site: the same compose service (`heylane-site`), the same container name (`heylane_site`), the same published ports (2997, 2999, 2998), Node 22 in the build, and the same command:

```bash
docker compose up -d --build
```

The host nginx keeps pointing `heylane.in` and `business.heylane.in` at the same ports as before. There is no GitHub Action: a push does **not** deploy by itself. Deploying is `git pull` plus the command above on the VPS.

The Docker build needs no browser. The Bhubaneswar maps are pre-rendered and committed (`public/images/maps/`).

## How the build works

The `Dockerfile` has two stages:
1. **Builder** (`node:22-alpine`): `pnpm install --frozen-lockfile`, then `pnpm build:sites`. That runs `next build` once per site and writes `out/customer` and `out/business`.
2. **Runner** (`nginx:alpine`): copies the two folders and `nginx.conf`, plus the files in `deploy/`.

Build-time settings (arguments, all optional). They are written into the JavaScript, so changing one means rebuilding:

| Setting | Default | Effect |
|---|---|---|
| `NEXT_PUBLIC_INDEXING` | `on` | `on` lets search engines index the site (the live site is indexed). Any other value gives `noindex` on every page and `Disallow: /` in `robots.txt`. |
| `NEXT_PUBLIC_EARLY_ACCESS_ENDPOINT` | empty | Where the early-access, get-app and get-started forms post JSON. |
| `NEXT_PUBLIC_DEMO_ENDPOINT` | empty | Where the Book a demo form posts JSON. |

Set them in a `.env` file next to `docker-compose.yml` on the VPS (compose reads it), or in the shell before the command. **With no endpoint the forms say plainly that nothing was sent**, which matches the old site (its forms also had no endpoint and only downloaded a draft). They never show a fake success. An endpoint must accept cross-origin `POST` from the site's domain and answer 2xx.

## Domains in one place

`lib/site.ts` holds `domains` (`https://heylane.in`, `https://business.heylane.in`) and `appLoginUrl` (`https://app.heylane.in`). Canonicals, sitemaps, robots, structured data, OG images and the links between the two sites all read from there. The host names in `nginx.conf` and the redirect targets in `deploy/redirects-business.conf` are written separately, so change them together if a domain ever changes.

## Moved pages (301 redirects)

The live sites had a few URLs that do not exist in the redesign. `deploy/redirects-*.conf` redirects each one with a single 301 (relative `Location`, so it works on any host and port), in both the trailing-slash and bare form:

| Old URL | Goes to |
|---|---|
| `heylane.in/cafes-restaurants/` | `/discover/` |
| `heylane.in/hotels/` | `/discover/accommodation/` |
| `business…/industries/hotels/` | `/industries/accommodation/` |
| `business…/platform/customer-inbox/` | `/heylane-chat/` |
| `business…/drive/` | `/partners/riders/` |
| `business…/customer-app/` | `https://heylane.in/get-app/` |
| `business…/guides/choose-business-software/` | `/platform/` |

Every other live URL exists unchanged. `deploy/live-urls-*.txt` lists all of them. After a build, test them against the running container:

```bash
node scripts/qa-redirects.mjs http://localhost:2999 http://localhost:2998 http://localhost:2997
```

(Use the preview ports when testing a preview.) It needs Node on the machine running it, not in the container.

## Headers and caching

`deploy/security-headers.conf` and `deploy/site.conf.inc` set, for all four server blocks:
- security headers (CSP, `nosniff`, no framing, referrer and permissions policies);
- `/_next/static/` cached for a year (hashed files);
- photos, maps, icons and brand files cached for a week;
- pages and metadata `no-cache`, so a deploy shows at once;
- a real `404` page for unknown paths (not the homepage).

The CSP allows inline scripts, because Next writes page data inline. If a third-party script is added later (analytics, chat), add its domain to the policy in `deploy/security-headers.conf`.

## Preview before go-live

The old site keeps running while you check the new one on other ports. Do this in a **separate folder** on the VPS.

```bash
cd /opt
git clone -b redesign-v2 https://github.com/Hey-Lane/heylane-site.git heylane-site-preview
cd heylane-site-preview
cp .env.preview.example .env
docker compose up -d --build
```

`.env.preview.example` sets a different container name (`heylane_site_preview`) and ports 3997, 3999 and 3998, and builds with indexing off. The live container is untouched.

Check, from the VPS or an SSH tunnel:
- `http://<server>:3999/` is the customer site, `http://<server>:3998/` the business site. Port 3997 picks the site from the host name; test it with `curl -H "Host: business.heylane.in" http://localhost:3997/`.
- `node scripts/qa-redirects.mjs http://localhost:3999 http://localhost:3998 http://localhost:3997`
- Open both sites on a phone: the real-phone test below.

Remove the preview when done: `docker compose down` in the preview folder.

## Go live

1. Check the preview (above), including the redirect test.
2. Merge `redesign-v2` into `main` on GitHub (a pull request, or by hand).
3. On the VPS, in the live folder (where `docker-compose.yml` already runs `heylane_site`):
   ```bash
   git pull
   docker compose up -d --build
   ```
4. Check `https://heylane.in/`, `https://business.heylane.in/`, `/robots.txt` (`Allow: /`), `/sitemap.xml`, and one moved URL, for example `https://heylane.in/hotels/` (one 301, then the page).
5. Search Console: re-submit both sitemaps. Keep an eye on coverage for a few days, because a few old URLs now redirect.

## Roll back

The previous site is tagged `pre-redesign-backup`. On the VPS, in the live folder:

```bash
git fetch --tags
git checkout pre-redesign-backup
docker compose up -d --build
```

That rebuilds the old site on the same ports. If you merged `redesign-v2` into `main` and want `main` itself back, ask whoever owns the repo to reset it to the tag (a force-push decision, not done automatically). To go forward again: `git checkout main && git pull && docker compose up -d --build`.

## Owner details still needed (TODO(owner))
- Form endpoints (above).
- App-store links (reserved variables exist; no page reads them yet).
- Organization contact details and social profiles for the structured data (`lib/jsonld.ts`).
- Open items in `reference/qa/phase-4b/SUMMARY.md`.

## Ten-minute real-phone test

Do this on a real **mid-range Android** phone and a real **iPhone**, on mobile data if you can, using the preview URLs first and the live URLs after go-live. Use the phone's normal browser (Chrome on Android, Safari on iPhone). Note anything that stutters, jumps, overlaps, or is hard to read or tap. A screenshot or short recording of each problem is better than a description.

**Customer site, `heylane.in` (about 5 minutes)**
1. Open the homepage cold. Does the headline appear fast (under about 2 seconds) and stay still, with no jump?
2. **Hero:** is the logo shown (flat or 3D)? Scroll slowly. Does the pin fly from the logo to the map and land? If your phone cannot do 3D, the page should still look complete.
3. **Pinned phone story ("How it works"):** scroll through it. The phone should change screens as you scroll. Smooth, or jerky? Does the text under it match the screen?
4. Tap each step in the story. They should respond straight away.
5. Keep scrolling to the end: Places, Lane Vibes, Passes, Rides. Anything cut off at the edge? Any sideways scrolling? (There should be none.)
6. Tap the menu button. The menu opens, the page behind stops scrolling, and a link tap closes it.
7. Type an email in "Get early access" and press the button. With no form endpoint set up you should see the plain "nothing was sent" message.
8. Open `/discover/restaurants/` and `/safety/`. Pictures and demos load, nothing overlaps.
9. Open an old address such as `/hotels/`. It should land on the Accommodation page.

**Business site, `business.heylane.in` (about 5 minutes)**
1. Open the homepage cold. Same checks: fast text, no jump.
2. The header and the menu both show **Log in**. Tap it: it should open `app.heylane.in`. The footer has it too.
3. **Industry tabs:** tap each of the seven. The photo and card should change straight away.
4. Scroll through the product tour sections. Smooth? Do the demos play and loop without freezing the page?
5. **Pricing** (`/pricing/`): read every plan card. The figures should match your price sheet exactly.
6. Open `/heylane-chat/` and `/loyalty/`. Scroll to the end of each.
7. Open **Book a demo**. Submit it with an empty field: you should see an error and the cursor should land on the problem field.
8. Visit a page that does not exist, for example `/nothing-here/`. You should see the HeyLane "This page is not here" page.

**On both phones, overall**
- Scrolling stays smooth the whole way (no freezes, no page that jumps back).
- Rotate the phone sideways and back once on each homepage. Nothing breaks.
- iPhone only: pull down at the top and bounce at the bottom. The header and pinned sections must not flicker or jump.
- Switch the phone to dark mode, then reload. The site has one look and should not turn unreadable.
- Turn on "Reduce motion" in the phone's accessibility settings and reload. Every section should show its finished state.
