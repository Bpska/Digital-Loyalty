# HeyLane Master Panel

Run the existing backend and admin frontend in separate terminals:

```powershell
npm run dev:api
npm --prefix super-admin run dev
```

Open `http://localhost:5174` and sign in with an existing active `SUPER_ADMIN`
account. Ordinary customer, merchant and support accounts cannot enter the panel.
No default password or mock-token login is supported.

Access Control searches real platform accounts. Role changes require a reason,
are audited, and revoke the affected account's existing sessions. Self-demotion,
self-suspension and removal of the last active super administrator are blocked.

## Staff management

Open `http://localhost:5174/staff`, or select **Staff management** in the side
navigation or the staff icon in the top bar. This directory lists business
memberships across the platform, including protected business owners. Search by
name, email, phone, or business; filter by business, role, and assignment status.
Counts represent business assignments, so a person working at two businesses
has two rows. Active assignment status means the membership is enabled; the
account and business must also be active for login access.

**Add staff** can assign an existing active account or create a new staff login
for an active business. A new account requires a name, unique email, and a
password of at least 12 characters containing a letter and a number. Passwords
use Argon2id and are excluded from responses and audit history. No invitation
email is sent, and existing account passwords are never changed by assignment.

Roles are Business admin, Manager, Cashier, Kitchen, and Staff. The displayed
permissions come from the backend's enforced role permission map. Use **Manage
access** to change a role or enable/disable the selected business membership.
Each change requires a reason and is recorded in the member's access history.
Changes revoke the account's existing login sessions, including sessions at
other businesses, so the person signs in again with current permissions. Other
business memberships and the global account status remain unchanged.

Owner memberships cannot be demoted or disabled using staff controls. New staff
accounts have platform role `NONE`; **Access Control** manages platform roles
and global account status. Every `/api/v1/admin/staff` endpoint requires an
authenticated super administrator. No database migration is needed.

The sidebar supports collapse on desktop and a drawer on mobile. The top bar
provides page search, staff access, backend status, AI agents, Access Control,
and sign-out. The mobile drawer closes on navigation or Escape, restores focus,
and keeps hidden navigation out of the keyboard tab order.

```powershell
npm run test --workspace=@logisaar/api -- --runTestsByPath src/modules/admin/admin-staff.spec.ts src/common/auth/access-security.spec.ts src/modules/admin/admin-control.spec.ts
```

## Connect an MCP-compatible agent

1. Open **AI agents & MCP** and select **Connect an agent**.
2. Choose a name, expiry date and the specific read permissions required.
3. Save the one-time credential in the agent's environment. Only a SHA-256 hash is
   retained in the backend. Do not commit credentials or put them in command arguments.
4. Use **Test MCP connection**, then copy the stdio configuration into your agent.
   Replace the credential placeholder and check the bridge file path.
5. Confirm activity in the panel. Revoke the credential when it is no longer needed.

The bridge is `tools/heylane-mcp.cjs` and requires Node.js 22 or later. Configure
`HEYLANE_MCP_URL` and `HEYLANE_MCP_TOKEN` in the agent's environment. The default
endpoint is `http://127.0.0.1:4000/api/v1/mcp`. Remote endpoints require HTTPS.
An HTTP client may call that endpoint directly with `Authorization: Bearer <credential>`.

This implementation uses the standard [MCP transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)
and [tool messages](https://modelcontextprotocol.io/specification/2025-11-25/server/tools):
`initialize`, `notifications/initialized`, `ping`, `tools/list` and `tools/call`.
It is stateless, returns JSON over Streamable HTTP, and does not offer an SSE stream.
Available tools check health, read platform statistics, list businesses, list account
names/roles, and list audit metadata. No MCP tool modifies accounts, sends notifications,
executes code or performs payments. Every credential is checked for expiry, revocation,
and an active super administrator owner on each request.

Status labels use live backend probes and recorded MCP activity. An enabled credential
is displayed as ready for use; it does not imply an external agent is currently online.

## Verification

```powershell
npm run typecheck --workspace=@logisaar/api
npm run test --workspace=@logisaar/api
npm --prefix super-admin run build
node --test super-admin/test/api.test.mjs tools/heylane-mcp.test.cjs
```

Business software purchases now have a dedicated **Software payments** ledger,
verified checkout, receipt history, and audited offline receipt recording.
See [software payment setup](SOFTWARE_PAYMENTS.md). **Transactions** continues to
show merchant customer sales. Refund initiation remains in the payment gateway;
processed software refunds can be reconciled into the ledger.
