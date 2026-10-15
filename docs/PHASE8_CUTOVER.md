# Phase 8 migration and cutover runbook

Phase 8 tooling never deletes legacy data or switches traffic automatically. The legacy database remains read-only. Every apply run requires a frozen, checksummed JSON snapshot and produces durable entity maps, rejects and reconciliation rows.

## 1. Prepare and dry-run

Create a protected backup and export users, businesses, memberships, branches and authoritative loyaltyBalances into the reviewed JSON contract. Passwords, tokens, OTPs, caches and generated QR assets must not be exported.

    $env:LEGACY_EXPORT_PATH='D:securelegacy-export.json'
    npm run migration:legacy --workspace=@logisaar/api

The default is always DRY_RUN. Resolve every reject and archive the output with the snapshot checksum.

## 2. Apply and reconcile

    npm run migration:legacy --workspace=@logisaar/api -- --apply
    $env:MIGRATION_RUN_ID='<run UUID>'
    npm run migration:reconcile --workspace=@logisaar/api

Apply is resumable through source maps and does not overwrite finalized financial history. Imported loyalty is one explicit opening adjustment and does not emit invoice earning events.

Cutover is blocked when any count differs, any reject exists, or the run is not COMPLETED. Financial, stock, tax, receivable and hotel datasets must be added to the snapshot adapter before a real tenant containing those records is approved; never fabricate them from aggregate legacy data.

## 3. Load and soak gates

With the target API running:

    $env:LOAD_BASE_URL='http://localhost:4000/api/v1'
    $env:LOAD_PATHS='/health'
    $env:LOAD_CONCURRENCY='25'
    $env:LOAD_DURATION_SECONDS='60'
    $env:LOAD_P95_MS='500'
    $env:LOAD_ERROR_RATE='0.01'
    npm run load:test

For protected scenarios set LOAD_ACCESS_TOKEN. Run representative read, billing, offline-sync and hotel booking scenarios in staging using non-production fixtures. Required gate: error rate <=1%, p95 <=500 ms unless an endpoint-specific SLO is approved, no overselling, no duplicate invoices and no negative loyalty wallet.

## 4. Approval

    $env:MIGRATION_RUN_ID='<run UUID>'
    npm run cutover:check
    $env:CUTOVER_APPROVED_BY='<approver UUID>'
    $env:CUTOVER_BACKUP_REFERENCE='<immutable backup URI/checksum>'
    $env:CUTOVER_ROLLBACK_DEADLINE='2026-10-10T18:00:00+05:30'
    npm run cutover:check -- --approve

Approval records the reconciliation hash, approver, immutable backup reference and rollback deadline. It still does not switch traffic.

## 5. Traffic switch and rollback

During the approved window: enable legacy write maintenance mode, take the final delta snapshot, apply and reconcile it, verify health/auth/customer/billing/hotel smoke tests, then change the gateway route gradually. Monitor 5xx, latency, payment webhooks, outbox age, stock conflicts and reconciliation counters.

Rollback before the recorded deadline if error/SLO or money/stock invariants fail: route traffic back to legacy, keep the target database intact for evidence, stop target writes, export post-cutover target events, and reconcile before retrying. Never restore the target backup over legacy and never run prisma db push with accept-data-loss.
