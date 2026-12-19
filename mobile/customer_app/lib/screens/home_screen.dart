import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/screens/category/cafe_location_sheet.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_ordering_screen.dart';

import 'package:scanloyal_customer/screens/my_bookings_screen.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
// ignore: deprecated_member_use
import 'package:flutter/cupertino.dart' show CupertinoPageRoute;
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/widgets/heylane_states.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/screens/category/category_directory_screen.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:scanloyal_customer/screens/passes/coupons_and_rewards_screens.dart';
import 'package:scanloyal_customer/screens/profile/saved_places_screen.dart';
import 'package:scanloyal_customer/screens/home_activity_section.dart';
import 'package:scanloyal_customer/screens/home_lane_rewards.dart';
import 'package:scanloyal_customer/screens/home_nearby_section.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_controller.dart';
import 'package:scanloyal_customer/screens/notifications_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// HeyLane Home Screen (07-home-with-booking.png & 07b-home-no-booking.png)
/// Exact section order:
/// 1. Header with back, location, and profile controls.
/// 2. Greeting based on the current time and area.
/// 3. Search Entry (fake field opening /search)
/// 4. Category tiles, home banners and Quick Actions.
/// 5. Recent bookings, orders, and visits.
/// 6. Around You.
/// 7. Lane Rewards.
/// 8. From Your Circle.
class HomeScreen extends ConsumerStatefulWidget {
  final ScrollController scrollController;
  final bool hasUpcomingBooking;
  final bool isLoading;
  final bool isOffline;
  final String? errorMessage;
  final VoidCallback? onRetry;
  final String? customerName;
  final List<CustomerCoupon> coupons;
  final List<CustomerReward> rewards;
  final List<RecentVisit> recentVisits;

