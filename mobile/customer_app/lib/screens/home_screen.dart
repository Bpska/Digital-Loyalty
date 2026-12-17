import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/screens/category/cafe_location_sheet.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_ordering_screen.dart';
import 'dart:ui' show ImageFilter;

import 'package:scanloyal_customer/screens/my_bookings_screen.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
// ignore: deprecated_member_use
import 'package:flutter/cupertino.dart' show CupertinoPageRoute;
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_chip.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/widgets/heylane_progress_and_badges.dart';
import 'package:scanloyal_customer/widgets/heylane_states.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/screens/category/category_directory_screen.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_controller.dart';
import 'package:scanloyal_customer/screens/notifications_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// HeyLane Home Screen (07-home-with-booking.png & 07b-home-no-booking.png)
/// Exact section order:
/// 1. Header with back, location, and profile controls.
/// 2. Greeting based on the current time and area.
/// 3. Search Entry (fake field opening /search)
/// 4. Category Tiles (2 rows × 4 columns, 64px white squares, Rides night+SOON)
/// 5. Upcoming (CONDITIONAL — only when real booking exists, no placeholders)
/// 6. Your Points & Passes ("Closest to a pass" + 2 compact rows)
/// 7. Around You (small map preview 180px tall + tappable strip)
/// 8. From Your Circle (horizontal scroll of photo vibe cards)
class HomeScreen extends ConsumerStatefulWidget {
  final ScrollController scrollController;
  final bool hasUpcomingBooking;
  final bool isLoading;
  final bool isOffline;
  final String? errorMessage;
  final VoidCallback? onRetry;
  final String? customerName;
  final List<LoyaltyWallet> wallets;

