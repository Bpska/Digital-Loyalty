# Parity blockers

## BLOCKER-001: destructive production startup

- Status: OPEN - HUMAN DECISION REQUIRED
- Evidence: `backend/Dockerfile` runs `prisma db push --accept-data-loss` before Express.
- Risk: every restart can alter or drop database structures.
- Required decision: use reviewed deployment migrations.
- Gate: NestJS cannot connect to shared staging/production data; use disposable local databases only.

Express files remain unchanged.