  const HomeScreen({
    super.key,
    required this.scrollController,
    this.hasUpcomingBooking = false,
    this.isLoading = false,
    this.isOffline = false,
    this.errorMessage,
    this.onRetry,
    this.customerName,
    this.coupons = const [],
    this.rewards = const [],
    this.recentVisits = const [],
  });

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen>
    with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      ref.invalidate(categoryBannersProvider('home'));
      if (!ref.read(userLocationProvider).loading) {
        ref
            .read(userLocationProvider.notifier)
            .locate(requestPermission: false);
      }
    }
  }

  String _getGreeting() {
    final hour = DateTime.now().hour;
    if (hour < 12) return context.tr('Good morning');
    if (hour < 17) return context.tr('Good afternoon');
    return context.tr('Good evening');
  }

  String _firstName(String fullName) {
    final parts = fullName.trim().split(RegExp(r'\s+'));
    return parts.isNotEmpty ? parts.first : fullName;
  }

  @override
  Widget build(BuildContext context) {
    final horizontalPadding = ResponsiveLayout.sidePadding(
      MediaQuery.sizeOf(context).width,
    );
    return Scaffold(
      backgroundColor: context.heyLane.background,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            if (widget.isOffline) HeyLaneOfflineBanner(onRetry: widget.onRetry),
            if (!widget.isOffline && widget.errorMessage != null)
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 8,
                ),
                color: HeyLaneColors.goldTint,
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        context.tr(
                          'Could not update your account. Please try again.',
                        ),
                      ),
                    ),
                    TextButton(
                      onPressed: widget.onRetry,
                      child: Text(context.tr('Retry')),
                    ),
                  ],
                ),
              ),
            Expanded(
              child: ResponsiveContent(
                child: RefreshIndicator(
                  color: HeyLaneColors.emerald,
                  onRefresh: () async {
                    widget.onRetry?.call();
                    ref.invalidate(categoryBannersProvider('home'));
                    ref.invalidate(hotelBookingsProvider);
                    ref.invalidate(recentCafeOrdersProvider);
                    ref.invalidate(salonBookingsProvider);
                  },
                  child: CustomScrollView(
                    key: const PageStorageKey('home-feed'),
                    controller: widget.scrollController,
                    physics: const AlwaysScrollableScrollPhysics(
                      parent: BouncingScrollPhysics(),
                    ),
                    slivers: [
                      SliverPadding(
                        padding: EdgeInsets.fromLTRB(
                          horizontalPadding,
                          12,
                          horizontalPadding,
                          6,
                        ),
                        sliver: SliverList.list(
                          children: [
                            Consumer(
                              builder: (context, ref, _) =>
                                  _buildHeader(context, ref),
                            ),
                            const SizedBox(height: 20),
                            Consumer(
                              builder: (_, ref, _) => _buildGreeting(ref),
                            ),
                          ],
                        ),
                      ),
                      PinnedHeaderSliver(
                        child: ColoredBox(
                          color: context.heyLane.background,
                          child: Padding(
                            padding: EdgeInsets.symmetric(
                              horizontal: horizontalPadding,
                              vertical: 9,
                            ),
                            child: _buildSearchEntry(context),
                          ),
                        ),
                      ),
                      SliverPadding(
                        padding: EdgeInsets.symmetric(
                          horizontal: horizontalPadding,
                        ),
                        sliver: SliverList.list(
                          children: [
                            const SizedBox(height: 10),
                            _buildCategoryGrid(context),
                            Consumer(
                              builder: (_, ref, _) => _buildHomeBanners(ref),
                            ),
                            const SizedBox(height: 16),
                            _buildQuickActions(),
                            const SizedBox(height: 16),
                            Consumer(
                              builder: (_, ref, _) =>
                                  _buildActivitySection(ref),
                            ),
                            const SizedBox(height: 14),
                            HomeNearbySection(
                              onViewMap: () => AppShellController.selectTab(
                                HeyLaneTab.laneMaps,
                                focusLocation:
                                    ref.read(userLocationProvider).location !=
                                    null,
                              ),
                            ),
                            const SizedBox(height: 16),
                            HomeLaneRewards(
                              onTap: () => AppShellController.selectTab(
                                HeyLaneTab.passes,
                              ),
                            ),
                            const SizedBox(height: HeyLaneSpacing.sectionGap),
                            Builder(builder: _buildFromYourCircleSection),
                            SizedBox(
                              height: TabContentViewport.bottomGap(
                                context,
                                HeyLaneSpacing.contentBottomPadding,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _showAreaPicker(BuildContext context) async {
    final selected = await showCafeLocationSheet(
      context,
      title: context.tr('Your location'),
      openInLaneMaps: true,
    );
    if (mounted && selected == true) {
      AppShellController.selectTab(HeyLaneTab.laneMaps, focusLocation: true);
    }
  }

  Widget _buildHeader(BuildContext context, WidgetRef ref) {
    final (label, locating, manual, approximate, fresh) = ref.watch(
      userLocationProvider.select(
        (state) => (
          state.location?.label,
          state.loading,
          state.location?.isManual == true,
          state.location?.approximate == true,
          state.fresh,
        ),
      ),
    );
    final locationLabel =
        label ??
        (locating
            ? context.tr('Finding your area...')
            : context.tr('Choose your location'));
    final locationNote = label == null || manual
        ? null
        : locating
        ? context.tr('Updating location…')
        : !fresh
        ? context.tr('Last used location')
        : approximate && label != 'Approximate location'
        ? context.tr('Approximate location')
        : null;
    final ink = context.heyLane.adaptive(
      const Color(0xFF062F2B),
      HeyLaneAppearance.darkText,
    );
    final green = context.heyLane.adaptive(
      const Color(0xFF006B57),
      HeyLaneAppearance.darkAccent,
    );

    return Row(
      children: [
        Expanded(
          child: _HomeNavbarPill(
            height: locationNote == null
                ? 48
                : (MediaQuery.textScalerOf(context).scale(26) + 8).clamp(
                    48.0,
                    double.infinity,
                  ),
            child: InkWell(
              onTap: () => _showAreaPicker(context),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: Row(
                  children: [
                    Icon(Icons.location_on_outlined, size: 19, color: green),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            locationLabel,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 13,
                              height: 1.1,
                              fontWeight: FontWeight.w600,
                              color: ink,
                            ),
                          ),
                          if (locationNote != null)
                            Flexible(
                              child: Text(
                                locationNote,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 11,
                                  height: 1.1,
                                  color: green,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 4),
                    Icon(
                      Icons.keyboard_arrow_down_rounded,
                      size: 20,
                      color: green,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        const SizedBox(width: 8),
        _HomeNavbarPill(
          width: 48,
          child: Consumer(
            builder: (context, ref, _) {
              final unread = ref.watch(
                notificationsControllerProvider.select(
                  (snap) =>
                      snap.value?.items.where((n) => !n.isRead).length ?? 0,
                ),
              );
              return Stack(
                alignment: Alignment.center,
                children: [
                  IconButton(
                    tooltip: context.tr('Notifications'),
                    onPressed: () =>
                        Navigator.of(context, rootNavigator: true).push(
                          MaterialPageRoute(
                            builder: (_) => const NotificationsScreen(),
                          ),
                        ),
                    icon: Icon(
                      Icons.notifications_none_rounded,
                      size: 22,
                      color: ink,
                    ),
                  ),
                  if (unread > 0)
                    Positioned(
                      right: 8,
                      top: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 5,
                          vertical: 1,
                        ),
                        decoration: BoxDecoration(
                          color: const Color(0xFFE11D48),
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          unread > 99 ? '99+' : '$unread',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 9.5,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                ],
              );
            },
          ),
        ),
        const SizedBox(width: 8),
        Material(
          type: MaterialType.transparency,
          shape: const CircleBorder(),
          clipBehavior: Clip.antiAlias,
          child: IconButton(
            tooltip: context.tr('Profile'),
            iconSize: 48,
            padding: EdgeInsets.zero,
            constraints: const BoxConstraints.tightFor(width: 48, height: 48),
            onPressed: () => AppShellController.pushNamed(context, '/profile'),
            icon: CurrentUserAvatar(size: 48, fallbackName: context.tr('User')),
          ),
        ),
      ],
    );
  }

  // 2. Greeting
  Widget _buildGreeting(WidgetRef ref) {
    final area =
        ref.watch(
          userLocationProvider.select((state) => state.location?.shortLabel),
        ) ??
        '';
    final name = widget.customerName != null && widget.customerName!.isNotEmpty
        ? _firstName(widget.customerName!)
        : '';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          name.isNotEmpty ? '${_getGreeting()}, $name' : _getGreeting(),
          style: HeyLaneType.title1(color: context.heyLane.text),
        ),
        const SizedBox(height: 4),
        Text(
          area.isNotEmpty
              ? context.tr("Discover places around {0}.", {'0': area})
              : context.tr('Discover your next favourite local place.'),
          style: HeyLaneType.body(color: context.heyLane.muted),
        ),
      ],
    );
  }

  // 3. Search Entry + Pill QR Scan Button
  Widget _buildSearchEntry(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () => AppShellController.pushNamed(context, '/search'),
            child: Container(
              height: 52,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              decoration: BoxDecoration(
                color: context.heyLane.surface,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: context.heyLane.border),
              ),
              child: Row(
                children: [
                  HeyLaneIcon(
                    HeyLaneIconName.uiSearch,
                    size: 20,
                    color: context.heyLane.muted,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      context.tr('Try "filter coffee" or a place'),
                      style: HeyLaneType.body(color: context.heyLane.subtle),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(width: 10),
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => TableMenuOrderingScreen.open(context, ref),
          child: Container(
            height: 52,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            decoration: BoxDecoration(
              color: HeyLaneColors.emerald,
              borderRadius: BorderRadius.circular(999),
              boxShadow: [
                BoxShadow(
                  color: HeyLaneColors.emerald.withValues(alpha: 0.25),
                  blurRadius: 10,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.qr_code_scanner_rounded,
                  color: Colors.white,
                  size: 20,
                ),
                const SizedBox(width: 6),
                Text(
                  context.tr('Scan'),
                  style: const TextStyle(
                    fontFamily: 'Geist',
                    fontSize: 13.5,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  List<_CategoryItem> get _categories => [
    _CategoryItem(
      name: context.tr('Café'),
      icon: HeyLaneIconName.catCafe,
      categoryKey: 'cafe',
      directoryTitle: context.tr('Cafés'),
    ),
    _CategoryItem(
      name: context.tr('Restaurant'),
      icon: HeyLaneIconName.catRestaurant,
      categoryKey: 'restaurant',
      directoryTitle: context.tr('Restaurants'),
    ),
    _CategoryItem(
      name: context.tr('Stay'),
      icon: HeyLaneIconName.catStay,
      categoryKey: 'stay',
      directoryTitle: context.tr('Stays'),
    ),
    _CategoryItem(
      name: context.tr('Salon'),
      icon: HeyLaneIconName.catSalon,
      categoryKey: 'salon',
      directoryTitle: context.tr('Salons'),
    ),
    _CategoryItem(
      name: context.tr('Grocery'),
      icon: HeyLaneIconName.catGrocery,
      categoryKey: 'grocery',
    ),
    _CategoryItem(
      name: context.tr('Pharmacies'),
      icon: HeyLaneIconName.catPharmacy,
      categoryKey: 'pharmacy',
    ),
    _CategoryItem(
      name: context.tr('Clinics'),
      icon: HeyLaneIconName.catClinic,
      categoryKey: 'clinic',
    ),
    _CategoryItem(
      name: context.tr('Rides'),
      icon: HeyLaneIconName.catRide,
      categoryKey: 'ride',
    ),
  ];

  void _openCategory(_CategoryItem item) {
    final title = item.directoryTitle;
    if (title == null) return;
    Navigator.of(context).push<void>(
      MaterialPageRoute(
        builder: (_) => CategoryDirectoryScreen(
          categoryTitle: title,
          categoryIcon: item.icon,
          categoryKey: item.categoryKey,
        ),
      ),
    );
  }

  Widget _buildCategoryGrid(BuildContext context) {
    final appearance = context.heyLane;
    final categories = _categories;
    final scaler = MediaQuery.textScalerOf(context);
    return LayoutBuilder(
      builder: (context, constraints) {
        const gap = 8.0;
        final columns = ResponsiveLayout.columns(
          constraints,
          minItemWidth: scaler.scale(14) > 20 ? 96 : 64,
          gap: gap,
          maxColumns: 4,
        );
        final tileWidth =
            (constraints.maxWidth - gap * (columns - 1)) / columns;
        return Wrap(
          spacing: gap,
          runSpacing: 8,
          children: categories.map((item) {
            final enabled = item.directoryTitle != null;
            return SizedBox(
              width: tileWidth,
              child: Semantics(
                button: true,
                enabled: enabled,
                label: enabled
                    ? item.name
                    : '${item.name}, ${context.tr('Coming soon')}',
                excludeSemantics: true,
                child: InkWell(
                  borderRadius: HeyLaneRadius.borderL,
                  onTap: enabled ? () => _openCategory(item) : null,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Container(
                        width: 64,
                        height: 57,
                        decoration: BoxDecoration(
                          color: enabled
                              ? appearance.surface
                              : appearance.surfaceMuted,
                          borderRadius: HeyLaneRadius.borderL,
                          border: Border.all(color: appearance.border),
                        ),
                        alignment: Alignment.center,
                        child: HeyLaneIcon(
                          item.icon,
                          size: 26,
                          color: enabled ? null : appearance.muted,
                        ),
                      ),
                      const SizedBox(height: 3),
                      SizedBox(
                        width: double.infinity,
                        height: scaler.scale(18),
                        child: Center(
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            alignment: Alignment.center,
                            child: Text(
                              item.name,
                              maxLines: 1,
                              textAlign: TextAlign.center,
                              style: HeyLaneType.label(
                                color: enabled
                                    ? appearance.text
                                    : appearance.secondaryText,
                              ).copyWith(fontSize: 12.5, letterSpacing: -0.15),
                            ),
                          ),
                        ),
                      ),
                      if (!enabled)
                        SizedBox(
                          width: double.infinity,
                          child: Center(
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              alignment: Alignment.center,
                              child: Text(
                                context.tr('Coming soon'),
                                maxLines: 1,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w600,
                                  color: appearance.muted,
                                ),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            );
          }).toList(),
        );
      },
    );
  }

  Widget _buildHomeBanners(WidgetRef ref) {
    final slides = ref.watch(categoryBannersProvider('home')).value ?? const [];
    if (slides.isEmpty) return const SizedBox.shrink();

    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: CategoryBannerCarousel(
        images: slides,
        aspectRatio: 2.3,
        pauseOutsideViewport: true,
        slideBuilder: (context, slide) {
          final destination = _categories
              .where((item) => item.directoryTitle != null)
              .where((item) => item.categoryKey == slide.ctaDestination)
              .firstOrNull;
          final label = slide.ctaLabel?.trim() ?? '';
          return _HomeBannerSlide(
            slide: slide,
            onPressed: destination == null || label.isEmpty
                ? null
                : () => _openCategory(destination),
          );
        },
      ),
    );
  }

  Widget _buildQuickActions() {
    final appearance = context.heyLane;
    final actions = <(String, IconData, VoidCallback)>[
      (
        context.tr('Book a Stay'),
        Icons.calendar_month_outlined,
        _openBookingHistory,
      ),
      (
        context.tr('My Rewards'),
        Icons.card_giftcard_outlined,
        () => Navigator.of(context, rootNavigator: true).push<void>(
          MaterialPageRoute(
            builder: (_) => MyRewardsScreen(
              rewards: widget.rewards,
              coupons: widget.coupons,
            ),
          ),
        ),
      ),
      (
        context.tr('Saved Places'),
        Icons.bookmark_border_rounded,
        () => Navigator.of(context).push<void>(
          MaterialPageRoute(builder: (_) => const SavedPlacesScreen()),
        ),
      ),
      (
        context.tr('Offers'),
        Icons.local_offer_outlined,
        () => Navigator.of(context).push<void>(
          MaterialPageRoute(
            builder: (_) => AllCouponsScreen(coupons: widget.coupons),
          ),
        ),
      ),
    ];
    return Column(
      key: const ValueKey('home-quick-actions'),
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          context.tr('Quick Actions'),
          style: HeyLaneType.title2(color: appearance.text),
        ),
        const SizedBox(height: 8),
        LayoutBuilder(
          builder: (context, constraints) {
            final labelSize = MediaQuery.textScalerOf(context).scale(14);
            final columns = constraints.maxWidth >= labelSize * 18 ? 4 : 2;
            return Column(
              children: [
                for (
                  var start = 0;
                  start < actions.length;
                  start += columns
                ) ...[
                  if (start > 0) const SizedBox(height: 8),
                  IntrinsicHeight(
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        for (
                          var index = start;
                          index < start + columns;
                          index++
                        ) ...[
                          if (index > start) const SizedBox(width: 8),
                          Expanded(
                            child: _HomeQuickAction(
                              label: actions[index].$1,
                              icon: actions[index].$2,
                              onTap: actions[index].$3,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              ],
            );
          },
        ),
      ],
    );
  }

  void _openBookingHistory({String? focusedActivityId}) {
    final stay = _categories.firstWhere((item) => item.categoryKey == 'stay');
    Navigator.of(context, rootNavigator: true).push<void>(
      CupertinoPageRoute(
        builder: (_) => MyBookingsScreen(
          showAllFirst: true,
          visits: widget.recentVisits,
          focusedActivityId: focusedActivityId,
          stayFinder: (_) => CategoryDirectoryScreen(
            categoryTitle: stay.directoryTitle!,
            categoryIcon: stay.icon,
            categoryKey: stay.categoryKey,
          ),
        ),
      ),
    );
  }

  Widget _buildActivitySection(WidgetRef ref) {
    final bookings = ref.watch(recentBookingsStreamProvider);
    final activity = mergeCustomerActivity(
      bookings.value ?? const [],
      widget.recentVisits,
    );
    final places = activity.isEmpty
        ? const <NearbyBranch>[]
        : ref.watch(
                nearbyControllerProvider.select(
                  (value) => value.value?.branches,
                ),
              ) ??
              const [];
    return HomeActivitySection(
      activity: activity,
      places: places,
      isLoading: widget.isLoading || bookings.isLoading,
      onViewAll: _openBookingHistory,
      onViewActivity: (item) =>
          _openBookingHistory(focusedActivityId: item['id']?.toString()),
    );
  }

  // 8. From Your Circle
  Widget _buildFromYourCircleSection(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(
              context.tr('From your circle'),
              style: HeyLaneType.title3(color: context.heyLane.text),
            ),
            HeyLaneButton.text(
              label: context.tr('Lane Vibes'),
              onPressed: () => AppShellController.pushNamed(context, '/vibes'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          decoration: HeyLaneElevation.cardDecoration(
            context,
            borderRadius: HeyLaneRadius.borderL,
          ),
          child: Center(
            child: Column(
              children: [
                HeyLaneIcon(
                  HeyLaneIconName.uiCircle,
                  size: 36,
                  color: context.heyLane.adaptive(
                    HeyLaneColors.track,
                    HeyLaneAppearance.darkMuted,
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  context.tr('No vibes yet'),
                  style: HeyLaneType.label(color: context.heyLane.text),
                ),
                const SizedBox(height: 4),
                Text(
                  context.tr(
                    'Connect with contacts to see recommendations from your circle.',
                  ),
                  style: HeyLaneType.caption(color: context.heyLane.muted),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 16),
                HeyLaneButton.secondary(
                  label: context.tr('Explore Vibes'),
                  onPressed: () =>
                      AppShellController.pushNamed(context, '/vibes'),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class _HomeNavbarPill extends StatelessWidget {
  const _HomeNavbarPill({required this.child, this.width, this.height = 48});

  final Widget child;
  final double? width;
  final double height;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(28);

    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: radius,
        boxShadow: const [
          BoxShadow(
            color: Color(0x12062F2B),
            blurRadius: 16,
            offset: Offset(0, 5),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: radius,
        child: Material(
          color: Colors.transparent,
          shape: RoundedRectangleBorder(
            borderRadius: radius,
            side: BorderSide(
              color: context.heyLane.glassPillBorder,
              width: 1.2,
            ),
          ),
          child: Ink(
            width: width,
            height: height,
            decoration: BoxDecoration(
              borderRadius: radius,
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: context.heyLane.glassPillColors,
              ),
            ),
            child: child,
          ),
        ),
      ),
    );
  }
}

class _CategoryItem {
  const _CategoryItem({
    required this.name,
    required this.icon,
    required this.categoryKey,
    this.directoryTitle,
  });

  final String name;
  final HeyLaneIconName icon;
  final String categoryKey;
  final String? directoryTitle;
}

class _HomeQuickAction extends StatelessWidget {
  const _HomeQuickAction({
    required this.label,
    required this.icon,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final appearance = context.heyLane;
    return Material(
      color: appearance.adaptive(
        const Color(0xFFE7F3E9),
        HeyLaneAppearance.darkRaised,
      ),
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 84),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 10),
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(icon, size: 26, color: appearance.accent),
                  const SizedBox(height: 2),
                  Text(
                    label,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 14,
                      height: 1.15,
                      fontWeight: FontWeight.w700,
                      color: appearance.text,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _HomeBannerSlide extends StatelessWidget {
  const _HomeBannerSlide({required this.slide, required this.onPressed});

  final CategoryBannerImage slide;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    const green = Color(0xFF064C37);
    final headline = slide.headline?.trim() ?? '';
    final subtitle = slide.subtitle?.trim() ?? '';
    final hasText =
        headline.isNotEmpty || subtitle.isNotEmpty || onPressed != null;
    final starterCafe =
        Uri.tryParse(
          slide.url,
        )?.path.endsWith('/category-banner-images/cafe-1.jpg') ==
        true;
    final useCafeCrop = starterCafe && hasText;
    final image = HeyLaneNetworkImage(
      url: slide.url,
      fit: BoxFit.cover,
      alignment: useCafeCrop ? Alignment.centerRight : Alignment.center,
      fallback: const ColoredBox(color: green),
      semanticLabel: hasText ? null : slide.alt,
    );
    return LayoutBuilder(
      builder: (context, constraints) {
        return ColoredBox(
          color: green,
          child: Stack(
            fit: StackFit.expand,
            children: [
              if (useCafeCrop)
                Align(
                  alignment: Alignment.centerRight,
                  child: SizedBox(
                    width: constraints.maxWidth * .62,
                    height: constraints.maxHeight,
                    child: image,
                  ),
                )
              else
                image,
              if (hasText) ...[
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [green, green, Color(0x00064C37)],
                      stops: [0, .42, .8],
                    ),
                  ),
                ),
                Align(
                  alignment: Alignment.centerLeft,
                  child: SizedBox(
                    width: constraints.maxWidth * .58,
                    height: constraints.maxHeight,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 8,
                      ),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        alignment: Alignment.centerLeft,
                        child: SizedBox(
                          width: (constraints.maxWidth * .58 - 24)
                              .clamp(0, double.infinity)
                              .toDouble(),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              if (headline.isNotEmpty)
                                Text(
                                  headline,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 19,
                                    fontWeight: FontWeight.w800,
                                    height: 1.06,
                                  ),
                                ),
                              if (subtitle.isNotEmpty) ...[
                                const SizedBox(height: 4),
                                Text(
                                  subtitle,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 11,
                                    height: 1.14,
                                  ),
                                ),
                              ],
                              if (onPressed != null) ...[
                                const SizedBox(height: 6),
                                FilledButton(
                                  onPressed: onPressed,
                                  style: FilledButton.styleFrom(
                                    backgroundColor: Colors.white,
                                    foregroundColor: green,
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                    ),
                                    minimumSize: const Size(0, 32),
                                    tapTargetSize:
                                        MaterialTapTargetSize.shrinkWrap,
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Flexible(
                                        child: Text(
                                          slide.ctaLabel!.trim(),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 5),
                                      const Icon(Icons.arrow_forward, size: 14),
                                    ],
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ],
          ),
        );
      },
    );
  }
}
