# Express customer API inventory

## Global contract

Express mounts under `/api/v1`. Success is `{ success: true, data, message, meta? }`; errors are `{ success: false, message, errors? }`. Limits: global 200/min/IP, auth 15/15 min/IP, OTP 3/10 min/IP+phone, check-in 10/min/IP; all skip development/test.

Authentication prefers HttpOnly `accessToken`, then Bearer. HS JWT claims: `sub`, `role`, `businessId`, `branchId`; default 15m. Refresh uses separate secret, `sub` and `jti`, default 14d. Cookies are SameSite Strict; refresh path `/api/v1/auth/refresh`. Passwords use Argon2. OTPs are six digits. Tenant resolution varies among claims, owner lookup and Staff lookup and must be preserved.

Avatar multipart field is `avatar`, stored below `/uploads/avatars`; environment maximum 15 MiB. QR uses `QR_HMAC_SECRET`. Date rules mix server time, local formatting and wide UTC windows.

## Routes and behaviour

### Auth

`POST /auth/register`, `/google`, `/register-business`, `/otp/send`, `/otp/verify`, `/login`, `/refresh`, `/logout`, `/send-email-otp`, `/verify-email-otp`, `/resend-email-otp`, `/forgot-password`, `/reset-password`; `GET /auth/me`; `PATCH /auth/profile`.

Register: name 2-100, email, phone 10-15, password 8-128. Login password 6-128. OTP six numeric digits, optional name/UUID deviceId. Google needs idToken and optional phone. Side effects: User, RefreshToken, OTP and EmailVerification rows, cookies, SMS, SMTP, Google verification.

### Customer

CUSTOMER-only: `GET /customer/dashboard`, `/nearby-branches`, `/profile`, `/points-history`, `/rewards`; `PATCH /customer/profile`; `POST /customer/profile/avatar`, `/support-message`; `DELETE /customer/account`.

Dashboard reads points, businesses, wallets, settings, coupons/claims, rewards, brand assets and visits. Nearby returns active branches/businesses. Profile selects id/name/phone/email/createdAt/avatarUrl. Delete immediately sets deletedAt and isActive=false. Support requires non-empty message and creates super-admin notifications.

### Check-ins

Customer `POST /checkins`, `GET /checkins/history`. Dependencies: public count; staff redeem; business list, status, cancel and delete. Tables/side effects include CheckIn, points, rewards, loyalty and notifications.

### Loyalty approval

Customer: levels read, request, history, settings read and wallet reward redemption. Business: level CRUD, requests, approve/reject, analytics, settings write and approve-wallet POST/DELETE. History limit default 50/max 100 and page default 1. Touches levels, requests, settings, wallet, ledger/transactions, rewards and notifications.

### Coupons

Customer validate and `/:couponId/claim`; dashboard supplies visible coupons. Business dependencies: list, CRUD, admin-apply and usage history. Writes Coupon, ClaimedCoupon/CouponUsage and counters.

### Notifications

Authenticated list, read-all, clear-all, mark-read, unread-count, VAPID key and subscribe; business send and campaigns. Uses Notification, PushSubscription and web push.

### Reviews

Customer generate, selection/click tracking, Google URL and business details; business settings and place search. Uses ReviewGeneration/templates/settings and Ollama.

## Frontend consumers

Customer dashboard, checkin, history, loyalty-history, profile, review, layout and pushSubscription. Used fields include nested cards, wallet balances/status/dates, settings thresholds, business/branch coordinates/category/brand, coupon/reward codes/status, histories, review options/URLs, profile/avatar and unread counts.

## Data and dependencies

Tables: User, RefreshToken, OtpVerification, EmailVerification, Business, Branch, CheckIn, CustomerPoints, loyalty programs/levels/requests/transactions/settings/wallet/ledger, Reward, CustomerReward, Coupon, ClaimedCoupon, CouponUsage, Notification, PushSubscription, review settings/generations/templates and brand assets. Adapters: SMS, SMTP, Google, web push, Ollama, file storage.

Order: compatibility primitives and introspected Prisma; auth; customer reads; check-ins/loyalty; coupons; notifications; reviews/profile; business loyalty dependencies.

Inventory is not switch approval. Phase 1 must encode exact bodies, database diffs and side effects as scenarios.
