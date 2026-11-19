import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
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
import 'package:scanloyal_customer/widgets/heylane_progress_and_badges.dart';
import 'package:scanloyal_customer/widgets/heylane_states.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/screens/category/category_directory_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// HeyLane Home Screen (07-home-with-booking.png & 07b-home-no-booking.png)
/// Exact section order:
/// 1. Header (symbol, "Showing places near / Patia, Bhubaneswar ⌄", profile avatar)
/// 2. Greeting (time-based title-1, "What's good around Patia tonight?")
/// 3. Search Entry (fake field opening /search)
/// 4. Category Tiles (2 rows × 4 columns, 64px white squares, Rides night+SOON)
/// 5. Upcoming (CONDITIONAL — only when real booking exists, no placeholders)
/// 6. Your Points & Passes ("Closest to a pass" + 2 compact rows)
/// 7. Around You (small map preview 180px tall + tappable strip)
/// 8. From Your Circle (horizontal scroll of photo vibe cards)
class HomeScreen extends StatefulWidget {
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
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  String _getGreeting() {
    final hour = DateTime.now().hour;
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  String _firstName(String fullName) {
    final parts = fullName.trim().split(RegExp(r'\s+'));
    return parts.isNotEmpty ? parts.first : fullName;
  }

  @override
  Widget build(BuildContext context) {
    if (widget.isLoading) {
      return _buildLoadingSkeleton();
    }

    if (widget.errorMessage != null && widget.onRetry != null) {
      return Scaffold(
        backgroundColor: HeyLaneColors.paper,
        body: SafeArea(
          child: HeyLaneErrorState(
            message: widget.errorMessage!,
            onRetry: widget.onRetry!,
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            if (widget.isOffline) HeyLaneOfflineBanner(onRetry: widget.onRetry),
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
    final areas = [
      'Patia, Bhubaneswar',
      'Saheed Nagar, Bhubaneswar',
      'Jaydev Vihar, Bhubaneswar',
      'Khandagiri, Bhubaneswar',
      'Old Town, Bhubaneswar',
      'Chandrasekharpur, Bhubaneswar',
    ];

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        decoration: const BoxDecoration(
          color: HeyLaneColors.white,
          borderRadius: HeyLaneRadius.sheetTop,
        ),
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 36,
                height: 5,
                decoration: BoxDecoration(
                  color: HeyLaneColors.track,
                  borderRadius: HeyLaneRadius.borderFull,
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text('Select your neighborhood', style: HeyLaneType.title3()),
            const SizedBox(height: 12),
            ...areas.map((area) => ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const HeyLaneIcon(HeyLaneIconName.uiPlace, size: 20, color: HeyLaneColors.emerald),
                  title: Text(area, style: HeyLaneType.body(color: HeyLaneColors.ink)),
                  trailing: area.startsWith('Patia')
                      ? const Icon(Icons.check, color: HeyLaneColors.emerald, size: 20)
                      : null,
                  onTap: () {
                    Navigator.of(ctx).pop();
                  },
                )),
          ],
        ),
      ),
    );
  }

  // 1. Header (Symbol, "Showing places near / Patia, Bhubaneswar ⌄", Profile Avatar)
  Widget _buildHeader(BuildContext context) {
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
                  'Showing places near',
                  style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                ),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Patia, Bhubaneswar',
                      style: HeyLaneType.label(color: HeyLaneColors.ink),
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

        // Profile avatar (tappable, pushes to Profile screen)
        GestureDetector(
          onTap: () => AppShellController.pushNamed(context, '/profile'),
          child: HeyLaneAvatar(
            name: widget.customerName ?? 'Guest',
            size: 38,
          ),
        ),
      ],
    );
  }

  // 2. Greeting
  Widget _buildGreeting() {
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
          "What's good around Patia tonight?",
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
                'Try "filter coffee" or a place',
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
      _CategoryItem(name: 'Cafés', icon: HeyLaneIconName.catCafe, categoryKey: 'cafe'),
      _CategoryItem(name: 'Restaurants', icon: HeyLaneIconName.catRestaurant, categoryKey: 'restaurant'),
      _CategoryItem(name: 'Stays', icon: HeyLaneIconName.catStay, categoryKey: 'stay'),
      _CategoryItem(name: 'Grocery', icon: HeyLaneIconName.catGrocery, categoryKey: 'grocery'),
      _CategoryItem(name: 'Pharmacies', icon: HeyLaneIconName.catPharmacy, categoryKey: 'pharmacy'),
      _CategoryItem(name: 'Clinics', icon: HeyLaneIconName.catClinic, categoryKey: 'clinic'),
      _CategoryItem(name: 'Salons', icon: HeyLaneIconName.catSalon, categoryKey: 'salon'),
      _CategoryItem(name: 'Rides', icon: HeyLaneIconName.catRide, categoryKey: 'ride', isRides: true),
    ];

    return LayoutBuilder(
      builder: (context, constraints) {
        // Calculate item width across 4 columns with spacing
        const int crossAxisCount = 4;
        const double crossAxisSpacing = 10;
        final double itemWidth = (constraints.maxWidth - (crossAxisCount - 1) * crossAxisSpacing) / crossAxisCount;
        // Total expected height: 64 (tile) + 4 (spacing) + 24 (label) + 12 (flex safety margin for Android text scaling)
        const double itemHeight = 104.0;
        final double childAspectRatio = (itemWidth / itemHeight).clamp(0.50, 0.90);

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
                          color: item.isRides ? HeyLaneColors.night : HeyLaneColors.white,
                          borderRadius: HeyLaneRadius.borderL,
                          border: Border.all(
                            color: item.isRides ? HeyLaneColors.night : HeyLaneColors.hairline,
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
            Text('Upcoming', style: HeyLaneType.title3()),
            HeyLaneButton.text(
              label: 'All bookings',
              onPressed: () => AppShellController.selectTab(HeyLaneTab.chat),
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
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(
                        color: const Color(0x33F5B321),
                        borderRadius: HeyLaneRadius.borderS,
                        border: Border.all(color: HeyLaneColors.gold),
                      ),
                      child: Column(
                        children: [
                          Text('SAT', style: HeyLaneType.overline(color: HeyLaneColors.gold)),
                          Text('23', style: HeyLaneType.title2(color: HeyLaneColors.gold)),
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
                              const HeyLaneIcon(HeyLaneIconName.catStay, size: 16, color: HeyLaneColors.gold),
                              const SizedBox(width: 6),
                              Text(
                                'Stay reservation · in 5 days',
                                style: HeyLaneType.caption(color: HeyLaneColors.textMutedOnDark),
                              ),
                            ],
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Mayfair Lagoon Heritage',
                            style: HeyLaneType.title3(color: HeyLaneColors.textOnDark),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          Text(
                            'Deluxe Cottage · Confirmed',
                            style: HeyLaneType.caption(color: HeyLaneColors.openGreen),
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
                      label: 'Message',
                      isSheet: true,
                      leadingIcon: HeyLaneIconName.tabChat,
                      onPressed: () => AppShellController.pushNamed(context, '/chat/thread'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: HeyLaneButton.onDarkSecondary(
                      label: 'Directions',
                      isSheet: true,
                      leadingIcon: HeyLaneIconName.uiDirections,
                      onPressed: () => AppShellController.selectTab(HeyLaneTab.laneMaps),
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
    // Design-spec fallback when no wallets loaded yet (first launch, offline)
    return _buildDesignSpecPointsAndPasses(context);
  }

  Widget _buildLivePointsAndPasses(BuildContext context, List<LoyaltyWallet> wallets) {
    // Sort by progress descending so the user sees their closest-to-pass wallet first
    final sorted = [...wallets]..sort((a, b) {
      final pa = a.target > 0 ? a.points / a.target : 0.0;
      final pb = b.target > 0 ? b.points / b.target : 0.0;
      return pb.compareTo(pa);
    });
    final top = sorted.first;
    final rest = sorted.skip(1).take(2).toList();
    final progress = top.target > 0 ? (top.points / top.target).clamp(0.0, 1.0) : 0.0;
    final toGo = top.target > top.points ? top.target - top.points : 0;
    final countLabel = wallets.length == 1 ? 'at 1 place' : 'at ${wallets.length} places';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Your points & passes', style: HeyLaneType.title3()),
            Text(countLabel, style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
          ],
        ),
        const SizedBox(height: 12),
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => AppShellController.selectTab(HeyLaneTab.passes),
          child: Container(
            padding: const EdgeInsets.all(18),
            decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('CLOSEST TO A PASS', style: HeyLaneType.overline()),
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
                      child: const HeyLaneIcon(HeyLaneIconName.catCafe, size: 24, color: HeyLaneColors.gold),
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
                          style: HeyLaneType.title1(color: HeyLaneColors.emerald),
                        ),
                        Text('/${top.target}', style: HeyLaneType.caption(color: HeyLaneColors.ink4)),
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
                          text: '$toGo points to go. ',
                          style: const TextStyle(fontWeight: FontWeight.w600, color: HeyLaneColors.ink),
                        ),
                        const TextSpan(text: 'Points build with every bill at this place.'),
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
            decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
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
                    sub: '${rest[i].points} / ${rest[i].target} points',
                    chip: rest[i].target > rest[i].points ? '${rest[i].target - rest[i].points} to go' : 'Pass ready',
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
            label: 'View all points & passes >',
            onPressed: () {
              AppShellController.selectTab(HeyLaneTab.passes);
            },
          ),
        ),
      ],
    );
  }

  Widget _buildDesignSpecPointsAndPasses(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Your points & passes', style: HeyLaneType.title3()),
            Text('at 3 places', style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
          ],
        ),
        const SizedBox(height: 12),
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => AppShellController.pushNamed(context, '/place'),
          child: Container(
            padding: const EdgeInsets.all(18),
            decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('CLOSEST TO A PASS', style: HeyLaneType.overline()),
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
                      child: const HeyLaneIcon(HeyLaneIconName.catCafe, size: 24, color: HeyLaneColors.gold),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Blueberry Cafe', style: HeyLaneType.label()),
                          Text('Café pass · 10% off bills', style: HeyLaneType.caption()),
                        ],
                      ),
                    ),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.baseline,
                      textBaseline: TextBaseline.alphabetic,
                      children: [
                        Text('640', style: HeyLaneType.title1(color: HeyLaneColors.emerald)),
                        Text('/1,000', style: HeyLaneType.caption(color: HeyLaneColors.ink4)),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                const HeyLaneProgressBar(value: 0.64),
                const SizedBox(height: 8),
                RichText(
                  text: TextSpan(
                    style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                    children: const [
                      TextSpan(
                        text: '360 points to go. ',
                        style: TextStyle(fontWeight: FontWeight.w600, color: HeyLaneColors.ink),
                      ),
                      TextSpan(text: 'Points build with every bill at this place.'),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Container(
          decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
          child: Column(
            children: [
              _buildCompactPassRow(
                context,
                place: 'Saheed Mandi Store',
                sub: 'Grocery pass · active till Mar 2027',
                chip: 'Member',
                isMember: true,
              ),
              const Padding(
                padding: EdgeInsets.symmetric(horizontal: 16),
                child: Divider(height: 1, color: HeyLaneColors.hairline),
              ),
              _buildCompactPassRow(
                context,
                place: 'Apollo Care Pharmacy',
                sub: '280 / 500 points',
                chip: '220 to go',
                isMember: false,
              ),
            ],
          ),
        ),
        const SizedBox(height: 8),
        Align(
          alignment: Alignment.centerLeft,
          child: HeyLaneButton.text(
            label: 'View all points & passes >',
            onPressed: () => AppShellController.selectTab(HeyLaneTab.passes),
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
                  Text(sub, style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
                ],
              ),
            ),
            if (isMember)
              const HeyLaneStatusChip.member(label: 'Member')
            else
              HeyLaneStatusChip.preorder(label: chip),
          ],
        ),
      ),
    );
  }

  // 7. Around You
  Widget _buildAroundYouSection(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Around you', style: HeyLaneType.title3()),
            Text('within 5 km', style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
          ],
        ),
        const SizedBox(height: 12),

        // Map Preview Card (184 tall, radius 24) matching official HomeV3 design
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () {
            AppShellController.selectTab(HeyLaneTab.laneMaps);
          },
          child: Container(
            height: 184,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(24),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x1A0B3328),
                  offset: Offset(0, 4),
                  blurRadius: 16,
                ),
              ],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(24),
              child: Stack(
                children: [
                  // Real Patia Map Canvas Layer
                  Positioned.fill(
                    child: Image.asset(
                      'assets/maps/map-day.webp',
                      fit: BoxFit.cover,
                      alignment: const Alignment(0.0, -0.1),
                      errorBuilder: (_, __, ___) => Container(
                        decoration: const BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: [Color(0xFFE8ECE9), Color(0xFFD6DED9)],
                          ),
                        ),
                      ),
                    ),
                  ),

                  // User location puck
                  Positioned(
                    left: 140,
                    top: 68,
                    child: Container(
                      width: 16,
                      height: 16,
                      decoration: BoxDecoration(
                        color: HeyLaneColors.night,
                        shape: BoxShape.circle,
                        boxShadow: [
                          BoxShadow(
                            color: HeyLaneColors.gold.withValues(alpha: 0.9),
                            blurRadius: 0,
                            spreadRadius: 3,
                          ),
                          BoxShadow(
                            color: HeyLaneColors.gold.withValues(alpha: 0.3),
                            blurRadius: 0,
                            spreadRadius: 8,
                          ),
                        ],
                      ),
                    ),
                  ),

                  // Live merchant pins on the map preview
                  Positioned(
                    top: 24,
                    left: 56,
                    child: _buildMapPinBadge(HeyLaneIconName.catCafe, 'Café'),
                  ),
                  Positioned(
                    top: 48,
                    right: 64,
                    child: _buildMapPinBadge(HeyLaneIconName.catStay, 'Hotel'),
                  ),
                  Positioned(
                    top: 18,
                    right: 140,
                    child: _buildMapPinBadge(HeyLaneIconName.catGrocery, 'Grocery'),
                  ),

                  // Frosted Floating Glass Strip (Design spec HomeV3)
                  Positioned(
                    left: 12,
                    right: 12,
                    bottom: 12,
                    height: 52,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.88),
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(color: const Color(0x140B3328)),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x240B3328),
                            offset: Offset(0, 8),
                            blurRadius: 20,
                          ),
                        ],
                      ),
                      child: Row(
                        children: [
                          const HeyLaneIcon(HeyLaneIconName.tabLaneMaps, size: 22, color: HeyLaneColors.emerald),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Open Lane Maps',
                                  style: HeyLaneType.label(color: HeyLaneColors.ink).copyWith(fontSize: 14, height: 1.2),
                                ),
                                Text(
                                  '15 registered businesses around Patia',
                                  style: HeyLaneType.caption(color: HeyLaneColors.ink3).copyWith(fontSize: 11.5),
                                ),
                              ],
                            ),
                          ),
                          Container(
                            width: 34,
                            height: 34,
                            decoration: const BoxDecoration(
                              color: HeyLaneColors.night,
                              shape: BoxShape.circle,
                            ),
                            child: const Center(
                              child: HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 16, color: HeyLaneColors.gold),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildMapPinBadge(HeyLaneIconName icon, String label) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 32,
          height: 32,
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(10),
            boxShadow: const [
              BoxShadow(
                color: Color(0x260B3328),
                offset: Offset(0, 3),
                blurRadius: 6,
              ),
            ],
          ),
          child: Center(
            child: HeyLaneIcon(icon, size: 18, color: HeyLaneColors.emerald),
          ),
        ),
      ],
    );
  }

  // 8. From Your Circle
  Widget _buildFromYourCircleSection(BuildContext context) {
    final vibeCards = [
      _VibeItem(
        who: 'Ananya Rao',
        area: 'Patia',
        place: 'Masala Brew Café',
        quote: 'Quiet before 10 AM, and the filter coffee is the reason I come here every morning.',
      ),
      _VibeItem(
        who: 'Kunal Sharma',
        area: 'KIIT Square',
        place: 'dmd',
        quote: 'Cozy work aesthetics, fast Wi-Fi and the pour-over coffee is unmatched.',
      ),
      _VibeItem(
        who: 'Priya Nayak',
        area: 'Bhubaneswar',
        place: 'dibya',
        quote: 'Ask for the special afternoon thali. Fresh local ingredients every day.',
      ),
      _VibeItem(
        who: 'Rohan Verma',
        area: 'Main City',
        place: 'Asha Mart',
        quote: 'Best neighborhood grocery store for daily organic supplies and quick checkout.',
      ),
      _VibeItem(
        who: 'Siddharth Das',
        area: 'Smart City Zone',
        place: 'Hotel Kalinga Residency & Palace',
        quote: 'Stunning rooms and peaceful ambiance right in the heart of the district.',
      ),
      _VibeItem(
        who: 'Meera Mohanty',
        area: 'Patia',
        place: 'Bps Hotel',
        quote: 'Outstanding hospitality, spacious suites, and great morning breakfast spread.',
      ),
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('From your circle', style: HeyLaneType.title3()),
            HeyLaneButton.text(
              label: 'Lane Vibes',
              onPressed: () => AppShellController.pushNamed(context, '/vibes'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        SizedBox(
          height: 250,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            clipBehavior: Clip.none,
            itemCount: vibeCards.length,
            itemBuilder: (context, index) {
              final item = vibeCards[index];

              return GestureDetector(
                onTap: () => AppShellController.pushNamed(context, '/vibes'),
                child: Container(
                  width: 260,
                  margin: const EdgeInsets.only(right: 14),
                  decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Photo container with place name overlay
                      Container(
                        height: 130,
                        decoration: BoxDecoration(
                          color: HeyLaneColors.nightSurface,
                          borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
                        ),
                        child: Stack(
                          fit: StackFit.expand,
                          children: [
                            const Center(
                              child: HeyLaneIcon(HeyLaneIconName.catCafe, size: 36, color: HeyLaneColors.textMutedOnDark),
                            ),
                            Positioned(
                              left: 12,
                              bottom: 10,
                              child: Text(
                                item.place,
                                style: HeyLaneType.label(color: HeyLaneColors.white),
                              ),
                            ),
                          ],
                        ),
                      ),
                      // Author & Quote text
                      Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                HeyLaneAvatar(name: item.who, size: 24),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    '${item.who} · ${item.area}',
                                    style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 6),
                            Text(
                              item.quote,
                              style: HeyLaneType.bodyS(color: HeyLaneColors.ink),
                              maxLines: 3,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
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
                HeyLaneSkeletonLoader(width: 40, height: 40, borderRadius: HeyLaneRadius.borderFull),
                SizedBox(width: 12),
                Expanded(child: HeyLaneSkeletonLoader(width: 160, height: 24)),
                SizedBox(width: 12),
                HeyLaneSkeletonLoader(width: 40, height: 40, borderRadius: HeyLaneRadius.borderFull),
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

class _VibeItem {
  final String who;
  final String area;
  final String place;
  final String quote;

  _VibeItem({
    required this.who,
    required this.area,
    required this.place,
    required this.quote,
  });
}
