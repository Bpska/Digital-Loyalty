# Public capability evidence audit

Date: 2026-10-16

This is a repository-evidence review, not CTO release approval. A route or screen can exist while the production capability is disabled, incomplete or backed by sample data.

## Strong implementation evidence

- Sales and payment recording: sales controller/service and business sales contracts, including finalisation.
- Catalogue and basic stock workflow: catalogue controller/service and business catalogue contracts.
- Loyalty rules and redemption: Phase 7 programme, wallet, adjustment and redemption contracts.
- Branches and reporting: branch controller/service plus sales-register and GST-summary contracts.
- Restaurant tables and kitchen: restaurant controller/service with table, session, order, KOT and kitchen endpoints.
- Hotel reservations, folios and housekeeping: dedicated booking, operations, pricing and payment modules with corresponding contracts.
- Customer reward and history views: customer dashboard, reward, loyalty-history and points-history contracts.

## Partial evidence — CTO confirmation required

- Barcode search: POS and inventory UI references exist, but the public claim needs confirmation against released catalogue/search behavior and supported scanner flow.
- Customer profiles and purchase history: customer APIs and business UI exist; confirm business-side release completeness and permissions.
- Pharmacy batches and expiry: pharmacy/expiry UI exists and sales DTOs reference batches; confirm persistence, purchase and expiry behavior in the released backend.
- Team roles and permissions: authorization and role structures exist; confirm public scope and branch behavior.
- Payment collection: distinguish internal payment recording from any enabled payment-gateway collection.

## Not confirmed by a matching released API contract

- Direct customer-app to business-inbox messaging. The customer support endpoint is not sufficient evidence of the described two-sided business inbox.
- Clinic administrative patient directory and visit workflow. UI routes exist, but a dedicated released clinic/patient/visit backend contract was not found.

## Prohibited extensions

Do not claim WhatsApp integration, AI replies, automated notifications, weighing hardware, prescription functions, clinical decision support, guaranteed compliance, nationwide availability, pricing, trials or customer outcomes without separate approval and evidence.

## Release decision

Keep feature_claims_reviewed_by_cto false until the CTO reviews the exact public copy against deployed release flags and APIs. Resolve partial or unconfirmed items by approving, narrowing or removing the corresponding public statements before production publication.
