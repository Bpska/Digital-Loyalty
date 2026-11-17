import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:go_router/go_router.dart';
import 'package:home_widget/home_widget.dart';

/// Service responsible for managing HeyLane Home Screen Widgets on Android & iOS.
class WidgetService {
  static const String appGroupId = 'group.in.heylane.app';
  static const String androidWidgetName = 'HeyLaneWidgetProvider';
  static const String iOSWidgetName = 'HeyLaneWidget';

  static StreamSubscription<Uri?>? _sub;

  /// Initialize HomeWidget settings and register deep link listeners.
  static Future<void> initWidget(GoRouter router) async {
    try {
      await HomeWidget.setAppGroupId(appGroupId);

      // Handle widget clicks while app is open or running in background
      _sub?.cancel();
      _sub = HomeWidget.widgetClicked.listen((Uri? uri) {
        if (uri != null) {
          _handleWidgetDeepLink(uri, router);
        }
      });

      // Handle cold start launch from home widget
      final initialUri = await HomeWidget.initiallyLaunchedFromHomeWidget();
      if (initialUri != null) {
        _handleWidgetDeepLink(initialUri, router);
      }
    } catch (e, stack) {
      debugPrint('[WidgetService] initWidget error: $e\n$stack');
    }
  }

  /// Update widget data and trigger platform widget refresh.
  static Future<void> updateHeyLaneWidget({
    required int points,
    required String nextReward,
  }) async {
    try {
      await HomeWidget.saveWidgetData<int>('points', points);
      await HomeWidget.saveWidgetData<String>('next_reward', nextReward);

      await HomeWidget.updateWidget(
        androidName: androidWidgetName,
        iOSName: iOSWidgetName,
      );
    } catch (e, stack) {
      debugPrint('[WidgetService] updateHeyLaneWidget error: $e\n$stack');
    }
  }

  /// Parse widget deep links:
  /// - heylane://scan -> QR Scanner (/checkin)
  /// - heylane://rewards -> Loyalty Rewards (/rewards)
  static void _handleWidgetDeepLink(Uri uri, GoRouter router) {
    debugPrint('[WidgetService] Received deep link: $uri');
    final scheme = uri.scheme.toLowerCase();
    if (scheme != 'heylane') return;

    final target = (uri.host.isNotEmpty ? uri.host : uri.path).replaceAll('/', '').toLowerCase();
    if (target == 'scan') {
      router.go('/checkin');
    } else if (target == 'rewards') {
      router.go('/rewards');
    }
  }

  /// Clean up subscriptions if needed.
  static void dispose() {
    _sub?.cancel();
    _sub = null;
  }
}
