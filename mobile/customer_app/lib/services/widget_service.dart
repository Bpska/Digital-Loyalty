import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:home_widget/home_widget.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_ordering_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

/// Service responsible for managing HeyLane Home Screen Widgets on Android & iOS.
class WidgetService {
  static const String appGroupId = 'group.in.heylane.app';
  static const String androidWidgetName = 'HeyLaneWidgetProvider';
  static const String iOSWidgetName = 'HeyLaneWidget';

  static StreamSubscription<Uri?>? _sub;

  /// Initialize HomeWidget settings and register deep link listeners.
  static Future<void> initWidget(BuildContext context, WidgetRef ref) async {
    try {
      await HomeWidget.setAppGroupId(appGroupId);

      // Handle widget clicks while app is open or running in background
      await _sub?.cancel();
      _sub = HomeWidget.widgetClicked.listen((Uri? uri) {
        if (uri != null && context.mounted) {
          _handleWidgetDeepLink(uri, context, ref);
        }
      });

      // Handle cold start launch from home widget
      final initialUri = await HomeWidget.initiallyLaunchedFromHomeWidget();
      if (initialUri != null && context.mounted) {
        _handleWidgetDeepLink(initialUri, context, ref);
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
  /// - heylane://map -> Lane Maps tab
  /// - heylane://scan -> QR Scanner (TableMenuOrderingScreen)
  /// - heylane://rewards -> Passes/Rewards tab
  static void _handleWidgetDeepLink(
    Uri uri,
    BuildContext context,
    WidgetRef ref,
  ) {
    debugPrint('[WidgetService] Received deep link: $uri');
    if (uri.scheme.toLowerCase() != 'heylane') return;

    final target = (uri.host.isNotEmpty ? uri.host : uri.path)
        .replaceAll('/', '')
        .toLowerCase();

    if (target == 'map' || target == 'search') {
      AppShellController.selectTab(HeyLaneTab.laneMaps, focusLocation: true);
    } else if (target == 'scan') {
      TableMenuOrderingScreen.open(context, ref);
    } else if (target == 'rewards') {
      AppShellController.selectTab(HeyLaneTab.passes);
    }
  }

  /// Clean up subscriptions if needed.
  static void dispose() {
    _sub?.cancel();
    _sub = null;
  }
}
