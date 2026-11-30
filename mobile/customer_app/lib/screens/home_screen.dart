import 'package:scanloyal_customer/screens/my_bookings_screen.dart';
import 'package:flutter/cupertino.dart' show CupertinoPageRoute;
import 'package:scanloyal_customer/screens/notifications_screen.dart';
import 'package:scanloyal_customer/features/notifications/presentation/notifications_controller.dart';
import 'package:scanloyal_customer/widgets/chat_glass.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_elevation.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_chip.dart';
import 'package:scanloyal_customer/widgets/heylane_card.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/widgets/heylane_progress_and_badges.dart';
import 'package:scanloyal_customer/widgets/heylane_states.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/screens/category/category_directory_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// HeyLane Home Screen (07-home-with-booking.png & 07b-home-no-booking.png)
/// Exact section order:
/// 1. Header with the detected area and profile avatar.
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
      backgroundColor: HeyLaneColors.paper,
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
              child: ListView(
                controller: widget.scrollController,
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

                  // 5. UPCOMING (CONDITIONAL — only if real booking exists)
                  if (widget.hasUpcomingBooking) ...[
                    const SizedBox(height: HeyLaneSpacing.sectionGap),
                    _buildUpcomingSection(context),
                  ],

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
          ],
        ),
      ),
    );
  }

  void _showAreaPicker(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: HeyLaneColors.paper,
      builder: (sheetContext) => Consumer(
        builder: (context, ref, _) {
          final location = ref.watch(userLocationProvider);
          return SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(context.tr('Your location'), style: HeyLaneType.title2()),
                  const SizedBox(height: 12),
                  Text(
                    location.location?.label ?? context.tr('Choose your current area'),
                    style: HeyLaneType.body(),
                  ),
                  if (location.location != null && !location.fresh)
                     Padding(
                      padding: EdgeInsets.only(top: 4),
                      child: Text(context.tr('Last known area')),
                    ),
                  if (location.message != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 10),
                      child: Text(
                        location.message!,
                        style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                      ),
                    ),
                  const SizedBox(height: 20),
                  FilledButton.icon(
                    icon: const Icon(Icons.my_location_rounded, size: 18),
                    onPressed: location.loading
                        ? null
                        : () async {
                            final source = ref.read(userLocationSourceProvider);
                            if (location.issue ==
                                UserLocationIssue.permanentlyDenied) {
                              await source.openAppSettings();
                              return;
                            }
                            if (location.issue ==
                                UserLocationIssue.servicesDisabled) {
                              await source.openLocationSettings();
                              return;
                            }
                            final found = await ref
                                .read(userLocationProvider.notifier)
                                .locate();
                            if (found && sheetContext.mounted) {
                              Navigator.of(sheetContext).pop();
                            }
                          },
                    label: Text(
                      location.loading
                          ? context.tr('Finding your area...')
                          : location.issue ==
                                UserLocationIssue.permanentlyDenied
                          ? context.tr('Open app settings')
                          : location.issue == UserLocationIssue.servicesDisabled
                          ? context.tr('Turn on location')
                          : context.tr('Use my current location'),
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextButton(
                    onPressed: () => Navigator.of(sheetContext).pop(),
                    child:  Text(context.tr('Close')),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  // 1. Header (Symbol, "Showing places near / Patia, Bhubaneswar ⌄", Profile Avatar)
  Widget _buildHeader(BuildContext context) {
    final location = ref.watch(userLocationProvider);
    return Row(
      children: [
        // HeyLane small symbol
        Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: HeyLaneColors.white,
            shape: BoxShape.circle,
            border: Border.all(color: HeyLaneColors.hairline),
          ),
          alignment: Alignment.center,
          padding: const EdgeInsets.all(7),
          child: SvgPicture.asset(
            'assets/logo-layers/ribbon-symbol-emerald.svg',
            fit: BoxFit.contain,
          ),
        ),

        const SizedBox(width: 12),

        // Centre location dropdown
        Expanded(
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: () => _showAreaPicker(context),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  location.location != null && !location.fresh
                      ? context.tr('Last known area')
                      : context.tr('Showing places near'),
                  style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                ),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Flexible(
                      child: Text(
                        location.location?.label ??
                            (location.loading
                                ? context.tr('Finding your area...')
                                : context.tr('Choose your location')),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: HeyLaneType.label(color: HeyLaneColors.ink),
                      ),
                    ),
                    const SizedBox(width: 4),
                    const HeyLaneIcon(
                      HeyLaneIconName.uiChevronDown,
                      size: 14,
                      color: HeyLaneColors.ink4,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),

        ChatGlassButton(
          icon: Icons.notifications_none_rounded,
          label: context.tr('Notifications'),
          badge: ref.watch(notificationsControllerProvider).value?.items.where((n) => !n.isRead).length ?? 0,
          onPressed: () => Navigator.of(context, rootNavigator: true).push(CupertinoPageRoute<void>(builder: (_) => const NotificationsScreen())),
        ),
        const SizedBox(width: 10),
        // Profile avatar (tappable, pushes to Profile screen)
        Builder(
          builder: (context) {
            final profile = ref.watch(profileControllerProvider).asData?.value;
            final avatarUrl = profile?.avatarUrl?.trim() ?? '';
            return GestureDetector(
              onTap: () => AppShellController.pushNamed(context, '/profile'),
              child: HeyLaneAvatar(
                name: profile?.name ?? widget.customerName ?? context.tr('Guest'),
                size: 38,
                image: avatarUrl.isNotEmpty
                    ? HeyLaneNetworkImage(
                        url: avatarUrl,
                        width: 38,
                        height: 38,
                        fit: BoxFit.cover,
                        borderRadius: BorderRadius.circular(999),
                      )
                    : null,
              ),
            );
          },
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
          style: HeyLaneType.title1(),
        ),
        const SizedBox(height: 4),
        Text(
          area.isNotEmpty
              ? context.tr("Discover places around {0}.", {'0': area})
              : context.tr('Discover your next favourite local place.'),
          style: HeyLaneType.body(color: HeyLaneColors.ink3),
        ),
      ],
    );
  }

  // 3. Search Entry
  Widget _buildSearchEntry(BuildContext context) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => AppShellController.pushNamed(context, '/search'),
      child: Container(
        height: 52,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        decoration: BoxDecoration(
          color: HeyLaneColors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: HeyLaneColors.hairline),
        ),
        child: Row(
          children: [
            const HeyLaneIcon(
              HeyLaneIconName.uiSearch,
              size: 20,
              color: HeyLaneColors.ink3,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                context.tr('Try "filter coffee" or a place'),
                style: HeyLaneType.body(color: HeyLaneColors.ink4),
              ),
            ),
          ],
        ),
      ),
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
                              : HeyLaneColors.white,
                          borderRadius: HeyLaneRadius.borderL,
                          border: Border.all(
                            color: item.isRides
                                ? HeyLaneColors.night
                                : HeyLaneColors.hairline,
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
                      style: HeyLaneType.caption(color: HeyLaneColors.ink2),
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
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(context.tr('Upcoming'), style: HeyLaneType.title3()),
            HeyLaneButton.text(
              label: context.tr('All bookings'),
              onPressed: () => Navigator.of(context, rootNavigator: true).push(CupertinoPageRoute<void>(builder: (_) => const MyBookingsScreen())),
            ),
          ],
        ),
        const SizedBox(height: 12),
        HeyLaneBrandPanel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => AppShellController.pushNamed(context, '/place'),
                child: Row(
                  children: [
                    // Gold-accented date badge
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 6,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0x33F5B321),
                        borderRadius: HeyLaneRadius.borderS,
                        border: Border.all(color: HeyLaneColors.gold),
                      ),
                      child: Column(
                        children: [
                          Text(
                            'SAT',
                            style: HeyLaneType.overline(
                              color: HeyLaneColors.gold,
                            ),
                          ),
                          Text(
                            '23',
                            style: HeyLaneType.title2(
                              color: HeyLaneColors.gold,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              const HeyLaneIcon(
                                HeyLaneIconName.catStay,
                                size: 16,
                                color: HeyLaneColors.gold,
                              ),
                              const SizedBox(width: 6),
                              Text(
                                context.tr('Stay reservation · in 5 days'),
                                style: HeyLaneType.caption(
                                  color: HeyLaneColors.textMutedOnDark,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Mayfair Lagoon Heritage',
                            style: HeyLaneType.title3(
                              color: HeyLaneColors.textOnDark,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          Text(
                            context.tr('Deluxe Cottage · Confirmed'),
                            style: HeyLaneType.caption(
                              color: HeyLaneColors.openGreen,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              Row(
                children: [
                  Expanded(
                    child: HeyLaneButton.primaryDark(
                      label: context.tr('Message'),
                      isSheet: true,
                      leadingIcon: HeyLaneIconName.tabChat,
                      onPressed: () =>
                          AppShellController.pushNamed(context, '/chat/thread'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: HeyLaneButton.onDarkSecondary(
                      label: context.tr('Directions'),
                      isSheet: true,
                      leadingIcon: HeyLaneIconName.uiDirections,
                      onPressed: () =>
                          AppShellController.selectTab(HeyLaneTab.laneMaps),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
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
            Text(context.tr('Your points & passes'), style: HeyLaneType.title3()),
            Text(
              context.tr('0 places'),
              style: HeyLaneType.caption(color: HeyLaneColors.ink3),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          decoration: HeyLaneElevation.cardDecoration(
            borderRadius: HeyLaneRadius.borderL,
          ),
          child: Center(
            child: Column(
              children: [
                const HeyLaneIcon(
                  HeyLaneIconName.tabPasses,
                  size: 36,
                  color: HeyLaneColors.track,
                ),
                const SizedBox(height: 12),
                Text(
                  context.tr('No loyalty passes yet'),
                  style: HeyLaneType.label(color: HeyLaneColors.ink),
                ),
                const SizedBox(height: 4),
                Text(
                  context.tr('Visit participating neighbourhood spots to start earning points.'),
                  style: HeyLaneType.caption(color: HeyLaneColors.ink3),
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
            Text(context.tr('Your points & passes'), style: HeyLaneType.title3()),
            Text(
              countLabel,
              style: HeyLaneType.caption(color: HeyLaneColors.ink3),
            ),
          ],
        ),
        const SizedBox(height: 12),
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => AppShellController.selectTab(HeyLaneTab.passes),
          child: Container(
            padding: const EdgeInsets.all(18),
            decoration: HeyLaneElevation.cardDecoration(
              borderRadius: HeyLaneRadius.borderL,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(context.tr('CLOSEST TO A PASS'), style: HeyLaneType.overline()),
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
                      child: const HeyLaneIcon(
                        HeyLaneIconName.catCafe,
                        size: 24,
                        color: HeyLaneColors.gold,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(top.businessName, style: HeyLaneType.label()),
                          Text(top.rewardTitle, style: HeyLaneType.caption()),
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
                            color: HeyLaneColors.emerald,
                          ),
                        ),
                        Text(
                          '/${top.target}',
                          style: HeyLaneType.caption(color: HeyLaneColors.ink4),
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
                      style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                      children: [
                        TextSpan(
                          text: context.tr("{0} points to go. ", {'0': toGo}),
                          style: const TextStyle(
                            fontWeight: FontWeight.w600,
                            color: HeyLaneColors.ink,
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
            decoration: HeyLaneElevation.cardDecoration(
              borderRadius: HeyLaneRadius.borderL,
            ),
            child: Column(
              children: [
                for (int i = 0; i < rest.length; i++) ...[
                  if (i > 0)
                    const Padding(
                      padding: EdgeInsets.symmetric(horizontal: 16),
                      child: Divider(height: 1, color: HeyLaneColors.hairline),
                    ),
                  _buildCompactPassRow(
                    context,
                    place: rest[i].businessName,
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
  }) {
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () => AppShellController.pushNamed(context, '/place'),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Row(
          children: [
            HeyLaneAvatar(name: place, size: 36),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(place, style: HeyLaneType.label()),
                  Text(
                    sub,
                    style: HeyLaneType.caption(color: HeyLaneColors.ink3),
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
        Text(context.tr('Around you'), style: HeyLaneType.title3()),
        const SizedBox(height: 12),
        InkWell(
          onTap: () => location.location == null
              ? _showAreaPicker(context)
              : AppShellController.selectTab(HeyLaneTab.laneMaps),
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
            Text(context.tr('From your circle'), style: HeyLaneType.title3()),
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
            borderRadius: HeyLaneRadius.borderL,
          ),
          child: Center(
            child: Column(
              children: [
                const HeyLaneIcon(
                  HeyLaneIconName.uiCircle,
                  size: 36,
                  color: HeyLaneColors.track,
                ),
                const SizedBox(height: 12),
                Text(
                  context.tr('No vibes yet'),
                  style: HeyLaneType.label(color: HeyLaneColors.ink),
                ),
                const SizedBox(height: 4),
                Text(
                  context.tr('Connect with contacts to see recommendations from your circle.'),
                  style: HeyLaneType.caption(color: HeyLaneColors.ink3),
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
      backgroundColor: HeyLaneColors.paper,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
          children: const [
            Row(
              children: [
                HeyLaneSkeletonLoader(
                  width: 40,
                  height: 40,
                  borderRadius: HeyLaneRadius.borderFull,
                ),
                SizedBox(width: 12),
                Expanded(child: HeyLaneSkeletonLoader(width: 160, height: 24)),
                SizedBox(width: 12),
                HeyLaneSkeletonLoader(
                  width: 40,
                  height: 40,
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
