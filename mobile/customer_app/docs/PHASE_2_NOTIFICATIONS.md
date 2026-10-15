# Phase 2 — Notifications

Status: SOURCE IMPLEMENTATION COMPLETE; LIVE ACCEPTANCE BLOCKED

Implemented:

- In-app notification center with reward, visit, offer and system types.
- Unread styling and unread count-ready model.
- Mark one read, mark all read and clear all.
- Typed deep-link navigation from notification payloads.
- Encrypted Drift offline snapshot with network fallback.
- NestJS-only notification and push-device repository boundary.
- Android FCM and local-notification dependencies selected: firebase_messaging 16.7.0 and flutter_local_notifications 22.3.1.
- Dashboard notification action and /notifications route.
- Fixture repository tests.

Required NestJS contracts:

- GET /customer/notifications
- POST /customer/notifications/{id}/read
- POST /customer/notifications/read-all
- DELETE /customer/notifications
- POST /customer/push-devices

The endpoints and OpenAPI schemas are absent. Firebase project configuration, Android notification channels (Rewards & points, Visits, Offers), permission timing after first successful check-in, background handlers, and Android runner files still require native setup. No Express fallback exists.

Verification when Flutter is installed: pub get, build_runner, gen-l10n, analyze, test, Firebase Android configuration, FCM foreground/background/tap tests, channel tests and deep-link tests.
