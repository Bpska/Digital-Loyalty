import 'package:scanloyal_customer/services/push_notification_service.dart';
import 'package:scanloyal_customer/services/widget_service.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:scanloyal_customer/core/preferences/nav_haptics_provider.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/screens/home_tab_placeholder_screen.dart';
import 'package:scanloyal_customer/screens/lane_maps_tab_placeholder_screen.dart';
import 'package:scanloyal_customer/screens/chat_tab_placeholder_screen.dart';
import 'package:scanloyal_customer/screens/place/place_page_placeholder.dart';
import 'package:scanloyal_customer/screens/vibes/vibes_page_placeholder.dart';
import 'package:scanloyal_customer/screens/profile/profile_page_placeholder.dart';
import 'package:scanloyal_customer/screens/rides/rides_page_placeholder.dart';
import 'package:scanloyal_customer/screens/search/search_page_placeholder.dart';
import 'package:scanloyal_customer/screens/chat/chat_thread_page_placeholder.dart';
import 'package:scanloyal_customer/screens/passes/pass_at_counter_page_placeholder.dart';
import 'package:scanloyal_customer/screens/debug_design_system_screen.dart';
import 'package:scanloyal_customer/screens/passes_tab_placeholder_screen.dart';

/// The primary HeyLane application shell.
/// Features:
/// 1. 4 persistent tabs preserving scroll position and navigation stack.
/// 2. Floating glass tab bar with day / night / fallback support.
/// 3. Red unread chat badge.
/// 4. Tab bar visible on pushed routes (Place, Vibes, Profile, Rides, Search).
/// 5. Tab bar hidden on full-screen flows (Chat thread, Pass at counter).
/// 6. Re-tapping active tab scrolls to top, then pops to root.
class HeyLaneAppShell extends ConsumerStatefulWidget {
  final HeyLaneTab initialTab;

  const HeyLaneAppShell({super.key, this.initialTab = HeyLaneTab.home});

  @override
  ConsumerState<HeyLaneAppShell> createState() => _HeyLaneAppShellState();
}

class _HeyLaneAppShellState extends ConsumerState<HeyLaneAppShell> {
  late HeyLaneTab _currentTab;
  PageController? _pageControllerInstance;
  PageController get _pageController => _pageControllerInstance ??=
      PageController(initialPage: HeyLaneTab.values.indexOf(_currentTab));
  late final TabBarScrollVisibilityController _tabBarScrollController;
  bool _animatingToTab = false;

