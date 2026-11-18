import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';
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

  const HomeScreen({
    super.key,
    required this.scrollController,
    this.hasUpcomingBooking = true,
    this.isLoading = false,
    this.isOffline = false,
    this.errorMessage,
    this.onRetry,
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
          width: 38,
          height: 38,
          decoration: BoxDecoration(
            color: HeyLaneColors.white,
            shape: BoxShape.circle,
            border: Border.all(color: HeyLaneColors.hairline),
          ),
          alignment: Alignment.center,
          child: SvgPicture.asset(
            'assets/logo-layers/ribbon.svg',
            width: 22,
            height: 22,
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
          child: const HeyLaneAvatar(
            name: 'Chinmay K. Panda',
            size: 38,
          ),
        ),
      ],
    );
  }

  // 2. Greeting
  Widget _buildGreeting() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '${_getGreeting()}, Chinmay',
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

        // Closest to a pass card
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
                        Text(
                          '640',
                          style: HeyLaneType.title1(color: HeyLaneColors.emerald),
                        ),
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

        // 2 compact rows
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

        // Small Map Preview (180 tall, radius xl)
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () {
            AppShellController.selectTab(HeyLaneTab.laneMaps);
          },
          child: Container(
            height: 180,
            decoration: BoxDecoration(
              color: HeyLaneColors.nightSurface,
              borderRadius: HeyLaneRadius.borderXl,
              boxShadow: HeyLaneElevation.raised,
            ),
            child: ClipRRect(
              borderRadius: HeyLaneRadius.borderXl,
              child: Stack(
                children: [
                  // Stylized map grid background
                  Positioned.fill(
                    child: Container(
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [Color(0xFF0F3B2F), Color(0xFF08251E)],
                        ),
                      ),
                    ),
                  ),
                  // Nearby map pins mock
                  Positioned(
                    top: 40,
                    left: 60,
                    child: _buildMockPin(HeyLaneIconName.catCafe, true),
                  ),
                  Positioned(
                    top: 70,
                    right: 80,
                    child: _buildMockPin(HeyLaneIconName.catGrocery, false),
                  ),
                  Positioned(
                    bottom: 30,
                    left: 140,
                    child: _buildMockPin(HeyLaneIconName.catPharmacy, true),
                  ),
                ],
              ),
            ),
          ),
        ),

        const SizedBox(height: 10),

        // Tappable strip below map
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () {
            AppShellController.selectTab(HeyLaneTab.laneMaps);
          },
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: HeyLaneElevation.cardDecoration(borderRadius: HeyLaneRadius.borderL),
            child: Row(
              children: [
                Container(
                  width: 32,
                  height: 32,
                  decoration: const BoxDecoration(
                    color: HeyLaneColors.emeraldTint,
                    shape: BoxShape.circle,
                  ),
                  child: const Center(
                    child: HeyLaneIcon(HeyLaneIconName.tabLaneMaps, size: 16, color: HeyLaneColors.emerald),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    'Open Lane Maps · 12 places with your points nearby',
                    style: HeyLaneType.bodyS(color: HeyLaneColors.ink).copyWith(fontWeight: FontWeight.w600),
                  ),
                ),
                const HeyLaneIcon(HeyLaneIconName.uiChevronRight, size: 16, color: HeyLaneColors.ink4),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildMockPin(HeyLaneIconName icon, bool isGold) {
    return Container(
      width: 32,
      height: 32,
      decoration: BoxDecoration(
        color: isGold ? HeyLaneColors.gold : HeyLaneColors.night,
        shape: BoxShape.circle,
        border: Border.all(color: HeyLaneColors.white, width: 2),
      ),
      child: Center(
        child: HeyLaneIcon(
          icon,
          size: 16,
          color: isGold ? HeyLaneColors.night : HeyLaneColors.white,
        ),
      ),
    );
  }

  // 8. From Your Circle
  Widget _buildFromYourCircleSection(BuildContext context) {
    final vibeCards = [
      _VibeItem(
        who: 'Ananya Rao',
        area: 'Saheed Nagar',
        place: 'Blueberry Cafe',
        quote: 'Quiet before 10 AM, and the filter coffee is the reason I come here every morning.',
      ),
      _VibeItem(
        who: 'Kunal Sharma',
        area: 'Patia',
        place: 'Khandagiri Bakery',
        quote: 'Ask for the fresh morning batch of sourdough. They remember your cut.',
      ),
      _VibeItem(
        who: 'Priya Nayak',
        area: 'Nayapalli',
        place: 'Saheed Mandi Store',
        quote: 'Order the farm vegetables on Saturday mornings for the freshest local harvest.',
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
