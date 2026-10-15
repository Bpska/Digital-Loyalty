# Client-side logic inventory

| Logic | Current use | Native disposition |
|---|---|---|
| Role guard and role redirect | Restricts customer shell and routes success by role. | KEEP IN APP for UX; server authorization remains authoritative. |
| Pending QR redirect | Stores business/branch/token through authentication. | KEEP IN APP using typed deep-link continuation. |
| Single-flight token refresh | Queues 401 failures behind one refresh. | KEEP IN APP in Dio interceptor. |
| Business/wallet progress | Computes visual percentage toward points/stamp threshold. | KEEP IN APP only for presentation using server-provided balance/threshold. |
| Reward eligibility/status | UI derives locked/unlocked/redeemed/expired from payload. | SHOULD BE SERVER for authoritative eligibility; app only renders server state. |
| Coupon active/event/expiry display | Filters or labels based on dates/status. | SHOULD BE SERVER for claim eligibility and inventory; KEEP date countdown/display locally. |
| Distance to nearby branches | Uses current coordinates and branch latitude/longitude. | KEEP IN APP for display/sorting; server must still authorize check-in radius. |
| QR parsing | Extracts business, branch and signed token. | KEEP IN APP for routing; server verifies signature and target. |
| Check-in cooldown/daily limit messages | Displays server result. | SHOULD BE SERVER exclusively. |
| Loyalty approval creation after check-in | Client conditionally makes a second write. | SHOULD BE SERVER/transactional workflow; current two-call flow can partially fail. |
| Carousel rotation | Rotates ads every four seconds. | KEEP IN APP; pause for accessibility/reduced motion. |
| Notification polling | Every 20 seconds. | REPLACE with FCM plus foreground refresh. |
| Loyalty polling | Every 60 seconds. | REPLACE with FCM/realtime-on-screen plus REST revalidation. |
| Date formatting | Browser locale and mixed timestamps. | KEEP IN APP with `en_IN`, Asia/Kolkata and explicit UTC parsing. |
| Indian currency | Rupee display. | KEEP IN APP with Indian digit grouping and tabular figures. |
| Sorting/filtering histories | Client organizes received lists. | KEEP for presentation; paging/filter semantics should move to server for scale. |
| Review copy/open | Clipboard then user-controlled external link. | KEEP IN APP. |
| Phone matching for deletion | UI compares entered/current phone. | KEEP as confirmation UX; server must reauthenticate/validate deletion. |

## Consistency/invalidation

- Successful check-in refreshes dashboard, visits, rewards and loyalty history.
- Coupon claim refreshes dashboard/coupon state.
- Wallet reward redemption refreshes dashboard/rewards.
- Profile/avatar update refreshes profile.
- Notification mutations refresh list and unread count.
- Flutter performs the same Riverpod invalidation and updates Drift transactionally after successful writes.

## Offline rules

- Cache-safe: dashboard, rewards/coupon codes already issued, history, nearby directory, notification list and profile.
- Queueable: profile edits, notification read marks, review tracking, provided Nest accepts idempotency keys.
- Online-only: authentication/OTP, check-in, coupon claim, reward redemption and account deletion.