  @override
  void initState() {
    super.initState();
    _currentTab = widget.initialTab;
    _pageControllerInstance = PageController(
      initialPage: HeyLaneTab.values.indexOf(_currentTab),
    );
    _tabBarScrollController = TabBarScrollVisibilityController();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        PushNotificationService.instance.markNavigationReady();
        WidgetService.initWidget(context, ref);
      }
    });
    AppShellController.onSelectTab = _switchTabProgrammatically;
  }

  @override
  void dispose() {
    _pageControllerInstance?.dispose();
    _tabBarScrollController.dispose();
    PushNotificationService.instance.markNavigationUnavailable();
    WidgetService.dispose();
    if (AppShellController.onSelectTab == _switchTabProgrammatically) {
      AppShellController.onSelectTab = null;
    }
    super.dispose();
  }

  void _animateToTab(HeyLaneTab tab) {
    final targetIndex = HeyLaneTab.values.indexOf(tab);
    if (_pageController.hasClients) {
      final currentPage = (_pageController.page ?? targetIndex.toDouble()).round();
      if (currentPage != targetIndex) {
        _animatingToTab = true;
        _pageController
            .animateToPage(
              targetIndex,
              duration: const Duration(milliseconds: 280),
              curve: Curves.easeOutCubic,
            )
            .whenComplete(() {
          _animatingToTab = false;
        });
      }
    }
  }

  void _switchTabProgrammatically(
    HeyLaneTab tab, {
    String? categoryFilter,
    required bool focusLocation,
  }) {
    if (categoryFilter != null && laneMapsKey.currentState != null) {
      laneMapsKey.currentState!.setFilterCategory(categoryFilter);
    }
    _tabBarScrollController.forceShow();
    if (_currentTab != tab) {
      setState(() => _currentTab = tab);
      _animateToTab(tab);
    }
    if (tab == HeyLaneTab.laneMaps && focusLocation) {
      AppShellController.tabNavigatorKeys[tab]?.currentState?.popUntil(
        (route) => route.isFirst,
      );
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _currentTab == tab) {
          laneMapsKey.currentState?.focusOnSavedLocation();
        }
      });
      ref
          .read(customerActivityTrackerProvider)
          .onScreenChanged('Tab:${tab.name}');
    }
  }

  void _onTabSelected(HeyLaneTab tab) {
    _tabBarScrollController.forceShow();
    if (tab == _currentTab) {
      // Tapping the active tab: scroll to top, then pop to root
      final scrollController = AppShellController.tabScrollControllers[tab];
      if (scrollController != null && scrollController.hasClients) {
        if (scrollController.offset > 0) {
          scrollController.animateTo(
            0,
            duration: const Duration(milliseconds: 300),
            curve: Curves.easeOut,
          );
          return;
        }
      }
      final navKey = AppShellController.tabNavigatorKeys[tab];
      if (navKey?.currentState?.canPop() == true) {
        navKey!.currentState!.popUntil((route) => route.isFirst);
      }
    } else {
      setState(() => _currentTab = tab);
      _animateToTab(tab);
      ref
          .read(customerActivityTrackerProvider)
          .onScreenChanged('Tab:${tab.name}');
    }
  }

  @override
  Widget build(BuildContext context) {
    final keyboardOpen = ResponsiveLayout.keyboardInset(context) > 0;
    final navigationSpace = keyboardOpen
        ? 0.0
        : floatingTabBarBottom(context) + floatingTabBarHeight(context) + 8;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        final currentNav = AppShellController.tabNavigatorKeys[_currentTab];
        if (currentNav?.currentState?.canPop() == true) {
          currentNav!.currentState!.maybePop();
          return;
        }
        if (_currentTab != HeyLaneTab.home) {
          _tabBarScrollController.forceShow();
          setState(() => _currentTab = HeyLaneTab.home);
          _animateToTab(HeyLaneTab.home);
          return;
        }
        // If at root of home tab, pop the shell
        Navigator.of(context).maybePop();
      },
      child: Scaffold(
        resizeToAvoidBottomInset: false,
        body: Stack(
          children: [
            // Build the initial tab only; keep later visits alive without ticking
            // the hidden map, shimmer, and other offscreen animations.
            Positioned.fill(
              bottom: navigationSpace,
              child: MediaQuery.removePadding(
                context: context,
                removeBottom: !keyboardOpen,
                child: TabContentViewport(
                  child: NotificationListener<ScrollNotification>(
                    onNotification: _tabBarScrollController.handleNotification,
                    child: PageView(
                      controller: _pageController,
                      physics: _currentTab == HeyLaneTab.laneMaps
                          ? const NeverScrollableScrollPhysics()
                          : const BouncingScrollPhysics(
                              parent: PageScrollPhysics(),
                            ),
                      onPageChanged: (index) {
                        if (_animatingToTab) return;
                        final nextTab = HeyLaneTab.values[index];
                        if (_currentTab != nextTab) {
                          _tabBarScrollController.forceShow();
                          setState(() => _currentTab = nextTab);
                          ref
                              .read(customerActivityTrackerProvider)
                              .onScreenChanged('Tab:${nextTab.name}');
                        }
                      },
                      children: HeyLaneTab.values.map((tab) {
                        return _KeepAliveTabPage(
                          child: TickerMode(
                            enabled: tab == _currentTab,
                            child: RepaintBoundary(
                              child: _TabNavigator(
                                tab: tab,
                                navigatorKey:
                                    AppShellController.tabNavigatorKeys[tab]!,
                                scrollController:
                                    AppShellController.tabScrollControllers[tab]!,
                              ),
                            ),
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                ),
              ),
            ),

            if (!keyboardOpen)
              Consumer(
                builder: (context, ref, _) {
                  final unread = ref.watch(
                    chatListStreamProvider.select(
                      (chats) => chats.maybeWhen(
                        data: (threads) => threads.fold<int>(
                          0,
                          (sum, thread) => sum + customerUnreadCount(thread),
                        ),
                        orElse: () => 0,
                      ),
                    ),
                  );
                  final navVibrationEnabled = ref.watch(navVibrationEnabledProvider);
                  return ValueListenableBuilder<bool>(
                    valueListenable: _tabBarScrollController.visibility,
                    builder: (context, visible, _) => HeyLaneFloatingTabBar(
                      activeTab: _currentTab,
                      visible: visible,
                      enableHaptics: navVibrationEnabled,
                      unreadChatCount: unread,
                      onTabSelected: _onTabSelected,
                      variant: TabBarGlassVariant.day,
                    ),
                  );
                },
              ),
          ],
        ),
      ),
    );
  }
}

class _KeepAliveTabPage extends StatefulWidget {
  final Widget child;
  const _KeepAliveTabPage({required this.child});

  @override
  State<_KeepAliveTabPage> createState() => _KeepAliveTabPageState();
}

class _KeepAliveTabPageState extends State<_KeepAliveTabPage>
    with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    return widget.child;
  }
}

class _TabNavigator extends StatelessWidget {
  final HeyLaneTab tab;
  final GlobalKey<NavigatorState> navigatorKey;
  final ScrollController scrollController;

  const _TabNavigator({
    required this.tab,
    required this.navigatorKey,
    required this.scrollController,
  });

  @override
  Widget build(BuildContext context) {
    return Navigator(
      key: navigatorKey,
      onGenerateRoute: (settings) {
        Widget page;

        switch (settings.name) {
          case '/place':
            page = const PlacePagePlaceholder();
            break;
          case '/vibes':
            page = const VibesPagePlaceholder();
            break;
          case '/profile':
            page = const ProfilePagePlaceholder();
            break;
          case '/rides':
            page = const RidesPagePlaceholder();
            break;
          case '/search':
            page = const SearchPagePlaceholder();
            break;
          case '/lane-maps':
          case '/shell/maps':
            page = LaneMapsTabPlaceholderScreen(
              scrollController: scrollController,
            );
            break;
          case '/passes':
          case '/shell/passes':
            page = PassesTabPlaceholderScreen(
              scrollController: scrollController,
            );
            break;
          case '/chat':
          case '/shell/chat':
            page = ChatTabPlaceholderScreen(scrollController: scrollController);
            break;
          case '/dev/heylane-tokens':
            page = const DebugDesignSystemScreen();
            break;

          // Full-screen flows: Pushed to root so the tab bar is completely hidden
          case '/chat/thread':
            return MaterialPageRoute(
              settings: settings,
              fullscreenDialog: true,
              builder: (ctx) => const ChatThreadPagePlaceholder(),
            );
          case '/pass/counter':
            return MaterialPageRoute(
              settings: settings,
              fullscreenDialog: true,
              builder: (ctx) => const PassAtCounterPagePlaceholder(),
            );

          case '/':
          default:
            switch (tab) {
              case HeyLaneTab.home:
                page = HomeTabPlaceholderScreen(
                  scrollController: scrollController,
                );
                break;
              case HeyLaneTab.laneMaps:
                page = LaneMapsTabPlaceholderScreen(
                  scrollController: scrollController,
                );
                break;
              case HeyLaneTab.chat:
                page = ChatTabPlaceholderScreen(
                  scrollController: scrollController,
                );
                break;
              case HeyLaneTab.passes:
                page = PassesTabPlaceholderScreen(
                  scrollController: scrollController,
                );
                break;
            }
        }

        return MaterialPageRoute(settings: settings, builder: (_) => page);
      },
    );
  }
}
