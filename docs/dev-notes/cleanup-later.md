# Clean-up to do after every panel is done

Listed on 2 January 2027. Nothing here is removed yet: remove it after the work on all panels is finished,
and check each item again first. Paths are under `frontend/src/`.

## Page files that nothing loads (20)
No import reaches them from `main.jsx`, so no user can open them.

- `modules/hotel/pages/CalendarRedirect.jsx` (3 lines)
- `modules/hotel/pages/HotelAdminProfilePage.jsx` (1042 lines)
- `modules/hotel/pages/OperationsRedirect.jsx` (3 lines)
- `modules/hotel/pages/PricingRedirect.jsx` (3 lines)
- `modules/hotel/pages/StorefrontPage.jsx` (467 lines)
- `modules/restaurant/pages/RestaurantErpSyncPage.jsx` (496 lines)
- `modules/settings/pages/BusinessProfilePage.jsx` (386 lines)
- `pages/(auth)/login/page.jsx` (1 lines)
- `pages/(auth)/onboarding/create-business.jsx` (452 lines)
- `pages/(auth)/onboarding/getting-started.jsx` (307 lines)
- `pages/(auth)/onboarding/overview-flow.jsx` (237 lines)
- `pages/(auth)/register-business/page.jsx` (1 lines)
- `pages/(pos)/clinic/page.jsx` (1 lines)
- `pages/(pos)/counter/page.jsx` (1 lines)
- `pages/(pos)/offline/page.jsx` (1 lines)
- `pages/(pos)/pharmacy/page.jsx` (1 lines)
- `pages/(pos)/terminal/page.jsx` (1 lines)
- `pages/states/ItemsEmptyStatePage.jsx` (228 lines)
- `pages/states/LoadingSkeletonErrorPage.jsx` (246 lines)
- `pages/states/permission-denied.jsx` (106 lines)

## Sample screens that open only by typing the address
- `/states/empty-state` (`modules/states/pages/ItemsEmptyStatePage.jsx`)
- `/states/loading-error` (`modules/states/pages/LoadingSkeletonErrorPage.jsx`)

## Other files that nothing loads (55)
Components, helpers and `index.js` files. Check tests and scripts before deleting.

- `app/routes/guards/RoleGuard.jsx` (32 lines)
- `config/siteUrls.js` (6 lines)
- `core/api/transportUrl.js` (14 lines)
- `features/creators/index.js` (9 lines)
- `lib/billingApi.js` (228 lines)
- `lib/i18n.js` (129 lines)
- `lib/offlineSales.js` (13 lines)
- `lib/permissions.js` (136 lines)
- `lib/pushSubscription.js` (67 lines)
- `modules/auth/index.js` (2 lines)
- `modules/customers/index.js` (2 lines)
- `modules/dashboard/index.js` (2 lines)
- `modules/discovery/api/discoveryApi.js` (14 lines)
- `modules/hotel/components/HotelMediaImage.jsx` (61 lines)
- `modules/hotel/components/HotelPackages.jsx` (26 lines)
- `modules/hotel/components/HotelRatePlans.jsx` (15 lines)
- `modules/hotel/index.js` (2 lines)
- `modules/hotel/utils/packages.js` (16 lines)
- `modules/hotel/utils/propertyRatePlans.js` (7 lines)
- `modules/inventory/index.js` (2 lines)
- `modules/kirana/index.js` (2 lines)
- `modules/loyalty/components/QrPosterPresenter.jsx` (152 lines)
- `modules/loyalty/index.js` (2 lines)
- `modules/marketing/api/marketingApi.js` (21 lines)
- `modules/marketing/index.js` (2 lines)
- `modules/pharmacy/index.js` (2 lines)
- `modules/pos/index.js` (2 lines)
- `modules/reports/index.js` (2 lines)
- `modules/restaurant/components/EmptyNotice.jsx` (21 lines)
- `modules/restaurant/index.js` (2 lines)
- `modules/settings/index.js` (2 lines)
- `modules/settings/utils/cafePhotoField.js` (18 lines)
- `modules/states/index.js` (1 lines)
- `shared/components/BranchMap.jsx` (109 lines)
- `shared/components/BusinessBottomNav.jsx` (111 lines)
- `shared/components/SubscriberMap.jsx` (146 lines)
- `shared/components/layout/AppTopBar.jsx` (316 lines)
- `shared/components/ui/EmptyState.jsx` (42 lines)
- `shared/components/ui/ErrorState.jsx` (48 lines)
- `shared/components/ui/KPICard.jsx` (63 lines)
- `shared/components/ui/MoneyText.jsx` (57 lines)
- `shared/components/ui/VirtualList.jsx` (156 lines)
- `shared/components/ui/avatar.js` (47 lines)
- `shared/components/ui/select.js` (116 lines)
- `shared/components/ui/separator.js` (28 lines)
- `shared/components/ui/switch.js` (26 lines)
- `shared/components/ui/tabs.js` (52 lines)
- `shared/hooks/useDebounce.js` (44 lines)
- `shared/hooks/useGeolocation.js` (128 lines)
- `shared/hooks/useOptimisticMutation.js` (42 lines)
- `shared/lib/billingApi.js` (230 lines)
- `shared/lib/i18n.js` (129 lines)
- `shared/lib/offlineSales.js` (13 lines)
- `shared/lib/pushSubscription.js` (67 lines)
- `shared/utils/webpConverter.js` (61 lines)

