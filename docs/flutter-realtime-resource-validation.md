# Flutter scanner, map, and order tracking validation

## Transport decision

The repository has no authenticated WebSocket or SSE server/client transport. Adding one would introduce infrastructure without measured need. Order tracking therefore uses the existing authenticated HTTP API with conditional 3-second polling. It fetches an authoritative snapshot first, filters duplicate snapshots, accepts only a newer version or changed status, backs off at 1, 2, 4, 8, 16, then 30 seconds after failures, and fetches a new authoritative snapshot when connectivity returns. The stream is cancelled when the screen is disposed or the app leaves the foreground.

`GET /api/v1/customer/orders/:id` authorizes every snapshot with both order ID and `createdBy = authenticated user`; it returns only tracking fields.

## Profile procedure

Use a profile-mode physical Android device and Flutter DevTools Memory. Reset `PerformanceTracker` before each scenario and record `activeResources`, `peakResources`, heap usage after GC, frame p50/p95, and network request counts.

1. Scanner: open and close the scanner 100 times; background/foreground it 20 times; hold one QR in view during a 2-second server response. Expect at most one `scannerCameras`, one submission, immediate “QR captured” feedback, and zero cameras after closing/backgrounding.
2. Map: open/close 50 times, then pan continuously for 30 seconds and stop at 20 distinct viewports. Expect one request after each 350 ms quiet period, stale responses not applied, `mapViewportRequests` returning to zero, and no retained `MapController` instances after GC.
3. Order tracking: open/close 100 times, background/foreground 20 times, disable connectivity for 45 seconds, then restore it while statuses change. Expect at most one `orderTrackingSubscriptions`, bounded request frequency, a fresh snapshot immediately after reconnect delay, no status regression from duplicates, and zero subscriptions after closing/backgrounding.

Compare retained heap after the first and final forced GC. Treat monotonically increasing camera/controller/subscription instances or active counters that do not return to zero as a failure. Capture the DevTools allocation diff and network log with the test report.

## Automated checks

`test/core/resource_lifecycle_test.dart` repeats 100 start/stop cycles and asserts camera, map-request, and order-subscription counters return to zero with a peak of one for serialized resources. Backend tests assert order snapshots are constrained to the authenticated creator.

Device memory figures are intentionally not recorded here because this environment has no attached profile-mode device. They must be collected using the procedure above before release sign-off.
