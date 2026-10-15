# Notifications

## Current web behaviour

- Customer layout fetches `GET /notifications` and `GET /notifications/unread-count` immediately and every 20 seconds.
- New unread records can trigger a browser notification.
- Web push obtains a VAPID public key and posts a browser subscription.
- The in-app surface displays messages, an unread indicator, mark-all-read and clear-all actions.
- Existing code does not expose a reliable typed notification payload/deep-link schema.

## Native channel plan

| Android channel | Examples | Default behaviour |
|---|---|---|
| Rewards & points | Reward unlocked, points/stamps credited, reward redeemed | High importance for unlocked/redeemed; sound enabled. |
| Visits | Check-in recorded, approval accepted/rejected | Default importance. |
| Offers | Coupon available/expiring, campaign | Default importance; user-controllable. |

## Required FCM payload

```json
{
  "notificationId": "uuid",
  "type": "reward_unlocked",
  "title": "Reward unlocked",
  "body": "Your reward is ready",
  "target": "reward",
  "entityId": "uuid",
  "businessId": "uuid",
  "occurredAt": "ISO-8601 UTC",
  "schemaVersion": 1
}
```

- Foreground: show an in-app banner/local notification and refresh affected providers.
- Background tap: resolve a typed deep link after session restoration.
- Unknown type/schema: open notification center safely.
- Duplicate notification IDs are ignored.
- Token registration includes device id, platform, app version and locale.
- Token refresh updates the same device registration; logout/delete unregisters and clears local notifications.

## API gaps

- NestJS has no customer notification list/mutation endpoints.
- No FCM device register, refresh or unregister endpoint exists.
- Notification type, payload schema and click target mapping are not specified in OpenAPI.
