import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

/// App shell state & navigation bus.
/// Manages tab selection, scroll-to-top on re-tap, push navigation, and tab bar visibility.
class AppShellController {
  static final GlobalKey<NavigatorState> shellNavigatorKey =
      GlobalKey<NavigatorState>();

  static final Map<HeyLaneTab, GlobalKey<NavigatorState>> tabNavigatorKeys = {
    HeyLaneTab.home: GlobalKey<NavigatorState>(),
    HeyLaneTab.laneMaps: GlobalKey<NavigatorState>(),
    HeyLaneTab.chat: GlobalKey<NavigatorState>(),
    HeyLaneTab.passes: GlobalKey<NavigatorState>(),
  };

  static final Map<HeyLaneTab, ScrollController> tabScrollControllers = {
    HeyLaneTab.home: ScrollController(),
    HeyLaneTab.laneMaps: ScrollController(),
    HeyLaneTab.chat: ScrollController(),
    HeyLaneTab.passes: ScrollController(),
  };

  /// Callback registered by the active HeyLaneAppShell to switch tabs programmatically
  static void Function(
    HeyLaneTab tab, {
    String? categoryFilter,
    required bool focusLocation,
  })? onSelectTab;

  /// Programmatically switch the active tab with an optional category filter for Lane Maps
  static void selectTab(
    HeyLaneTab tab, {
    String? categoryFilter,
    bool focusLocation = false,
  }) {
    onSelectTab?.call(
      tab,
      categoryFilter: categoryFilter,
      focusLocation: focusLocation,
    );
  }

  /// Push a route onto the current tab's nested navigator (so the tab bar stays visible)
  static Future<T?> pushNamed<T extends Object?>(
    BuildContext context,
    String routeName, {
    Object? arguments,
  }) {
    return Navigator.of(context).pushNamed<T>(routeName, arguments: arguments);
  }

  /// Push a route globally on the root shell navigator (which hides the tab bar for full-screen flows)
  static Future<T?> pushFullScreen<T extends Object?>(
    BuildContext context,
    Widget screen,
  ) {
    return shellNavigatorKey.currentState?.push<T>(
      MaterialPageRoute(builder: (_) => screen),
    ) ?? Future.value(null);
  }
}
