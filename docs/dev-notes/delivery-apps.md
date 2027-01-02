# Delivery apps: super admin management (to be built)

## What works today
- Checkout for a counter bill has a **Takeaway / Delivery** switch. Delivery asks only for the app.
- `GET /api/v1/business/restaurant/delivery-apps` returns `[{ "name": "Swiggy" }, { "name": "Zomato" }]`.
- `POST /api/v1/business/restaurant/bills/settle` takes `orderType: "DELIVERY"` and `deliveryApp`, and
  rejects an app that is not in the list. The app name is kept with the bill and printed on it.
- The list lives in `apps/api/src/modules/restaurant/delivery-apps.ts`.

## What to build
Let the HeyLane super admin add or hide delivery apps, for all businesses.

1. A platform table, for example `delivery_apps (id, name unique, is_active, created_at)`,
   seeded with Swiggy and Zomato.
2. Super admin endpoints (platform admin only), suggested:
   - `GET /api/v1/admin/delivery-apps`
   - `POST /api/v1/admin/delivery-apps` with `{ "name": "..." }`
   - `PATCH /api/v1/admin/delivery-apps/:id` with `{ "isActive": false }`
3. Make `listDeliveryApps()` read the active rows (it becomes async; two callers: the controller
   and `settleBill`). The business endpoint and the web panel then need no change.
4. A screen in `super-admin` to manage the list.

Hide an app rather than delete it: old bills keep the name they were saved with.
