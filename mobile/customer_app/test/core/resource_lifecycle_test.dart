import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/performance/performance_tracker.dart';

void main() {
  test('repeated scanner and tracking sessions return to zero resources', () {
    final tracker = PerformanceTracker.instance..clearMetrics();

    for (var index = 0; index < 100; index++) {
      tracker.resourceStarted('scannerCameras');
      tracker.resourceStopped('scannerCameras');
      tracker.resourceStarted('orderTrackingSubscriptions');
      tracker.resourceStopped('orderTrackingSubscriptions');
      tracker.resourceStarted('mapViewportRequests');
      tracker.resourceStopped('mapViewportRequests');
    }

    expect(tracker.activeResources['scannerCameras'], 0);
    expect(tracker.activeResources['orderTrackingSubscriptions'], 0);
    expect(tracker.peakResources['scannerCameras'], 1);
    expect(tracker.peakResources['orderTrackingSubscriptions'], 1);
    expect(tracker.activeResources['mapViewportRequests'], 0);
  });

  test('resource counters never become negative after duplicate cleanup', () {
    final tracker = PerformanceTracker.instance..clearMetrics();
    tracker.resourceStopped('scannerCameras');
    tracker.resourceStopped('orderTrackingSubscriptions');
    expect(tracker.activeResources.values, everyElement(0));
  });
}