## Web calls with no matching API route (33)
These screens or helpers would fail if used. Some helpers have no caller at all. Fix the address or remove
the call when working on that panel. The cafe billing and stock screens have none.

| Call | Made in |
|---|---|
| `GET /business/catalogue/goods-receipts` | `modules/inventory/api/inventoryApi.js` |
| `GET /business/catalogue/purchase-orders` | `modules/inventory/api/inventoryApi.js` |
| `GET /business/catalogue/suppliers` | `modules/inventory/api/inventoryApi.js` |
| `GET /business/restaurant/modifier-groups` | `lib/api.js` |
| `GET /business/restaurant/modifier-groups` | `modules/restaurant/api/restaurantApi.js` |
| `GET /creators/dashboard` | `features/creators/api/creatorsApi.js` |
| `GET /customer/profile/:x` | `modules/customers/api/customersApi.js` |
| `GET /hotel/properties` | `modules/dashboard/api/dashboardApi.js` |
| `GET /hotel/properties/:x/operations/dashboard` | `modules/dashboard/api/dashboardApi.js` |
| `GET /restaurant/tables` | `modules/dashboard/api/dashboardApi.js` |
| `GET /reviews/search-places/:x` | `modules/dashboard/pages/BusinessDashboard.js` |
| `PATCH /business/restaurant/kitchen/:x/status` | `lib/api.js` |
| `PATCH /businesses/:x` | `modules/dashboard/pages/BusinessDashboard.js` |
| `PATCH /checkins/:x/status` | `modules/dashboard/pages/BusinessDashboard.js` |
| `PATCH /customer/notifications/:x/read` | `lib/api.js` |
| `POST /auth/google` | `shared/store/authStore.js` |
| `POST /auth/resend-email-otp` | `shared/store/authStore.js` |
| `POST /auth/send-email-otp` | `shared/store/authStore.js` |
| `POST /auth/verify-email-otp` | `shared/store/authStore.js` |
| `POST /business/catalogue/goods-receipts` | `modules/inventory/api/inventoryApi.js` |
| `POST /business/catalogue/purchase-orders` | `modules/inventory/api/inventoryApi.js` |
| `POST /business/catalogue/suppliers` | `modules/inventory/api/inventoryApi.js` |
| `POST /business/phase7/offline-sync` | `lib/api.js` |
| `POST /business/phase7/offline-sync` | `modules/pos/api/posApi.js` |
| `POST /businesses/:x/cover` | `modules/dashboard/pages/BusinessDashboard.js` |
| `POST /businesses/:x/logo` | `modules/dashboard/pages/BusinessDashboard.js` |
| `POST /businesses/:x/redemptions/:x/undo` | `modules/dashboard/pages/BusinessDashboard.js` |
| `POST /creators/login` | `features/creators/api/creatorsApi.js` |
| `POST /creators/register` | `features/creators/api/creatorsApi.js` |
| `POST /creators/verify-otp` | `features/creators/api/creatorsApi.js` |
| `POST /creators/withdrawals` | `features/creators/api/creatorsApi.js` |
| `POST /reviews/settings/:x` | `modules/dashboard/pages/BusinessDashboard.js` |
| `PUT /business/catalogue/suppliers/:x` | `modules/inventory/api/inventoryApi.js` |

How this was checked: imports were followed from `main.jsx` using the aliases in `vite.config.js`; each
`get/post/put/patch/delete` call with a literal address was compared with the API controllers.
Calls built another way are not covered.
