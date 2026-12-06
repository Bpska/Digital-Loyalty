# Marketing and CEO leads: inspection, implementation, and verification

## Inspection before implementation

The repository had no routed lead-management, new-lead, cold-call, or CEO lead-overview
pages. It also had no lead/call models, migrations, lead API controllers, or lead-specific
permissions. The inspection covered the API schema/migrations, authentication guards,
platform staff permissions, both frontend route/navigation configurations, Marketing
API clients, and Master Panel Access Control/Staff pages.

| Existing area | What existed | Assessment |
| --- | --- | --- |
| Master Panel authentication | Session validation, internal staff accounts, active-account checks | Reused; verified with real HTTP requests |
| Internal Staff | Role presets, explicit module permissions, staff assignment identity | Extended with Marketing and CEO presets and six lead permissions |
| Access Control | Account-role/status editing; Staff page already had module grants | Incomplete for lead control; completed with a lead-permission editor in the same Roles & Permissions page |
| Navigation | Permission-filtered sidebar, selectable horizontal menu, page search | Extended with Marketing and CEO menus; horizontal menu/search now honor page permissions too |
| Business Marketing | Campaign/review/promotional screens and API client methods | Existing material, separate from prospect lead management; fallback API responses were not treated as proof of a working CRM |
| Business Executive Dashboard | Operational sales/hotel/loyalty reporting | Existing material, separate from the requested internal CEO lead overview |
| Lead pages, APIs, tables | None found in the repository | Created without sample or fabricated lead data |

Marketing and CEO now appear as sections of the existing internal staff console.
They use its authentication and access management, not new login systems or the
tenant-facing campaign screens.

## Pages created and completed

| Page | Route | Behavior |
| --- | --- | --- |
| Marketing → Lead Management | `/marketing/leads` | Paginated, searchable database list; date/staff/source/product/interest/stage filters; all requested contact and latest-outcome columns |
| Marketing → New Lead | `/marketing/leads/new` | Contact/source/product/notes form, authorized assignment, normalized duplicate check with links to matching records; database constraints cover simultaneous creation |
| Marketing → Lead record | `/marketing/leads/:id` | Details, separate interest/stage controls, assignment, do-not-contact preference, call form, paginated call history and actor-attributed timeline |
| Marketing → Cold Calls | `/marketing/cold-calls` | Assigned leads plus leads due for follow-up; excludes do-not-contact, Converted and Closed leads |
| CEO → Lead Overview | `/ceo/leads` | Eight clickable counts, date-basis labels, shared filters and lead drilldown, latest outcomes/follow-ups through the same records |
| Master → Roles & Permissions | Existing `/access-control` | Added a lead-permission section for internal staff; preserves unrelated permissions and revokes affected Master Panel sessions |
| Master → Staff management | Existing `/staff` | Marketing/CEO role presets and readable names for the new permission grants |

Lists refresh every 30 seconds while visible, on window focus, and on manual Refresh.
Creating a lead opens its saved record; returning to the list loads it from the API.
CEO and Marketing never copy or export records to synchronize them.

## Data and API

Migration: `apps/api/prisma/migrations/20261205000100_crm_leads/migration.sql`.

- `crm_leads`: canonical contact, assignment, independent interest and stage, current
  latest call result/time, follow-up, conversion date, notes, and do-not-contact flag.
- `crm_lead_calls`: each call attempt, server-derived caller, actual call time, result,
  optional assessed interest, notes, follow-up, and replay identifier/hash.
- `crm_lead_events`: immutable actor-attributed creation/edit/assignment/call timeline.
- Existing `users`, `platform_staff`, `auth_sessions`, and `audit_logs` are reused.

Lead writes, call attempts, current-state updates, timeline entries and audit events
commit in the same transaction. Row locks serialize concurrent updates. Call and
timeline tables reject updates/deletions. Contact phone numbers are stored as digits;
email is lowercase. Unique normalized contacts prevent duplicates under concurrency.

