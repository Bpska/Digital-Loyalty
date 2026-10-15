# Unified billing capability matrix

Legend: `R` required, `O` optional, `N` not applicable. Evidence: `NEST-R` working NestJS runtime, `NEST-S` checked-in schema/migration only, `LEG` legacy Express/ScanLoyal, `DESC` described but source absent, `MISS` absent. Schema-only evidence is never counted as a usable feature.

| Capability | Restaurant | Café | Kirana/Retail | Pharmacy | Clinic | Hotel | Current evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Shared item/variant master | R | R | R | R | R | R | NEST-S |
| Barcode/fast counter billing | O | O | R | R | O | O | DESC only |
| Weighted/loose items | O | O | R | O | N | O | NEST-S flag only |
| Units and conversions | R | R | R | R | O | R | NEST-S |
| MRP enforcement | O | O | R | R | N | O | NEST-S flag only |
| Batch tracking | O | O | O | R | O | O | NEST-S |
| Expiry tracking/blocking | O | O | O | R | O | O | NEST-S dates/flags; no blocker |
| FEFO picking | O | O | O | R | N | O | DESC only |
| Serial tracking | O | O | O | O | O | O | NEST-S flag only; no serial entity |
| Append-only stock ledger | R | R | R | R | O | R | NEST-S table; immutability not enforced |
| Concurrent on-hand projection | R | R | R | R | O | R | NEST-S balance/version; no posting protocol |
| Negative-stock policy/location | O | O | O | O | N | O | NEST-S flag only |
| Stock transfer | O | O | R | R | O | R | MISS |
| Stock count/variance approval | R | R | R | R | O | R | MISS |
| Reorder rules | O | O | R | R | O | O | MISS |
| Near-expiry report | O | O | O | R | O | O | MISS |
| Supplier master | R | R | R | R | O | R | MISS |
| Purchase order | O | O | R | R | O | R | DESC only |
| GRN/partial receipt | R | R | R | R | O | R | MISS |
| Purchase bill/payment | R | R | R | R | O | R | MISS |
| Supplier return/debit note | O | O | O | R | O | O | MISS |
| Unified sales order/invoice | R | R | R | R | R | R | NEST-S document/line snapshot |
| Credit note/return | R | R | R | R | O | R | MISS |
| Split payment | R | R | O | O | O | R | NEST-S one-to-many payments; no workflow |
| Hold/recall bill | O | O | R | R | O | O | MISS |
| Cash drawer/day close | R | R | R | R | O | R | NEST-S session model; no day-close workflow |
| GST/tax profiles and item rates | R | R | R | R | R | R | NEST-S profiles/rates/snapshots; no engine |
| Composition bill of supply | O | O | O | O | O | O | MISS |
| GST reports | R | R | R | R | R | R | MISS |
| E-invoice/e-way bill adapter | O | O | O | O | O | O | DESC only |
| Table service/map | R | O | N | N | N | O | DESC only |
| Table QR ordering | R | O | N | N | N | O | DESC only |
| Modifiers/add-ons | R | R | O | N | N | O | DESC only |
| Recipes/ingredient consumption | R | R | N | N | N | O | DESC only |
| KOT/kitchen display | R | R | N | N | N | O | DESC only |
| Course/fire controls | O | O | N | N | N | O | MISS |
| Drug schedule enforcement | N | N | N | R | O | N | NEST-S fields only; no enforcement |
| Prescription capture/register | N | N | N | R | O | N | DESC only |
| Patient/doctor link | N | N | N | O | R | N | DESC only |
| Consultation/procedure services | N | N | N | N | R | O | DESC only |
| Packages | N | N | N | N | O | O | MISS |
| Clinical-data access/audit | N | N | N | O | R | N | MISS |
| Room/stay/guest folio | N | N | N | N | N | R | DESC only |
| Post restaurant charge to room | N | N | N | N | N | R | MISS |
| Customer/phone lookup | R | R | R | R | R | R | LEG identity only |
| Coupons at bill | O | O | O | O | O | O | LEG standalone; no invoice link |
| Loyalty redemption at bill | O | O | O | O | O | O | LEG standalone; no invoice link |
| Loyalty award from paid invoice | O | O | O | O | O | O | MISS |
| Notifications | O | O | O | O | O | O | LEG |
| Offline/idempotent sync | O | O | R | R | O | O | NEST-S document/key uniqueness; no sync protocol |
| ESC/POS/A4 printing | R | R | R | R | R | R | MISS |
| CSV/XLSX bulk import/export | O | O | R | R | O | O | MISS |
| Tenant membership/branches | R | R | R | R | R | R | NEST-R |
| Pack/capability guard | R | R | R | R | R | R | NEST-S pack/settings; no runtime guard |
| Audit + transactional outbox | R | R | R | R | R | R | NEST-R for branch writes; billing unwired |

## Priority interpretation

1. The common core is required before any industry screen is built.
2. Retail is the first proof that item, price, tax, invoice, payment and stock invariants work.
3. Restaurant, pharmacy, clinic and hotel extend the same sales document and stock ledger; they do not introduce parallel billing tables.
4. Legacy loyalty is integration input, not the billing source of truth.