  const HomeScreen({
    super.key,
    required this.scrollController,
    this.hasUpcomingBooking = false,
    this.isLoading = false,
    this.isOffline = false,
    this.errorMessage,
    this.onRetry,
    this.customerName,
    this.wallets = const [],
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
    if (state == AppLifecycleState.resumed &&
        !ref.read(userLocationProvider).loading) {
      ref.read(userLocationProvider.notifier).locate(requestPermission: false);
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
    ref.watch(userLocationProvider);
    if (widget.isLoading) {
      return _buildLoadingSkeleton();
    }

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
                        context.tr('Could not update your account. Please try again.'),
                      ),
                    ),
                    TextButton(
                      onPressed: widget.onRetry,
                      child:  Text(context.tr('Retry')),
                    ),
                  ],
                ),
              ),
            Expanded(
              child: RefreshIndicator(
                color: HeyLaneColors.emerald,
                onRefresh: () async {
                  widget.onRetry?.call();
                  ref.invalidate(hotelBookingsProvider);
                  ref.invalidate(cafeOrdersProvider);
                  ref.invalidate(salonBookingsProvider);
                },
                child: ListView(
                  controller: widget.scrollController,
                  physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
                  padding: const EdgeInsets.symmetric(
                    horizontal: HeyLaneSpacing.screenMargin,
                  ),
                  children: [
                  const SizedBox(height: 12),

                  // 1. HEADER
                  _buildHeader(context),

                  const SizedBox(height: 20),

                  // 2. GREETING
                  _buildGreeting(),

                  const SizedBox(height: 16),

                  // 3. SEARCH ENTRY
                  _buildSearchEntry(context),

                  const SizedBox(height: 24),

                  // 4. CATEGORY TILES (2 rows × 4 columns)
                  _buildCategoryGrid(context),

                  // 5. UPCOMING / ACTIVE BOOKINGS & ORDERS (only shown when uncompleted bookings exist)
                  _buildUpcomingSection(context),

                  const SizedBox(height: HeyLaneSpacing.sectionGap),

                  // 6. YOUR POINTS & PASSES
                  _buildPointsAndPassesSection(context),

                  const SizedBox(height: HeyLaneSpacing.sectionGap),

                  // 7. AROUND YOU
                  _buildAroundYouSection(context),

                  const SizedBox(height: HeyLaneSpacing.sectionGap),

                  // 8. FROM YOUR CIRCLE
                  _buildFromYourCircleSection(context),

                  // 128px content bottom padding so items clear floating tab bar
                  const SizedBox(height: HeyLaneSpacing.contentBottomPadding),
                ],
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

  Widget _buildHeader(BuildContext context) {
    final location = ref.watch(userLocationProvider);
    final locationLabel =
        location.location?.label ??
        (location.loading
            ? context.tr('Finding your area...')
            : context.tr('Choose your location'));
    final ink = context.heyLane.adaptive(const Color(0xFF062F2B), HeyLaneAppearance.darkText);
    final green = context.heyLane.adaptive(const Color(0xFF006B57), HeyLaneAppearance.darkAccent);

    return Row(
      children: [
        Expanded(
          child: _HomeNavbarPill(
            child: InkWell(
              onTap: () => _showAreaPicker(context),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: Row(
                  children: [
                    Icon(
                      Icons.location_on_outlined,
                      size: 19,
                      color: green,
                    ),
                    const SizedBox(width: 7),
                    Expanded(
                      child: Text(
                        locationLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          color: ink,
                        ),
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
                  (snap) => snap.value?.items.where((n) => !n.isRead).length ?? 0,
                ),
              );
              return Stack(
                alignment: Alignment.center,
                children: [
                  IconButton(
                    tooltip: context.tr('Notifications'),
                    onPressed: () => Navigator.of(context, rootNavigator: true).push(
                      MaterialPageRoute(builder: (_) => const NotificationsScreen()),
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
                        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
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
        _HomeNavbarPill(
          width: 48,
          child: IconButton(
            tooltip: context.tr('Profile'),
            onPressed: () => AppShellController.pushNamed(context, '/profile'),
            icon: CurrentUserAvatar(size: 30, fallbackName: context.tr('User')),
          ),
        ),
      ],
    );
  }

  // 2. Greeting
  Widget _buildGreeting() {
    final area = ref.watch(userLocationProvider).location?.shortLabel ?? '';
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

  // 4. Category Tiles (2 rows × 4 columns, 64px white squares)
  Widget _buildCategoryGrid(BuildContext context) {
    final categories = [
      _CategoryItem(
        name: context.tr('Cafés'),
        icon: HeyLaneIconName.catCafe,
        categoryKey: 'cafe',
      ),
      _CategoryItem(
        name: context.tr('Restaurants'),
        icon: HeyLaneIconName.catRestaurant,
        categoryKey: 'restaurant',
      ),
      _CategoryItem(
        name: context.tr('Stays'),
        icon: HeyLaneIconName.catStay,
        categoryKey: 'stay',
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
        name: context.tr('Salons'),
        icon: HeyLaneIconName.catSalon,
        categoryKey: 'salon',
      ),
      _CategoryItem(
        name: context.tr('Rides'),
        icon: HeyLaneIconName.catRide,
        categoryKey: 'ride',
        isRides: true,
      ),
    ];

    return LayoutBuilder(
      builder: (context, constraints) {
        // Calculate item width across 4 columns with spacing
        const int crossAxisCount = 4;
        const double crossAxisSpacing = 10;
        final double itemWidth =
            (constraints.maxWidth - (crossAxisCount - 1) * crossAxisSpacing) /
            crossAxisCount;
        // Total expected height: 64 (tile) + 4 (spacing) + 24 (label) + 12 (flex safety margin for Android text scaling)
        const double itemHeight = 104.0;
        final double childAspectRatio = (itemWidth / itemHeight).clamp(
          0.50,
          0.90,
        );

        return GridView.builder(
          physics: const NeverScrollableScrollPhysics(),
          shrinkWrap: true,
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: crossAxisCount,
            mainAxisSpacing: 14,
            crossAxisSpacing: crossAxisSpacing,
            childAspectRatio: childAspectRatio,
          ),
          itemCount: categories.length,
          itemBuilder: (context, index) {
            final item = categories[index];

            return GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () {
                if (item.isRides) {
                  AppShellController.pushNamed(context, '/rides');
                } else {
                  // Push Category Directory Screen showing all registered businesses in this category
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => CategoryDirectoryScreen(
                        categoryTitle: item.name,
                        categoryIcon: item.icon,
                        categoryKey: item.categoryKey,
                      ),
                    ),
                  );
                }
              },
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Stack(
                    clipBehavior: Clip.none,
                    children: [
                      Container(
                        width: 64,
                        height: 64,
                        decoration: BoxDecoration(
                          color: item.isRides
                              ? HeyLaneColors.night
                              : context.heyLane.surface,
                          borderRadius: HeyLaneRadius.borderL,
                          border: Border.all(
                            color: item.isRides
                                ? HeyLaneColors.night
                                : context.heyLane.border,
                          ),
                        ),
                        alignment: Alignment.center,
                        child: HeyLaneIcon(
                          item.icon,
                          size: 28,
                          color: item.isRides ? HeyLaneColors.white : null,
                        ),
                      ),
                      if (item.isRides)
                        const Positioned(
                          top: -6,
                          right: -6,
                          child: HeyLaneSoonBadge(),
                        ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Text(
                      item.name,
                      style: HeyLaneType.caption(color: context.heyLane.secondaryText),
                      maxLines: 1,
                      textAlign: TextAlign.center,
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  // 5. Upcoming (Conditional booking card)
  Widget _buildUpcomingSection(BuildContext context) {
    final activeBookings =
        ref.watch(bookingsStreamProvider(const ['pending', 'confirmed'])).asData?.value ??
            const <Map<String, dynamic>>[];
    if (activeBookings.isEmpty) {
      return const SizedBox.shrink();
    }
    final shown = activeBookings.take(3).toList();

    return Padding(
      padding: const EdgeInsets.only(top: HeyLaneSpacing.sectionGap),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                context.tr('Your Activity'),
                style: HeyLaneType.title3(color: context.heyLane.text),
              ),
              HeyLaneButton.text(
                label: context.tr('All bookings'),
                onPressed: () => Navigator.of(context, rootNavigator: true).push(
                  CupertinoPageRoute<void>(builder: (_) => const MyBookingsScreen()),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          ...shown.map((latest) {
            final type = (latest['type'] ?? 'booking').toString();
            final businessName = (latest['businessName'] ?? 'Partner').toString();
            final serviceName = (latest['serviceName'] ?? '').toString();
            final date = (latest['date'] ?? '').toString();
            final timeSlot = (latest['timeSlot'] ?? '').toString();
            final rawStatus = (latest['rawStatus'] ?? latest['status'] ?? 'Confirmed').toString();
            final typeLabel = switch (type) {
              'hotel' => context.tr('Hotel Room'),
              'cafe' => context.tr('Café Order'),
              'salon' => context.tr('Salon Booking'),
              _ => context.tr('Booking'),
            };
            final subtitleParts = [
              if (serviceName.isNotEmpty) serviceName,
              if (date.isNotEmpty) date,
              if (timeSlot.isNotEmpty) timeSlot,
            ].join(' · ');

            return GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () => Navigator.of(context, rootNavigator: true).push(
                CupertinoPageRoute<void>(builder: (_) => const MyBookingsScreen()),
              ),
              child: Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      Color(0xFF115E46),
                      Color(0xFF0A3B2C),
                      Color(0xFF07281E),
                    ],
                  ),
                  borderRadius: HeyLaneRadius.borderL,
                  border: Border.all(color: const Color(0x4D34D399), width: 1),
                  boxShadow: const [
                    BoxShadow(
                      color: Color(0x2807281E),
                      blurRadius: 16,
                      offset: Offset(0, 8),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    Container(
                      width: 46,
                      height: 46,
                      decoration: BoxDecoration(
                        color: const Color(0x3334D399),
                        borderRadius: HeyLaneRadius.borderM,
                      ),
                      alignment: Alignment.center,
                      child: Icon(
                        type == 'hotel'
                            ? Icons.hotel_rounded
                            : type == 'cafe'
                                ? Icons.restaurant_rounded
                                : Icons.spa_rounded,
                        color: Colors.white,
                        size: 22,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '$typeLabel · ${rawStatus.toUpperCase()}',
                            style: HeyLaneType.caption(color: HeyLaneColors.openGreen)
                                .copyWith(fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            businessName,
                            style: HeyLaneType.title3(color: HeyLaneColors.textOnDark),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          if (subtitleParts.isNotEmpty) ...[
                            const SizedBox(height: 2),
                            Text(
                              subtitleParts,
                              style: HeyLaneType.caption(color: HeyLaneColors.textMutedOnDark),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ],
                      ),
                    ),
                    const Icon(Icons.chevron_right_rounded, color: Colors.white70),
                  ],
                ),
              ),
            );
          }),
        ],
      ),
    );
  }

  // 6. Your Points & Passes Section
  Widget _buildPointsAndPassesSection(BuildContext context) {
    final wallets = widget.wallets;
    if (wallets.isNotEmpty) {
      return _buildLivePointsAndPasses(context, wallets);
    }
    // Empty state when no wallets loaded
    return _buildEmptyPointsAndPasses(context);
  }

  Widget _buildEmptyPointsAndPasses(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(context.tr('Your points & passes'), style: HeyLaneType.title3(color: context.heyLane.text)),
            Text(
              context.tr('0 places'),
              style: HeyLaneType.caption(color: context.heyLane.muted),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          decoration: HeyLaneElevation.cardDecoration(context,
            borderRadius: HeyLaneRadius.borderL,
          ),
          child: Center(
            child: Column(
              children: [
                HeyLaneIcon(
                  HeyLaneIconName.tabPasses,
                  size: 36,
                  color: context.heyLane.adaptive(HeyLaneColors.track, HeyLaneAppearance.darkMuted),
                ),
                const SizedBox(height: 12),
                Text(
                  context.tr('No loyalty passes yet'),
                  style: HeyLaneType.label(color: context.heyLane.text),
                ),
                const SizedBox(height: 4),
                Text(
                  context.tr('Visit participating neighbourhood spots to start earning points.'),
                  style: HeyLaneType.caption(color: context.heyLane.muted),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 16),
                HeyLaneButton.secondary(
                  label: context.tr('Find places on map'),
                  onPressed: () =>
                      AppShellController.selectTab(HeyLaneTab.laneMaps),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildLivePointsAndPasses(
    BuildContext context,
    List<LoyaltyWallet> wallets,
  ) {
    // Sort by progress descending so the user sees their closest-to-pass wallet first
    final sorted = [...wallets]
      ..sort((a, b) {
        final pa = a.target > 0 ? a.points / a.target : 0.0;
        final pb = b.target > 0 ? b.points / b.target : 0.0;
        return pb.compareTo(pa);
      });
    final top = sorted.first;
    final rest = sorted.skip(1).take(2).toList();
    final progress = top.target > 0
        ? (top.points / top.target).clamp(0.0, 1.0)
        : 0.0;
    final toGo = top.target > top.points ? top.target - top.points : 0;
    final countLabel = wallets.length == 1
        ? context.tr('at 1 place')
        : context.tr("at {0} places", {'0': wallets.length});

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(context.tr('Your points & passes'), style: HeyLaneType.title3(color: context.heyLane.text)),
            Text(
              countLabel,
              style: HeyLaneType.caption(color: context.heyLane.muted),
            ),
          ],
        ),
        const SizedBox(height: 12),
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => AppShellController.selectTab(HeyLaneTab.passes),
          child: Container(
            padding: const EdgeInsets.all(18),
            decoration: HeyLaneElevation.cardDecoration(context,
              borderRadius: HeyLaneRadius.borderL,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(context.tr('CLOSEST TO A PASS'), style: HeyLaneType.overline(color: context.heyLane.muted)),
                const SizedBox(height: 12),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(
                        color: HeyLaneColors.night,
                        borderRadius: HeyLaneRadius.borderM,
                      ),
                      alignment: Alignment.center,
                      child: ClipRRect(
                        borderRadius: HeyLaneRadius.borderM,
                        child: HeyLaneNetworkImage(
                          url: top.logoUrl,
                          width: 48,
                          height: 48,
                          fit: BoxFit.contain,
                          semanticLabel: '${top.businessName} logo',
                          fallback: const HeyLaneIcon(HeyLaneIconName.catCafe,
                            size: 24, color: HeyLaneColors.gold),
                        ),
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(top.businessName, style: HeyLaneType.label(color: context.heyLane.text)),
                          Text(top.rewardTitle, style: HeyLaneType.caption(color: context.heyLane.muted)),
                        ],
                      ),
                    ),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.baseline,
                      textBaseline: TextBaseline.alphabetic,
                      children: [
                        Text(
                          '${top.points}',
                          style: HeyLaneType.title1(
                            color: context.heyLane.accent,
                          ),
                        ),
                        Text(
                          '/${top.target}',
                          style: HeyLaneType.caption(color: context.heyLane.subtle),
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                HeyLaneProgressBar(value: progress),
                const SizedBox(height: 8),
                if (toGo > 0)
                  RichText(
                    text: TextSpan(
                      style: HeyLaneType.caption(color: context.heyLane.muted),
                      children: [
                        TextSpan(
                          text: context.tr("{0} points to go. ", {'0': toGo}),
                          style: TextStyle(
                            fontWeight: FontWeight.w600,
                            color: context.heyLane.text,
                          ),
                        ),
                         TextSpan(
                          text: context.tr('Points build with every bill at this place.'),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ),
        if (rest.isNotEmpty) ...[
          const SizedBox(height: 12),
          Container(
            decoration: HeyLaneElevation.cardDecoration(context,
              borderRadius: HeyLaneRadius.borderL,
            ),
            child: Column(
              children: [
                for (int i = 0; i < rest.length; i++) ...[
                  if (i > 0)
                    Padding(
                      padding: EdgeInsets.symmetric(horizontal: 16),
                      child: Divider(height: 1, color: context.heyLane.border),
                    ),
                  _buildCompactPassRow(
                    context,
                    place: rest[i].businessName,
                    logoUrl: rest[i].logoUrl,
                    sub: context.tr("{0} / {1} points", {'0': rest[i].points, '1': rest[i].target}),
                    chip: rest[i].target > rest[i].points
                        ? context.tr("{0} to go", {'0': rest[i].target - rest[i].points})
                        : context.tr('Pass ready'),
                    isMember: rest[i].points >= rest[i].target,
                  ),
                ],
              ],
            ),
          ),
        ],

        const SizedBox(height: 8),
        Align(
          alignment: Alignment.centerLeft,
          child: HeyLaneButton.text(
            label: context.tr('View all points & passes >'),
            onPressed: () {
              AppShellController.selectTab(HeyLaneTab.passes);
            },
          ),
        ),
      ],
    );
  }

  Widget _buildCompactPassRow(
    BuildContext context, {
    required String place,
    required String sub,
    required String chip,
    required bool isMember,
    String? logoUrl,
  }) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => AppShellController.pushNamed(context, '/place'),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Row(
          children: [
            HeyLaneAvatar(name: place, size: 36, imageUrl: logoUrl),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(place, style: HeyLaneType.label(color: context.heyLane.text)),
                  Text(
                    sub,
                    style: HeyLaneType.caption(color: context.heyLane.muted),
                  ),
                ],
              ),
            ),
            if (isMember)
               HeyLaneStatusChip.member(label: context.tr('Member'))
            else
              HeyLaneStatusChip.preorder(label: chip),
          ],
        ),
      ),
    );
  }

  // 7. Around You
  Widget _buildAroundYouSection(BuildContext context) {
    final location = ref.watch(userLocationProvider);
    final nearby = ref.watch(nearbyControllerProvider);
    final count = nearby.maybeWhen(
      data: (snapshot) => snapshot.branches.length,
      orElse: () => 0,
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(context.tr('Around you'), style: HeyLaneType.title3(color: context.heyLane.text)),
        const SizedBox(height: 12),
        InkWell(
          onTap: () => location.location == null
              ? _showAreaPicker(context)
              : AppShellController.selectTab(
                  HeyLaneTab.laneMaps,
                  focusLocation: true,
                ),
          borderRadius: BorderRadius.circular(24),
          child: Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              color: HeyLaneColors.night,
              borderRadius: BorderRadius.circular(24),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(
                      Icons.explore_outlined,
                      color: HeyLaneColors.gold,
                      size: 32,
                    ),
                    const Spacer(),
                    const Icon(
                      Icons.arrow_forward_rounded,
                      color: HeyLaneColors.textOnDark,
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                Text(
                  location.location?.label ?? context.tr('Find your neighbourhood'),
                  style: HeyLaneType.title2(color: HeyLaneColors.textOnDark),
                ),
                const SizedBox(height: 7),
                Text(
                  location.location == null
                      ? context.tr('Use your location to explore places around you.')
                      : context.tr('Open Lane Maps to explore this area.'),
                  style: HeyLaneType.body(color: HeyLaneColors.textSoftOnDark),
                ),
                if (location.location != null && !location.fresh)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(
                      context.tr('Using your last known area'),
                      style: HeyLaneType.caption(
                        color: HeyLaneColors.textMutedOnDark,
                      ),
                    ),
                  ),
                if (location.location != null && nearby.hasValue) ...[
                  const SizedBox(height: 18),
                  Text(
                    count == 0
                        ? context.tr('No registered places found around this location yet.')
                        : context.tr("{0} registered places to explore", {'0': count}),
                    style: HeyLaneType.caption(
                      color: HeyLaneColors.textSoftOnDark,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }

  // 8. From Your Circle
  Widget _buildFromYourCircleSection(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(context.tr('From your circle'), style: HeyLaneType.title3(color: context.heyLane.text)),
            HeyLaneButton.text(
              label: context.tr('Lane Vibes'),
              onPressed: () => AppShellController.pushNamed(context, '/vibes'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          decoration: HeyLaneElevation.cardDecoration(context,
            borderRadius: HeyLaneRadius.borderL,
          ),
          child: Center(
            child: Column(
              children: [
                HeyLaneIcon(
                  HeyLaneIconName.uiCircle,
                  size: 36,
                  color: context.heyLane.adaptive(HeyLaneColors.track, HeyLaneAppearance.darkMuted),
                ),
                const SizedBox(height: 12),
                Text(
                  context.tr('No vibes yet'),
                  style: HeyLaneType.label(color: context.heyLane.text),
                ),
                const SizedBox(height: 4),
                Text(
                  context.tr('Connect with contacts to see recommendations from your circle.'),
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

  // Loading skeleton matching layout
  Widget _buildLoadingSkeleton() {
    return Scaffold(
      backgroundColor: context.heyLane.background,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(
            HeyLaneSpacing.screenMargin,
            12,
            HeyLaneSpacing.screenMargin,
            HeyLaneSpacing.screenMargin,
          ),
          children: const [
            Row(
              children: [
                HeyLaneSkeletonLoader(
                  width: 48,
                  height: 48,
                  borderRadius: HeyLaneRadius.borderFull,
                ),
                SizedBox(width: 10),
                Expanded(
                  child: HeyLaneSkeletonLoader(
                    width: double.infinity,
                    height: 48,
                    borderRadius: HeyLaneRadius.borderFull,
                  ),
                ),
                SizedBox(width: 10),
                HeyLaneSkeletonLoader(
                  width: 48,
                  height: 48,
                  borderRadius: HeyLaneRadius.borderFull,
                ),
              ],
            ),
            SizedBox(height: 24),
            HeyLaneSkeletonLoader(width: 220, height: 32),
            SizedBox(height: 8),
            HeyLaneSkeletonLoader(width: 180, height: 18),
            SizedBox(height: 20),
            HeyLaneSkeletonLoader(width: double.infinity, height: 52),
            SizedBox(height: 24),
            Row(
              children: [
                Expanded(child: HeyLaneSkeletonLoader(width: 64, height: 64)),
                SizedBox(width: 8),
                Expanded(child: HeyLaneSkeletonLoader(width: 64, height: 64)),
                SizedBox(width: 8),
                Expanded(child: HeyLaneSkeletonLoader(width: 64, height: 64)),
                SizedBox(width: 8),
                Expanded(child: HeyLaneSkeletonLoader(width: 64, height: 64)),
              ],
            ),
            SizedBox(height: 32),
            HeyLaneSkeletonLoader(width: double.infinity, height: 140),
            SizedBox(height: 32),
            HeyLaneSkeletonLoader(width: double.infinity, height: 180),
          ],
        ),
      ),
    );
  }
}

class _HomeNavbarPill extends StatelessWidget {
  const _HomeNavbarPill({required this.child, this.width});

  final Widget child;
  final double? width;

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
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
          child: Material(
            color: Colors.transparent,
            shape: RoundedRectangleBorder(
              borderRadius: radius,
              side: BorderSide(color: context.heyLane.glassPillBorder, width: 1.2),
            ),
            child: Ink(
              width: width,
              height: 48,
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
      ),
    );
  }
}

class _CategoryItem {
  final String name;
  final HeyLaneIconName icon;
  final String categoryKey;
  final bool isRides;

  _CategoryItem({
    required this.name,
    required this.icon,
    this.categoryKey = '',
    this.isRides = false,
  });
}