The authenticated API prefix is `/api/v1/admin/leads`:

| Method/path | Permission |
| --- | --- |
| `GET /` | `leads:read` |
| `GET /options`, `GET /duplicates` | `leads:read` |
| `GET /overview` | `leads:read` + `leads:overview` |
| `POST /` | `leads:read` + `leads:create`; assignment also requires `leads:assign` |
| `GET /:id` | `leads:read` |
| `PATCH /:id` | `leads:read` + `leads:edit`; assignment also requires `leads:assign` |
| `PATCH /:id/assignment` | `leads:read` + `leads:assign` |
| `POST /:id/calls` | `leads:read` + `leads:call` |
| `GET /access`, `PATCH /access/:userId` | `access:manage`; cannot grant beyond the actor's authority |

Marketing defaults to viewing/creating/editing leads and logging calls. Assignment
is a separate grant. CEO defaults to read-only leads and overview. Super administrators
retain all permissions. An explicitly empty grant array means no permissions; it
does not silently restore role defaults. New role permissions take effect in backend
authentication on every request. Business/customer accounts cannot access these APIs.

## Metric definitions

All metrics and drilldowns apply the same staff/source/product/search dimensions.
Date inputs are explicitly labeled UTC; the To date includes the whole selected day.

| Count | Meaning and date basis |
| --- | --- |
| Total Leads | Distinct leads created within the range |
| New Leads | Created within the range and currently New |
| Cold Call Attempts | Every recorded attempt whose call date is within the range |
| Leads Reached | Distinct leads with Answered or Callback Requested in the call-date range |
| Interested Leads | Created in the range and currently Interested |
| Not Interested Leads | Created in the range and currently Not Interested |
| Follow-ups Due | Follow-up due date in range and due by now; excludes do-not-contact/Converted/Closed |
| Converted Leads | Currently Converted, with conversion date in range |

Clicking an attempt count shows distinct matching leads, not duplicate lead rows.
The list labels each lead's cumulative attempt count as “all time.” Latest call result
and current interest/stage are current values, not historical snapshots for the date range.
No Answer, Busy, and Wrong Number never overwrite existing interest. Backdated calls
are preserved in history without overwriting a newer latest result. Replaying a call's
operation ID with the same details returns that attempt; changed details are rejected.

## Verification on 5 December 2026

- New migration applied successfully to isolated `crm_dining_integration` PostgreSQL.
- All 35 integration tests passed, including eight new authenticated CRM flow tests.
- Full API suite: 240 passed; two existing Hindi/Odia error-localization assertions
  remain failing in `test/error-handling-and-localization.spec.ts`. CRM did not modify
  the localization implementation.
- API typecheck/build and Master Panel production build passed.
- Eight existing panel API/presentation tests passed.
- Verified create → assign → Answered/Interested → follow-up → CEO record/counts,
  repeated attempts versus unique leads, replay protection, duplicate concurrency,
  dimension/date filtering, conversion, backdated calls, history pagination,
  do-not-contact, read-only CEO, unauthenticated/business-account rejection,
  permission revocation, and append-only history.
- Verification used actual backend HTTP flows and production frontend builds.
  Interactive browser visual QA and deployment to the configured application database
  were not performed. There was no existing lead history to import.

Deploy with the application's intended database configuration:

```powershell
npm run prisma:migrate:deploy
npm run prisma:generate
npm run build --workspace=@logisaar/api
npm --prefix super-admin run build
```

Restart the API, then use Staff management to create/select Marketing and CEO internal
accounts and Roles & Permissions to adjust lead access. No existing account receives
lead access automatically except Super Admin's existing full-access rule.

New implementation files are in `apps/api/src/modules/leads/`,
`super-admin/src/app/leads/`, and `apps/api/test/leads.integration.spec.ts`.
Existing schema, platform permission catalog, AppModule, staff/access pages, routes,
sidebar navigation configuration, top navigation/search, and panel CSS were extended.
