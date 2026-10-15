# Phase 0 summary

The separate customer Android application root is `mobile/customer_app`. It intentionally contains analysis only because the supplied specification requires a stop for approval before Flutter code.

- Customer/auth route surfaces documented: 12.
- Distinct legacy API calls documented: 34.
- Complete NestJS customer APIs available: 0.
- Nest password login and refresh are partial but not proven compatible with the customer/mobile contract.
- `openapi.json` and `docs/parity/PARITY.md` are absent.
- Almost all customer endpoints remain unmigrated.
- Dev/test may use fake repositories behind compile-time flags; production must reject fakes.
- The Flutter app must never call the Express backend.

Before Phase 1, generate the NestJS OpenAPI contract and approve whether foundation work should proceed against fake repositories while the customer API is implemented.
