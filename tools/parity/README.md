# Parity harness

```powershell
docker compose -f tools/parity/docker-compose.yml up -d --build
node tools/parity/run.mjs
docker compose -f tools/parity/docker-compose.yml down -v
```

Express source is unmodified. Its production startup command is overridden. Schema initialization targets disposable harness databases only.
