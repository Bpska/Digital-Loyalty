# Behaviour deviations register

Nothing is approved; preserve legacy behaviour until status changes.

| Area | Current behaviour | Risk | Proposed change | Impact | Status |
| --- | --- | --- | --- | --- | --- |
| GPS | Radius validation disabled/inconsistent | Remote check-ins | Enforce radius | Breaking | PROPOSED |
| QR | Static reusable token | Photo replay | Rotating HMAC | Breaking | PROPOSED |
| Loyalty | Three overlapping mechanisms | Double awards | One ledger | Breaking | PROPOSED |
| Tokens | localStorage access token | XSS theft | Cookie-only web auth | Breaking | PROPOSED |
| Origins | Prefix/substring checks | Origin bypass | Exact allowlist | None | PROPOSED |
| Cookies | Backend Strict versus proxy Lax | Mismatch | One policy | Breaking | PROPOSED |
| Limits | Skipped in dev/test | Untested | Injectable limiter | None | PROPOSED |
| Deployment | Startup `db push --accept-data-loss` | Destructive DDL | Deploy migrations | None | PROPOSED |
| Deletion | Immediate disable/delete flags | No grace recovery | Grace workflow | Breaking | PROPOSED |
