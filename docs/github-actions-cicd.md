# GitHub Actions CI/CD

The workflow is in [.github/workflows/pipeline.yml](../.github/workflows/pipeline.yml).
It checks every pull request and every push to `dev` or `main`. A successful
`main` run publishes two commit-tagged images to GitHub Container Registry:
`ghcr.io/<owner>/<repo>/api:<commit-sha>` and
`ghcr.io/<owner>/<repo>/hotel-panel:<commit-sha>` and then deploys them to
a Linux VPS. A manual run on `main` with **deploy = true** redeploys.

## What is checked

| Job | Checks |
| --- | --- |
| API | npm clean install, Prisma client generation, TypeScript, Jest, Nest build |
| Hotel and business panel | npm clean install, Vite build |
| Super admin panel | npm clean install, Vite build |
| Flutter customer app | Flutter package restore, analyzer, tests |

The repository's API lint command currently has a large existing error backlog.
It is not a required check yet. Run `npm run lint --workspace=@logisaar/api`
locally while reducing that backlog.

## One-time GitHub setup

1. Push this workflow and its Docker and deployment files to `dev`; open a
   pull request into `main`. The **Actions** tab should show **CI and delivery**.
2. In **Settings → Actions → General**, allow GitHub Actions and give workflows
   read/write permissions if package publishing is otherwise denied. The
   workflow itself grants `packages: write` only to its publishing job.
3. In **Settings → Environments**, create an environment named `production`.
   Restrict deployments to `main` and add required reviewers if your GitHub
   plan supports them.
4. Add these **environment secrets** to `production`:

   | Secret | Value |
   | --- | --- |
   | `SSH_HOST` | VPS hostname or IP |
   | `SSH_USER` | Dedicated SSH user with permission to run Docker |
   | `SSH_PRIVATE_KEY` | Entire private key matching a public key authorized on the VPS |
   | `SSH_KNOWN_HOSTS` | Verified SSH host key line(s) for the VPS |

   Generate a dedicated key with `ssh-keygen -t ed25519 -f heylane_deploy`.
   Put its public key in the VPS user's `~/.ssh/authorized_keys`. Collect the
   host key with `ssh-keyscan -H your-vps-host`, verify its fingerprint against
   the VPS provider or a trusted console, then store the line in
   `SSH_KNOWN_HOSTS`. Keep the private key out of Git.

## One-time VPS setup

Install Docker Engine and the Docker Compose plugin. Create a dedicated user
that can run `docker compose`. That user needs write access to
`/opt/heylane`. Then create these two files on the VPS:

```sh
mkdir -p /opt/heylane
chmod 700 /opt/heylane
printf 'POSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 32)" > /opt/heylane/.env
chmod 600 /opt/heylane/.env
cp apps/api/.env.example /opt/heylane/api.env
chmod 600 /opt/heylane/api.env
```

The `cp` command assumes you temporarily cloned the repository on the VPS;
you may instead create `api.env` manually from
[apps/api/.env.example](../apps/api/.env.example). Set at least:

- `JWT_ACCESS_SECRET`: 32 or more random characters;
- `CORS_ORIGINS`: comma-separated HTTPS origins for your panel and customer app;
- `HOTEL_QUOTE_HMAC_SECRET`: a separate random secret;
- real Razorpay, email, Firebase, and S3 settings if those features are used.

The Compose file supplies `NODE_ENV`, `PORT`, PostgreSQL URLs, and Redis
URLs to the API. Leave the sample values for those entries in `api.env`;
the Compose values take precedence. The PostgreSQL password in `.env` is
hexadecimal so it is safe inside a connection URL.

The new Compose file creates its own PostgreSQL and Redis volumes. If this VPS
already holds production data, migrate or point the deployment to the existing
data before the first run. Back up the database before changing deployments.
Do not run the old root `docker-compose.yml`: its backend build path is stale.

The containers listen only on `127.0.0.1:6003` (API, `API_PORT`) and
`127.0.0.1:6004` (panel, `PANEL_PORT`; both overridable in `/opt/heylane/.env`). Configure your host Nginx or another HTTPS
reverse proxy to forward the API domain to `http://127.0.0.1:6003` and
the panel domain to `http://127.0.0.1:6004`. The panel's Nginx container
proxies `/api/` to the API container, so its build uses
`VITE_API_URL=/api/v1`. Point DNS and TLS certificates at the VPS.

## Daily use

1. Develop on `dev` or a feature branch and open a pull request. All checks
   must pass before merging to `main`.
2. Merge to `main`. The workflow repeats checks and publishes images tagged
   with the exact commit SHA. See the **Packages** page for the images.
3. The deploy job then runs automatically (approve the `production`
   environment if a reviewer is configured). To redeploy without a new
   commit, open **Actions → CI and delivery → Run workflow**, choose `main`
   and set **deploy** to `true`. The deploy job
   copies [compose.production.yml](../deploy/compose.production.yml), pulls the
   images, applies Prisma migrations, starts the API and panel, then checks
   `/api/v1/health/ready` and the panel home page.
4. Inspect the Actions log and application endpoints. On the VPS, use
   `cd /opt/heylane && docker compose --env-file .env --env-file .release.env -f compose.production.yml ps`
   to see container state.

The GitHub token is short lived; each deployment logs the VPS into GHCR again.
For private packages, ensure the package grants this repository's Actions
workflow access. The first push may require linking the package to the
repository in GitHub package settings.

The marketing site (`heylane-site`) is a separate repository and is not part of this pipeline.
The workflow currently deploys the Nest API and the hotel/business panel.
The super admin panel and Flutter app are checked in CI;
their hosting or store release needs its own destination and credentials.

## Rollback

The VPS stores the deployed image SHA in `/opt/heylane/.release.env`.
To roll back application images, set `IMAGE_TAG` there to a previously
published SHA, then run `docker compose --env-file .env --env-file
.release.env -f compose.production.yml pull api frontend` followed by
`docker compose --env-file .env --env-file .release.env -f
compose.production.yml up -d api frontend`. Database schema changes need a
separate migration/restore plan; changing image tags does not undo migrations.

## Database baseline

`apps/api/prisma/migrations/20261001000000_baseline` creates the platform core
tables (`businesses`, `branches`, `users`, `memberships`, `plans`,
`subscriptions`, auth, outbox and audit tables) that every later migration
depends on. A new, empty database gets everything from
`prisma migrate deploy`; CI checks this on every run.

A database that already has those tables (for example a developer's local
database created before the baseline existed) must record the baseline once,
without running it:

```sh
npx prisma migrate resolve --applied 20261001000000_baseline --schema apps/api/prisma/schema.prisma
```
