# Release 1 parity matrix

Status values: `NOT STARTED`, `IN PROGRESS`, `PARITY`, `PARITY+IMPROVED`, `BLOCKED`.

| React route/component | Feature | Flutter screen/widget | NestJS endpoint(s) | Web behaviour | Native improvement | Status |
|---|---|---|---|---|---|---|
| `/login` | Password login | Login screen | `POST /auth/login` | Customer role redirect, verification continuation | Autofill and secure token storage | BLOCKED: customer contract unproven |
| `/login` | Customer registration | Register screen | Planned `/auth/register` | Name/email/phone/password | Native keyboards and validators | BLOCKED |
| `/login` | Phone OTP | OTP sheet/screen | Planned OTP send/verify | Six-digit code | SMS autofill where permitted without SMS-read | BLOCKED |
| `/login` | Google login | Native Google auth | Planned `/auth/google` | ID-token exchange; phone completion | Native account picker | BLOCKED |
| `/verify-email` | Email verification/resend | Verify email screen | Planned email OTP routes | Six cells, countdown, resend | Paste/autofill and restorable flow | BLOCKED |
| `/forgot-password` | Password recovery | Recovery flow | Planned forgot/reset routes | Request/reset/success steps | Password manager support | BLOCKED |
| customer layout | Guard/session restore | SessionController/router redirect | Refresh/me/logout | Local restore, refresh queue | Memory-only access token, secure refresh | BLOCKED |
| customer layout | Navigation | Stateful shell | None | Responsive links | Persistent tab stacks/native back | NOT STARTED |
| customer layout | Notifications | Notification center | Planned notifications + push-device | 20s polling/web push | Encrypted cache, FCM-ready channels and typed deep links | SOURCE COMPLETE / API BLOCKED |
| `/dashboard` | Loyalty overview | Home screen/wallet cards | Planned `/customer/dashboard` | Businesses, wallets, points/stamps | Drift stale-while-revalidate | BLOCKED |
| `/dashboard` | Rewards summary | Reward cards | Planned `/customer/rewards` | Status and ready rewards | Offline code availability | BLOCKED |
| `/dashboard` | Coupons/claim | Coupons screen + offline code | Planned customer coupon list/claim endpoints | Claim then dashboard invalidation | Idempotency and encrypted offline claimed-code view | SOURCE COMPLETE / API BLOCKED |
| `/dashboard` | Ads/banner | Banner carousel | Planned customer content endpoint | Reads legacy admin ads | Accessible, pausable carousel | BLOCKED |
| `/dashboard` | Nearby branches | Nearby Branches screen | Planned customer nearby-branches endpoint | Client distance sort | Permission-aware list/map, call and directions intents | SOURCE COMPLETE / API BLOCKED |
| `/dashboard` | Business branding | BusinessIcon/brand card | Dashboard/detail payload | Logo, cover, configurable icons | Cached custom icons with fallback | BLOCKED |
| `/checkin` | QR scan | Native scanner | Planned `POST /checkins` | QR parse + GPS + submission | Torch, gallery, manual entry | BLOCKED |
| `/checkin` | Approval follow-up | Check-in result | Planned transactional check-in response | Separate approval request call | Atomic server workflow | BLOCKED |
| `/history` | Visit history | Visits tab | Planned customer check-in history endpoint | Full-list rendering | Cursor pagination and encrypted offline cache | SOURCE COMPLETE / API BLOCKED |
| `/history` | Points ledger | Points tab | Planned points-history endpoint | Ledger rows | Pagination/filtering | BLOCKED |
| `/history` | Reward history | Rewards nested view | Planned rewards endpoint | Reward states | Full-screen offline code | BLOCKED |
| `/loyalty-history` | Approval/wallet history | Loyalty History tab | Planned customer loyalty-history endpoint | Poll every 60s | Entry/pull refresh without background polling | SOURCE COMPLETE / API BLOCKED |
| `/review` | Generate/select/copy review | Reviews screen | Planned customer review endpoints | AI suggestions and outbound links | Native clipboard/external link, explicit user action | SOURCE COMPLETE / API BLOCKED |
| `/profile` | Profile view/edit | Profile screen | Planned customer profile endpoints | Name/email update | Cached view, native picker and validation | SOURCE COMPLETE / API BLOCKED |
| `/profile` | Avatar | Avatar editor | Planned multipart endpoint | 2 MiB image | Gallery picker and multipart upload boundary | SOURCE COMPLETE / API BLOCKED |
| `/profile` | Support | Support form | Planned support endpoint | Web currently favors mail/support links | Native form | SOURCE COMPLETE / API BLOCKED |
| `/profile` | Account deletion | Delete account flow | Planned delete endpoint | Phone-match warning | Phone-confirmed guard and session logout | SOURCE COMPLETE / API BLOCKED |
| `/profile` | Logout | Profile action | Planned logout endpoint | Clears local state even on API failure | Unregister FCM + wipe encrypted cache | BLOCKED |

Phase 0 documentation is complete. No Flutter implementation row may advance until the versioned OpenAPI contract exists or the fake-repository boundary is explicitly approved.






