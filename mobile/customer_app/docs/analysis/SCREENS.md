# Screen behaviour inventory

## Login / customer registration

Purpose: authenticate or create a customer while retaining a pending QR deep link.

- Brand panel, customer/business mode, sign-in/sign-up mode, email/password inputs, name/phone for registration, password visibility, Google entry, phone OTP entry, forgot-password link, legal links.
- Actions: password login, customer registration, OTP send/verify, Google login, switch auth modes.
- States: idle, submitting, form invalid, backend error, verification required, Google-new-user phone completion.
- Success: customer home or preserved `/checkin` destination.

Native: customer-only UI, autofill, correct keyboard types, password manager support, large controls, keyboard-safe scrolling.

## Verify email

- Brand card, destination email, six OTP cells, verification CTA, resend countdown/action, return-to-login.
- States: incomplete, loading, error, resend success/error, countdown, verified.
- Missing navigation arguments redirect to login.

## Forgot/reset password

- Request screen: email and send-code CTA.
- Reset screen: OTP, new password, confirmation, resend/countdown.
- Success screen: confirmation and sign-in CTA.
- States: request/reset/success, validation, loading and API failure.

## Customer shell

- Role guard, page outlet, desktop/mobile navigation and notification surface.
- Web notification list polls every 20 seconds with unread badge, mark-all-read and clear-all.
- Native: five-item bottom navigation with retained stacks; notification center pushed from Home.

## Home/dashboard

Purpose: summarize the customer's loyalty relationship across businesses.

- Greeting/profile identity.
- Promotional banner carousel.
- Primary scan/check-in action.
- Summary counts and recent visit/activity sections.
- Business loyalty wallet cards with logo/cover/brand icons.
- Points, stamps, progress and next reward state.
- Unlocked/ready rewards and redemption action.
- Available/claimed coupons with claim action.
- Nearby businesses/branches using location and distance.
- Business social/review/booking links.
- Links to history, loyalty history, review, scan and profile.

States: dashboard skeleton, empty businesses/wallets/coupons/rewards, geolocation loading/denied/unavailable, claim in progress/success/error, reward redemption in progress/success/error, offline cached view.

Native: pull-to-refresh, cached last-known dashboard, horizontal business cards, map/list hand-off, semantic progress labels.

## Check-in

Purpose: validate a branch QR and record a visit.

- Camera scanner, animated framing, torch/gallery/manual alternatives in native.
- Parses website query or QR payload into business, branch and signed token.
- Requests foreground location and submits coordinates.
- Success shows business/check-in details, earned loyalty result and CTAs for review/home.
- Some results trigger a loyalty approval request.

States: scanner initialization, permission rationale/denied/permanently denied, invalid QR, locating, submitting, success, daily/cooldown limit, out-of-range/server failure, offline.

## History

- Aggregates check-in history, rewards, dashboard summary and points ledger.
- Visit entries show business/branch/date/status/value.
- Reward entries show locked/unlocked/redeemed/expired presentation.
- Points entries show signed delta, reason/business and timestamp.
- Filters/segments and empty/loading/error states.

Native: Visits/Points tabs, paged lists, cached read-only state and pull-to-refresh.

## Loyalty history

- Wallet/approval history and dashboard-derived business context.
- Status styling, business identity, requested/approved values, date formatting.
- Empty CTA links to check-in.
- Polls every 60 seconds on web.

Native: refresh on resume/push instead of continuous background polling.

## Review

- Fetches business details, rating/context controls, generates suggested review text.
- Suggestion cards support select/copy.
- Tracks selection and outbound click.
- Opens Google/social destination; never submits on behalf of user.
- States: missing business, loading business, generating, generation failure, suggestions, copied/selected and external-launch failure.

## Profile

- Header/avatar, profile identity, membership/check-in totals and rewards shortcut.
- Edit name/email form; phone is identity/confirmation data.
- Avatar camera/gallery upload.
- Support/contact actions.
- Legal/settings sections, logout and destructive account deletion dialog.
- States: profile skeleton/error, upload progress/error, edit success/error, delete confirmation mismatch/loading/failure, offline cached profile.

## Native-only supporting screens required for parity

- Rewards/Coupons hub, reward detail and full-screen offline redemption code/QR.
- Nearby list/map and business detail.
- Notification center.
- Scanner permissions/settings recovery sheet.
- Offline and synchronization status surfaces.
