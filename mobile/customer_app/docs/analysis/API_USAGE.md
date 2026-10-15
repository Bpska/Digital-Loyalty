# Customer API usage and NestJS mapping

## Contract observed on the React app

Legacy requests use `/api/v1`, credentials/cookies, and an optional bearer access token. The Axios response interceptor unwraps one transport layer, so screens generally read `{ success, data, message }`. A single-flight refresh queue calls `POST /auth/refresh` after a 401.

No `openapi.json` is present in the repository. The NestJS application currently has no customer/check-in/loyalty/coupon/notification/review controllers. Consequently all mappings below except the partial password identity operations are gaps.

| Consumer | Method/path | UI data/action | Query/cache behaviour | NestJS v1 mapping |
|---|---|---|---|---|
| auth store | `POST /auth/register` | Customer name, email, phone, password; reads verification/user/token result. | Writes session. | GAP: Nest has only `/auth/register/business`. |
| auth store | `POST /auth/login` | Email/password; reads verification requirement or user/access token. | Writes session. | PARTIAL: Nest `/auth/login`, but customer realm/response compatibility unproven. |
| auth store | `POST /auth/otp/send` | Sends phone OTP. | Local `otpSent`. | GAP. |
| auth store | `POST /auth/otp/verify` | Phone + six-digit OTP; reads user/token. | Writes session. | GAP. |
| auth store | `POST /auth/google` | Google ID token and optional phone. | Writes session/new-user continuation. | GAP. |
| auth store | `POST /auth/send-email-otp` | `userId`. | Verification state. | GAP. |
| auth store | `POST /auth/resend-email-otp` | `userId`. | Resend countdown. | GAP. |
| auth store | `POST /auth/verify-email-otp` | `userId`, OTP; reads user/token. | Writes session. | GAP. |
| auth store | `POST /auth/forgot-password` | Email. | Moves reset form step. | GAP. |
| auth store | `POST /auth/reset-password` | Email, OTP, new password. | Moves success step. | GAP. |
| API client | `POST /auth/refresh` | Refresh cookie; reads access token. | Single-flight queued retry. | PARTIAL: Nest route exists; mobile refresh-token body/storage contract must be defined. |
| auth store | `POST /auth/logout` | Invalidates session. | Always clears local session. | GAP: Nest has logout-everywhere but no compatible current-session logout. |
| auth store | `GET /auth/me` | Current user. | Session initialization. | GAP: Nest uses tenancy/membership surfaces; no compatible `/auth/me`. |
| dashboard | `GET /customer/dashboard` | User, businesses, wallets, points/stamps, settings, rewards, coupons, claims, visits, branding. | `customerDashboard`; refreshed after check-in, claim, redemption. | GAP. |
| dashboard | `GET /customer/rewards` | Reward collection/status/codes. | `customerRewards`; dashboard/history consumers. | GAP. |
| dashboard | `GET /customer/nearby-branches` | Branch/business coordinates and details. | `nearbyBranches`; client adds distance from current position. | GAP; Nest business branch reads are not customer-scoped. |
| dashboard | `GET /admin/ads` | Customer banner image URLs. | `adBanners`, stale 5 min; carousel every 4 sec. | GAP and wrong realm in legacy design. |
| dashboard | `POST /coupons/:couponId/claim` | Claims coupon, reads code/status. | Invalidates `customerDashboard`; guarded by claiming id. | GAP. |
| dashboard | `POST /loyalty-approval/redeem-wallet-reward/:businessId` | Redeems unlocked wallet reward. | Invalidates `customerDashboard`. | GAP. |
| check-in | `POST /checkins` | `businessId`, `branchId`, signed token, latitude, longitude. Reads check-in, earned value, reward/status/message. | Invalidates dashboard, check-in history, rewards. | GAP. |
| check-in | `POST /loyalty-approval/request` | Business/check-in context for approval flow. | Invalidates loyalty history after success. | GAP. |
| history | `GET /checkins/history` | Visit/check-in records. | `checkinHistory`. | GAP. |
| history | `GET /customer/points-history` | Points ledger. | `pointsHistory`. | GAP. |
| loyalty history | `GET /loyalty-approval/history?limit=100` | Approval/wallet ledger records. | `loyaltyHistory`; refetch every 60 sec. | GAP. |
| profile | `GET /customer/profile` | id, name, phone, email, avatar, created date. | `customerProfile`. | GAP. |
| profile | `PATCH /customer/profile` | Name and email. | Refetch profile after success. | GAP. |
| profile | `POST /customer/profile/avatar` | Multipart field `avatar`. | Invalidates/refetches profile. | GAP. |
| profile | `DELETE /customer/account` | Phone confirmation in UI; deactivates account. | Clears session after success. | GAP. |
| review | `GET /reviews/business-details/:businessId` | Business name and review/social URLs/settings. | Local effect on business id. | GAP. |
| review | `POST /reviews/generate` | Business id, rating/context; reads suggested strings. | Local loading/error/suggestions. | GAP. |
| review | `POST /reviews/track-selection` | Selected suggestion metadata. | Best-effort before clipboard. | GAP. |
| review | `POST /reviews/track-click` | Destination click metadata. | Best-effort before external launch. | GAP. |
| customer layout | `GET /notifications` | In-app notifications. | Poll every 20 sec. | GAP. |
| customer layout | `GET /notifications/unread-count` | Badge count. | Same polling cycle. | GAP. |
| customer layout | `POST /notifications/read-all` | Marks all read. | Refetch list/count. | GAP. |
| customer layout | `DELETE /notifications/clear-all` | Clears list. | Refetch list/count. | GAP. |
| push helper | `GET /notifications/vapid-key` | Web push key. | Subscription setup. | REPLACE with FCM config; Nest push-device endpoint GAP. |
| push helper | `POST /notifications/subscribe` | Browser push subscription. | Best effort. | REPLACE with FCM device registration; GAP. |

## Required generated client inputs

- A checked-in, versioned NestJS `openapi.json` with operation IDs, schemas, error codes, examples, auth, pagination and `x-status` metadata.
- Customer realm endpoints implemented and integration-tested.
- A mobile refresh-token contract that does not depend on browser HttpOnly cookies.
- FCM device registration/unregistration endpoints.

Until these exist, Flutter data repositories must be fake implementations behind feature flags. The app must never point to `backend/`.
