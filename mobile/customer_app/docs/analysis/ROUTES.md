# Customer route inventory

Source: `frontend/src/App.jsx`, customer layout, auth pages, and auth store.

## Public and authentication routes

| React route | Audience/guard | Behaviour and redirects | Flutter target |
|---|---|---|---|
| `/` | Public | Landing page; authenticated users are routed by role. | Marketing hand-off/deep-link entry; not a primary native tab. |
| `/login` | Signed-out | Combined customer/business sign-in and registration UI. Customer password, phone OTP, and Google entry points. Successful customer auth goes to `/dashboard`; pending email verification goes to `/verify-email`. Preserves pending check-in query after auth. | `LoginRoute`; customer-only modes. |
| `/verify-email` | Verification state required | Requires `userId` and email in navigation state; otherwise redirects to login. Six-digit OTP, resend countdown, role-based redirect after success. | `VerifyEmailRoute` with typed arguments and restorable pending verification. |
| `/forgot-password` | Signed-out | Three states: request email OTP, reset password, success. Countdown controls resend. | `ForgotPasswordRoute`. |
| `/privacy-policy` | Public | Static legal document. | In-app web/legal screen. |
| `/terms-of-service` | Public | Static legal document. | In-app web/legal screen. |
| `/checkin?...` | Public entry, action requires customer | QR deep link may arrive while signed out. Login preserves `businessId`, `branchId`, and `token`, then returns to check-in. | Android App Link to `CheckInRoute`. |

Business registration and business/super/creator routes are intentionally excluded from the customer Android app.

## Authenticated customer shell

The React `CustomerLayout` requires a user with role `CUSTOMER`. Missing/wrong-role sessions redirect to `/login`. It renders notification polling and responsive navigation. Flutter uses a typed `StatefulShellRoute` so each bottom-navigation branch retains its stack.

| React route | React screen | Entry/exit | Flutter target |
|---|---|---|---|
| `/dashboard` | Customer dashboard | Default after customer authentication; links to scan, history, loyalty details, review, business links, nearby branches and profile. | Home tab: `CustomerHomeRoute`. |
| `/checkin` | QR/location check-in | Enter from center Scan action or website QR. On success can open review or return home. | Center action: `CheckInRoute`. |
| `/history` | Combined visit/reward/points history | Enter from home/profile/navigation. | History tab with Visits/Points segments. |
| `/loyalty-history` | Wallet/loyalty approval history | Enter from home/profile; links to scan and home. | Rewards/History nested route. |
| `/review?businessId=` | AI review suggestions | Requires business id. Missing/failed business details shows error and return-to-dashboard action. | `ReviewRoute(businessId)`. |
| `/profile` | Profile/settings | Edit identity, avatar, support links, delete account and logout. | Profile tab. |

## Flutter navigation model

- Bottom navigation: Home, Rewards, Scan, History, Profile.
- Rewards owns Rewards/Coupons sub-tabs.
- History owns Visits/Points sub-tabs.
- Nearby and Notifications are pushed from Home.
- Check-in, business, reward, coupon and notification destinations accept app links.
- Auth redirect stores the original deep link and replays it after successful verification.
- Android back pops the current branch before leaving the app.

## Lazy loading and loading guards

React lazy-loads all route pages through `React.lazy` and Suspense. Auth initialization runs before guarded content. Flutter equivalents use GoRouter page builders, Riverpod async session restoration, and per-screen skeletons rather than a global spinner.
