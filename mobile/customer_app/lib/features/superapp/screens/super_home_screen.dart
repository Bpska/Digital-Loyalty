import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/superapp/screens/activity_orders_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/food_discover_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/local_mart_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/messages_support_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/payment_upi_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/rides_booking_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/stays_clinics_screen.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';
import 'package:scanloyal_customer/features/superapp/widgets/ask_ai_modal.dart';
import 'package:scanloyal_customer/features/superapp/widgets/dynamic_bottom_nav_bar.dart';
import 'package:scanloyal_customer/features/superapp/widgets/flash_deal_bar.dart';

class SuperHomeScreen extends ConsumerStatefulWidget {
  const SuperHomeScreen({super.key});

  @override
  ConsumerState<SuperHomeScreen> createState() => _SuperHomeScreenState();
}

class _SuperHomeScreenState extends ConsumerState<SuperHomeScreen> {
  final List<String> _locations = [
    'Patia, Bhubaneswar',
    'KIIT Square, Bhubaneswar',
    'Saheed Nagar, Bhubaneswar',
    'Jaydev Vihar, Bhubaneswar',
    'Master Canteen, Bhubaneswar',
    'Infocity, Bhubaneswar',
  ];

  void _showLocationPicker() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        decoration: const BoxDecoration(
          color: SuperAppTheme.surfaceWhite,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 36,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey.shade300,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              'Select Your Bhubaneswar Hub',
              style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18),
            ),
            const SizedBox(height: 12),
            ..._locations.map((loc) {
              final isCurrent = ref.watch(locationProvider) == loc;
              return ListTile(
                leading: Icon(
                  Icons.location_on_rounded,
                  color: isCurrent ? SuperAppTheme.primaryEmerald : SuperAppTheme.textMuted,
                ),
                title: Text(
                  loc,
                  style: TextStyle(
                    fontWeight: isCurrent ? FontWeight.w700 : FontWeight.w500,
                    color: isCurrent ? SuperAppTheme.primaryEmerald : SuperAppTheme.textDark,
                  ),
                ),
                trailing: isCurrent
                    ? const Icon(Icons.check_circle_rounded, color: SuperAppTheme.primaryEmerald)
                    : null,
                onTap: () {
                  ref.read(locationProvider.notifier).state = loc;
                  Navigator.of(ctx).pop();
                },
              );
            }),
          ],
        ),
      ),
    );
  }

  void _showRoleSwitcher() {
    final currentRole = ref.watch(appRoleProvider);

    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        decoration: const BoxDecoration(
          color: SuperAppTheme.surfaceWhite,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey.shade300,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text('Switch Application Role', style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18)),
            const SizedBox(height: 4),
            Text(
              'Test Consumer services, Merchant POS/ERP or Driver Partner mode inside the unified app.',
              style: SuperAppTheme.bodySmall,
            ),
            const SizedBox(height: 18),
            ...AppRole.values.map((role) {
              final isSelected = currentRole == role;
              return Container(
                margin: const EdgeInsets.only(bottom: 10),
                decoration: BoxDecoration(
                  color: isSelected ? SuperAppTheme.squircleMintTint : Colors.grey.shade50,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(
                    color: isSelected ? SuperAppTheme.primaryEmerald : Colors.grey.shade200,
                    width: isSelected ? 1.8 : 1,
                  ),
                ),
                child: ListTile(
                  leading: CircleAvatar(
                    backgroundColor: isSelected ? SuperAppTheme.primaryEmerald : Colors.grey.shade200,
                    foregroundColor: isSelected ? Colors.white : SuperAppTheme.textDark,
                    child: Icon(
                      role == AppRole.customer
                          ? Icons.shopping_bag_rounded
                          : role == AppRole.merchantPos
                              ? Icons.point_of_sale_rounded
                              : Icons.local_taxi_rounded,
                      size: 20,
                    ),
                  ),
                  title: Text(
                    role.label,
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: isSelected ? SuperAppTheme.primaryEmerald : SuperAppTheme.textDark,
                    ),
                  ),
                  subtitle: Text(role.subtitle, style: const TextStyle(fontSize: 12)),
                  trailing: isSelected
                      ? const Icon(Icons.radio_button_checked, color: SuperAppTheme.primaryEmerald)
                      : const Icon(Icons.radio_button_off, color: Colors.grey),
                  onTap: () {
                    ref.read(appRoleProvider.notifier).state = role;
                    ref.read(bottomNavIndexProvider.notifier).state = 0;
                    Navigator.of(ctx).pop();
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('Switched to ${role.label}! Dynamic bottom tabs updated.'),
                        duration: const Duration(seconds: 2),
                        backgroundColor: SuperAppTheme.darkHeaderGreen,
                      ),
                    );
                  },
                ),
              );
            }),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final location = ref.watch(locationProvider);
    final activeRole = ref.watch(appRoleProvider);
    final balances = ref.watch(userBalanceProvider);
    final fulfillmentMode = ref.watch(fulfillmentModeProvider);
    final navMode = ref.watch(navModeProvider);
    final activeTabIndex = ref.watch(bottomNavIndexProvider);

    Widget content;
    switch (activeTabIndex) {
      case 1:
        content = const PaymentUpiScreen();
        break;
      case 2:
        content = const ActivityOrdersScreen();
        break;
      case 3:
        content = const MessagesSupportScreen();
        break;
      case 0:
      default:
        content = _buildHomeFeed(context, location, activeRole, balances, fulfillmentMode);
        break;
    }

    return Scaffold(
      backgroundColor: SuperAppTheme.backgroundLight,
      body: Stack(
        children: [
          content,

          // SECTION 7: STICKY ORANGE FLASH-DEAL BAR & DYNAMIC BOTTOM NAV BAR
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (navMode == NavMode.superHome && activeTabIndex == 0)
                  FlashDealBar(
                    onTap: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('⚡ Flash voucher 25% OFF auto-applied at checkout!'),
                          backgroundColor: SuperAppTheme.vibrantOrangeDeal,
                        ),
                      );
                    },
                  ),
                DynamicBottomNavBar(
                  onTabSelected: (index) {
                    if (navMode != NavMode.superHome && index == 0) {
                      ref.read(navModeProvider.notifier).state = NavMode.superHome;
                      ref.read(bottomNavIndexProvider.notifier).state = 0;
                    }
                  },
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHomeFeed(
    BuildContext context,
    String location,
    AppRole activeRole,
    UserBalanceState balances,
    FulfillmentMode fulfillmentMode,
  ) {
    return CustomScrollView(
      physics: const BouncingScrollPhysics(),
      slivers: [
        // SECTION 1: PINNED TEAL SLIVER APP BAR (#E0F7FA)
        SliverAppBar(
          pinned: true,
          floating: false,
          backgroundColor: SuperAppTheme.topBarPastelTeal,
          surfaceTintColor: Colors.transparent,
          expandedHeight: 140.0,
          collapsedHeight: 80.0,
          elevation: 0,
          flexibleSpace: FlexibleSpaceBar(
            collapseMode: CollapseMode.pin,
            background: SafeArea(
              bottom: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 6, 16, 8),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    // Top row: Location dropdown pin & Profile avatar
                    Row(
                      children: [
                        // Location Dropdown Pin
                        InkWell(
                          onTap: _showLocationPicker,
                          borderRadius: BorderRadius.circular(20),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                            decoration: BoxDecoration(
                              color: Colors.white.withOpacity(0.85),
                              borderRadius: BorderRadius.circular(20),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withOpacity(0.04),
                                  blurRadius: 6,
                                ),
                              ],
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.location_on_rounded,
                                  color: SuperAppTheme.primaryEmerald,
                                  size: 16,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  location,
                                  style: SuperAppTheme.titleMedium.copyWith(fontSize: 13),
                                ),
                                const Icon(
                                  Icons.arrow_drop_down_rounded,
                                  color: SuperAppTheme.textDark,
                                  size: 20,
                                ),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.9),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: SuperAppTheme.primaryEmerald.withOpacity(0.3)),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 6,
                                height: 6,
                                decoration: const BoxDecoration(
                                  color: Color(0xFF00C853),
                                  shape: BoxShape.circle,
                                ),
                              ),
                              const SizedBox(width: 4),
                              const Text(
                                'Backend Live',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.w700,
                                  color: SuperAppTheme.darkHeaderGreen,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const Spacer(),

                        // Favorites Heart Icon
                        IconButton(
                          onPressed: () {
                            ref.read(navModeProvider.notifier).state = NavMode.hotelsClinics;
                            ref.read(bottomNavIndexProvider.notifier).state = 3;
                          },
                          icon: const Icon(
                            Icons.favorite_border_rounded,
                            color: Color(0xFF004D40),
                            size: 24,
                          ),
                        ),

                        // Role-Switcher Profile Avatar
                        GestureDetector(
                          onTap: _showRoleSwitcher,
                          child: Stack(
                            children: [
                              Container(
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  border: Border.all(
                                    color: SuperAppTheme.primaryEmerald,
                                    width: 2,
                                  ),
                                ),
                                child: CircleAvatar(
                                  radius: 17,
                                  backgroundColor: SuperAppTheme.primaryEmerald,
                                  child: Text(
                                    activeRole == AppRole.customer
                                        ? '👤'
                                        : activeRole == AppRole.merchantPos
                                            ? '🏪'
                                            : '🚖',
                                    style: const TextStyle(fontSize: 16),
                                  ),
                                ),
                              ),
                              Positioned(
                                right: 0,
                                bottom: 0,
                                child: Container(
                                  width: 10,
                                  height: 10,
                                  decoration: BoxDecoration(
                                    color: SuperAppTheme.warmYellowDeal,
                                    shape: BoxShape.circle,
                                    border: Border.all(color: Colors.white, width: 1.5),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),

                    // Bottom row: White pill-shaped search bar with "✨ Ask AI" pill button
                    Container(
                      height: 48,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(26),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withOpacity(0.06),
                            blurRadius: 10,
                            offset: const Offset(0, 3),
                          ),
                        ],
                      ),
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.search_rounded,
                            color: SuperAppTheme.textMuted,
                            size: 22,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Search food, cafés, hotels, clinics, rides...',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: SuperAppTheme.bodySmall.copyWith(
                                fontSize: 12.5,
                                color: SuperAppTheme.textMuted,
                              ),
                            ),
                          ),
                          const SizedBox(width: 6),

                          // Glowing blue/emerald bordered "✨ Ask AI" pill button
                          GestureDetector(
                            onTap: () => AskAiModal.show(context),
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 6,
                              ),
                              decoration: BoxDecoration(
                                gradient: const LinearGradient(
                                  colors: [
                                    Color(0xFFE8F5E9),
                                    Color(0xFFE1F5FE),
                                  ],
                                ),
                                borderRadius: BorderRadius.circular(20),
                                border: Border.all(
                                  color: const Color(0xFF00B14F),
                                  width: 1.5,
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: const Color(0xFF00B14F).withOpacity(0.2),
                                    blurRadius: 6,
                                    offset: const Offset(0, 1),
                                  ),
                                ],
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Text('✨', style: TextStyle(fontSize: 13)),
                                  const SizedBox(width: 3),
                                  Text(
                                    'Ask AI',
                                    style: SuperAppTheme.labelSmall.copyWith(
                                      color: const Color(0xFF00796B),
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ],
                              ),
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
        ),

        // Slivers content padding
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 120),
          sliver: SliverList(
            delegate: SliverChildListDelegate([
              // SECTION 2: 4x2 SERVICE SQUIRCLE GRID
              _buildServiceSquircleGrid(context, ref),

              const SizedBox(height: 14),

              // SECTION 3: 3-CARD LIVE STATUS STRIP
              _buildLiveStatusStrip(balances),

              const SizedBox(height: 16),

              // SECTION 4: 3-MODE FULFILLMENT TOGGLE PILLS
              _buildFulfillmentToggleRow(ref, fulfillmentMode),

              const SizedBox(height: 16),

              // SECTION 5: PROMOTIONAL 3D HERO BANNER & HORIZONTAL YELLOW DEAL CARDS
              _buildPromoSection(context),

              const SizedBox(height: 20),

              // SECTION 6 Header: Featured Merchants & Stays in Bhubaneswar
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Top Spots in Bhubaneswar',
                    style: SuperAppTheme.titleLarge.copyWith(fontSize: 17),
                  ),
                  Text(
                    'See All (48)',
                    style: SuperAppTheme.bodySmall.copyWith(
                      color: SuperAppTheme.primaryEmerald,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
            ]),
          ),
        ),

        // SECTION 6: 2-COLUMN MASONRY MERCHANT & SPONSORED AD GRID
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 130),
          sliver: _buildStoreGrid(context),
        ),
      ],
    );
  }

  // ===========================================================================
  // SECTION 2: 4x2 SERVICE SQUIRCLE GRID (8 rounded squircle cards)
  // ===========================================================================
  Widget _buildServiceSquircleGrid(BuildContext context, WidgetRef ref) {
    final List<Map<String, dynamic>> services = [
      {
        'title': 'Rides',
        'subtitle': 'Cab/Auto',
        'emoji': '🚖',
        'color': const Color(0xFF00B14F),
        'onTap': () {
          Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const RidesBookingScreen()),
          );
        },
      },
      {
        'title': 'Food & Cafés',
        'subtitle': 'Order Now',
        'emoji': '🍔',
        'color': const Color(0xFFFF5722),
        'onTap': () {
          Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const FoodDiscoverScreen()),
          );
        },
      },
      {
        'title': 'Scan Table QR',
        'subtitle': 'Dine-In Pay',
        'emoji': '📱',
        'color': const Color(0xFF2979FF),
        'onTap': () {
          ref.read(fulfillmentModeProvider.notifier).state = FulfillmentMode.scanTableQr;
          Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const FoodDiscoverScreen()),
          );
        },
      },
      {
        'title': 'Hotels & Stays',
        'subtitle': 'Resorts & Inns',
        'emoji': '🏨',
        'color': const Color(0xFF00693E),
        'onTap': () {
          Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const StaysClinicsScreen(initialTab: 0)),
          );
        },
      },
      {
        'title': 'Clinics & Tokens',
        'subtitle': 'Doctor Queue',
        'emoji': '🩺',
        'color': const Color(0xFF00897B),
        'onTap': () {
          Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const StaysClinicsScreen(initialTab: 1)),
          );
        },
      },
      {
        'title': 'Local Mart',
        'subtitle': '15-Min Express',
        'emoji': '🥦',
        'color': const Color(0xFF43A047),
        'onTap': () {
          Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const LocalMartScreen()),
          );
        },
      },
      {
        'title': 'Loyalty Wallet',
        'subtitle': '1,250 Coins',
        'emoji': '🪙',
        'color': const Color(0xFFFFB300),
        'onTap': () {
          ref.read(navModeProvider.notifier).state = NavMode.superHome;
          ref.read(bottomNavIndexProvider.notifier).state = 1;
        },
      },
      {
        'title': 'All / POS Mode',
        'subtitle': 'Merchant ERP',
        'emoji': '⚡',
        'color': const Color(0xFF673AB7),
        'onTap': () {
          ref.read(appRoleProvider.notifier).state = AppRole.merchantPos;
          ref.read(navModeProvider.notifier).state = NavMode.merchantPos;
          ref.read(bottomNavIndexProvider.notifier).state = 0;
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('🧾 Switched to Merchant POS & ERP Mode!'),
              backgroundColor: SuperAppTheme.darkHeaderGreen,
            ),
          );
        },
      },
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      itemCount: services.length,
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 4,
        mainAxisSpacing: 10,
        crossAxisSpacing: 10,
        childAspectRatio: 0.85,
      ),
      itemBuilder: (context, index) {
        final s = services[index];
        return InkWell(
          onTap: s['onTap'] as VoidCallback,
          borderRadius: BorderRadius.circular(18),
          child: Container(
            decoration: BoxDecoration(
              color: SuperAppTheme.squircleMintTint,
              borderRadius: BorderRadius.circular(18),
              boxShadow: SuperAppTheme.softShadow,
              border: Border.all(
                color: const Color(0xFFC8E6C9).withOpacity(0.5),
                width: 1,
              ),
            ),
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                // 3D-styled Representation container
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.08),
                        blurRadius: 8,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  child: Center(
                    child: Text(
                      s['emoji'] as String,
                      style: const TextStyle(fontSize: 22),
                    ),
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  s['title'] as String,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: SuperAppTheme.titleMedium.copyWith(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(
                  s['subtitle'] as String,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: SuperAppTheme.bodySmall.copyWith(
                    fontSize: 9.5,
                    color: SuperAppTheme.textMuted,
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  // ===========================================================================
  // SECTION 3: 3-CARD LIVE STATUS STRIP
  // ===========================================================================
  Widget _buildLiveStatusStrip(UserBalanceState balances) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        boxShadow: SuperAppTheme.softShadow,
        border: Border.all(color: SuperAppTheme.dividerColor),
      ),
      child: Row(
        children: [
          // Card 1: Wallet
          Expanded(
            child: _buildStatusMiniCard(
              icon: Icons.account_balance_wallet_rounded,
              iconColor: SuperAppTheme.primaryEmerald,
              title: 'Wallet',
              value: '₹${balances.walletBalance.toStringAsFixed(2)}',
            ),
          ),
          Container(height: 36, width: 1, color: SuperAppTheme.dividerColor),

          // Card 2: Active Token
          Expanded(
            child: _buildStatusMiniCard(
              icon: Icons.confirmation_number_rounded,
              iconColor: const Color(0xFF0288D1),
              title: 'Active Token',
              value: balances.activeToken,
            ),
          ),
          Container(height: 36, width: 1, color: SuperAppTheme.dividerColor),

          // Card 3: Loyalty Points
          Expanded(
            child: _buildStatusMiniCard(
              icon: Icons.monetization_on_rounded,
              iconColor: SuperAppTheme.goldStar,
              title: 'Loyalty',
              value: '${balances.loyaltyCoins} Coins',
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusMiniCard({
    required IconData icon,
    required Color iconColor,
    required String title,
    required String value,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
      child: Row(
        children: [
          Icon(icon, color: iconColor, size: 20),
          const SizedBox(width: 6),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: SuperAppTheme.bodySmall.copyWith(
                    fontSize: 10,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                Text(
                  value,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: SuperAppTheme.titleMedium.copyWith(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    color: SuperAppTheme.textDark,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ===========================================================================
  // SECTION 4: 3-MODE FULFILLMENT TOGGLE PILLS
  // ===========================================================================
  Widget _buildFulfillmentToggleRow(WidgetRef ref, FulfillmentMode activeMode) {
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(
        color: Colors.grey.shade100,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Row(
        children: FulfillmentMode.values.map((mode) {
          final isSelected = activeMode == mode;
          return Expanded(
            child: GestureDetector(
              onTap: () {
                ref.read(fulfillmentModeProvider.notifier).state = mode;
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: const EdgeInsets.symmetric(vertical: 8),
                decoration: BoxDecoration(
                  color: isSelected ? SuperAppTheme.darkHeaderGreen : Colors.transparent,
                  borderRadius: BorderRadius.circular(20),
                  boxShadow: isSelected
                      ? [
                          BoxShadow(
                            color: SuperAppTheme.darkHeaderGreen.withOpacity(0.3),
                            blurRadius: 6,
                            offset: const Offset(0, 2),
                          ),
                        ]
                      : null,
                ),
                child: Center(
                  child: Text(
                    mode == FulfillmentMode.dineOut
                        ? '🏷️ Dine-Out: 50% Off'
                        : mode.label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      color: isSelected ? Colors.white : SuperAppTheme.textDark,
                      fontWeight: isSelected ? FontWeight.w700 : FontWeight.w600,
                      fontSize: 11.5,
                    ),
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  // ===========================================================================
  // SECTION 5: PROMOTIONAL 3D HERO BANNER & HORIZONTAL YELLOW DEAL CARDS
  // ===========================================================================
  Widget _buildPromoSection(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // 3D Hero Banner Card
        Container(
          width: double.infinity,
          height: 130,
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFF00B14F), Color(0xFF00693E)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(18),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF00B14F).withOpacity(0.35),
                blurRadius: 14,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: SuperAppTheme.warmYellowDeal,
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        'BHUBANESWAR SPECIAL',
                        style: SuperAppTheme.labelSmall.copyWith(
                          color: const Color(0xFF2E7D32),
                          fontWeight: FontWeight.w900,
                          fontSize: 9.5,
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Universal Coins on\nEvery Single Order',
                      style: SuperAppTheme.headlineMedium.copyWith(
                        color: Colors.white,
                        fontSize: 17,
                        height: 1.2,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Pay at Patia cafés, book cabs, get 10% back',
                      style: SuperAppTheme.bodySmall.copyWith(
                        color: Colors.white.withOpacity(0.9),
                        fontSize: 11,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              // 3D Badge Graphic
              Container(
                width: 75,
                height: 75,
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.15),
                  shape: BoxShape.circle,
                  border: Border.all(color: Colors.white.withOpacity(0.3), width: 2),
                ),
                child: const Center(
                  child: Text('🎁', style: TextStyle(fontSize: 38)),
                ),
              ),
            ],
          ),
        ),

        const SizedBox(height: 12),

        // Horizontal ListView of warm yellow (#FFD600) and orange deal cards
        SizedBox(
          height: 105,
          child: ListView(
            scrollDirection: Axis.horizontal,
            physics: const BouncingScrollPhysics(),
            children: [
              _buildYellowDealCard(
                icon: '🚕',
                title: '10% off All ride types',
                subtitle: 'Valid on Auto & Prime Cab',
                color: SuperAppTheme.warmYellowDeal,
                badge: '10% OFF',
              ),
              const SizedBox(width: 10),
              _buildYellowDealCard(
                icon: '🪙',
                title: 'Earn 50 Bonus Coins',
                subtitle: 'On every ride to Airport',
                color: const Color(0xFFFFE082),
                badge: '+50 COINS',
              ),
              const SizedBox(width: 10),
              _buildYellowDealCard(
                icon: '🏨',
                title: 'Exclusive Hotel Deals',
                subtitle: 'Mayfair & Swosti stays',
                color: SuperAppTheme.warmYellowDeal,
                badge: 'FLAT 20%',
              ),
              const SizedBox(width: 10),
              _buildYellowDealCard(
                icon: '🍲',
                title: 'Claypot Dalma Fest',
                subtitle: 'Master Canteen Hub',
                color: const Color(0xFFFFCC80),
                badge: 'BOGO',
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildYellowDealCard({
    required String icon,
    required String title,
    required String subtitle,
    required Color color,
    required String badge,
  }) {
    return Container(
      width: 190,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(18),
        boxShadow: SuperAppTheme.softShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(icon, style: const TextStyle(fontSize: 22)),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: SuperAppTheme.vibrantOrangeDeal,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  badge,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w900,
                    fontSize: 9,
                  ),
                ),
              ),
            ],
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: SuperAppTheme.titleMedium.copyWith(
                  fontSize: 13,
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF263238),
                ),
              ),
              Text(
                subtitle,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: SuperAppTheme.bodySmall.copyWith(
                  fontSize: 10.5,
                  color: const Color(0xFF455A64),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ===========================================================================
  // SECTION 6: 2-COLUMN MASONRY MERCHANT & SPONSORED AD GRID
  // ===========================================================================
  Widget _buildStoreGrid(BuildContext context) {
    final List<Map<String, dynamic>> stores = [
      {
        'name': 'Bocca Café - Master Canteen',
        'type': 'Artisan Coffee & Italian',
        'rating': 4.6,
        'distance': '0.8 km',
        'discount': '₹100 OFF',
        'isSponsored': true,
        'imageEmoji': '☕',
        'bgColor': const Color(0xFFD7CCC8),
      },
      {
        'name': 'Mayfair Lagoon Stay',
        'type': 'Luxury Eco Resort & Villa',
        'rating': 4.8,
        'distance': '2.1 km',
        'discount': '15% OFF BILL',
        'isSponsored': true,
        'imageEmoji': '🏨',
        'bgColor': const Color(0xFFC8E6C9),
      },
      {
        'name': 'Chilika Fresh Seafood - Patia',
        'type': 'Crab, Prawn & Fish Curries',
        'rating': 4.7,
        'distance': '0.5 km',
        'discount': '₹150 OFF',
        'isSponsored': false,
        'imageEmoji': '🦐',
        'bgColor': const Color(0xFFFFCCBC),
      },
      {
        'name': 'Swosti Premium Hotel',
        'type': 'Business Stay & Buffet',
        'rating': 4.5,
        'distance': '3.4 km',
        'discount': '20% OFF',
        'isSponsored': false,
        'imageEmoji': '🛎️',
        'bgColor': const Color(0xFFB3E5FC),
      },
      {
        'name': 'Dalma Authentic Cuisine',
        'type': 'Traditional Odia Thali',
        'rating': 4.9,
        'distance': '1.2 km',
        'discount': '10% OFF BILL',
        'isSponsored': true,
        'imageEmoji': '🍛',
        'bgColor': const Color(0xFFFFE082),
      },
      {
        'name': 'Apollo Clinic - Jaydev Vihar',
        'type': 'OPD & Super Specialty',
        'rating': 4.7,
        'distance': '2.8 km',
        'discount': 'TOKEN #08',
        'isSponsored': false,
        'imageEmoji': '🩺',
        'bgColor': const Color(0xFFE1BEE7),
      },
    ];

    return SliverGrid(
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        mainAxisSpacing: 12,
        crossAxisSpacing: 12,
        childAspectRatio: 0.72,
      ),
      delegate: SliverChildBuilderDelegate(
        (context, index) {
          final store = stores[index];
          return _buildStoreCard(context, store);
        },
        childCount: stores.length,
      ),
    );
  }

  Widget _buildStoreCard(BuildContext context, Map<String, dynamic> store) {
    return InkWell(
      onTap: () {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Selected ${store['name']}'),
            duration: const Duration(seconds: 1),
          ),
        );
      },
      borderRadius: BorderRadius.circular(18),
      child: Container(
        decoration: BoxDecoration(
          color: SuperAppTheme.surfaceWhite,
          borderRadius: BorderRadius.circular(18),
          boxShadow: SuperAppTheme.softShadow,
          border: Border.all(color: SuperAppTheme.dividerColor),
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Photo Container with Top-Left "Ad" Badge & Bottom-Left Discount Ribbon
            Expanded(
              flex: 55,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Container(
                    decoration: BoxDecoration(
                      color: store['bgColor'] as Color,
                      gradient: LinearGradient(
                        colors: [
                          store['bgColor'] as Color,
                          (store['bgColor'] as Color).withOpacity(0.7),
                        ],
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                      ),
                    ),
                    child: Center(
                      child: Text(
                        store['imageEmoji'] as String,
                        style: const TextStyle(fontSize: 48),
                      ),
                    ),
                  ),

                  // Top-Left dark translucent "Ad" badge (for sponsored stores)
                  if (store['isSponsored'] == true)
                    Positioned(
                      top: 8,
                      left: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: Colors.black.withOpacity(0.65),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: const Text(
                          'Ad',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 9.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),

                  // Bottom-Left orange discount ribbon
                  Positioned(
                    bottom: 0,
                    left: 0,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: const BoxDecoration(
                        color: SuperAppTheme.vibrantOrangeDeal,
                        borderRadius: BorderRadius.only(topRight: Radius.circular(8)),
                      ),
                      child: Text(
                        store['discount'] as String,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Store Info Details
            Expanded(
              flex: 45,
              child: Padding(
                padding: const EdgeInsets.all(10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          store['name'] as String,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: SuperAppTheme.titleMedium.copyWith(
                            fontSize: 12.5,
                            fontWeight: FontWeight.w700,
                            height: 1.2,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          store['type'] as String,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: SuperAppTheme.bodySmall.copyWith(fontSize: 10),
                        ),
                      ],
                    ),

                    // Gold star rating & Distance
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Row(
                          children: [
                            const Icon(
                              Icons.star_rounded,
                              color: SuperAppTheme.goldStar,
                              size: 15,
                            ),
                            const SizedBox(width: 2),
                            Text(
                              '${store['rating']}',
                              style: SuperAppTheme.titleMedium.copyWith(
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ],
                        ),
                        Row(
                          children: [
                            const Icon(
                              Icons.location_on_outlined,
                              color: SuperAppTheme.textMuted,
                              size: 13,
                            ),
                            const SizedBox(width: 1),
                            Text(
                              store['distance'] as String,
                              style: SuperAppTheme.bodySmall.copyWith(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
