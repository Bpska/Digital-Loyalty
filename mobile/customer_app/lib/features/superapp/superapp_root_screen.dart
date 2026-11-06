import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_models.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_controller.dart';
import 'package:scanloyal_customer/features/superapp/screens/super_home_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/super_welcome_screen.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';
import 'package:scanloyal_customer/features/superapp/widgets/dynamic_bottom_nav_bar.dart';
import 'package:uuid/uuid.dart';

class IsUserLoggedInNotifier extends Notifier<bool> {
  @override
  bool build() => true;
  @override
  set state(bool val) => super.state = val;
}

final isUserLoggedInProvider =
    NotifierProvider<IsUserLoggedInNotifier, bool>(IsUserLoggedInNotifier.new);

class SuperAppRootScreen extends ConsumerWidget {
  const SuperAppRootScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final sessionUser = ref.watch(sessionControllerProvider).value?.user;
    final isLoggedIn = ref.watch(isUserLoggedInProvider) || sessionUser != null;
    final activeRole = ref.watch(appRoleProvider);
    final activeTabIndex = ref.watch(bottomNavIndexProvider);

    if (!isLoggedIn) {
      return SuperWelcomeScreen(
        onAuthenticated: () {
          ref.read(isUserLoggedInProvider.notifier).state = true;
        },
      );
    }

    // Role-specific screens
    if (activeRole == AppRole.merchantPos) {
      return _buildMerchantPosView(context, ref, activeTabIndex);
    }

    if (activeRole == AppRole.driverPartner) {
      return _buildDriverPartnerView(context, ref, activeTabIndex);
    }

    // Default: Customer Super-Home Dashboard
    return const SuperHomeScreen();
  }

  // ---------------------------------------------------------------------------
  // MERCHANT POS / LIVE KOT MODE VIEW
  // ---------------------------------------------------------------------------
  Widget _buildMerchantPosView(BuildContext context, WidgetRef ref, int activeTab) {
    return Scaffold(
      backgroundColor: SuperAppTheme.backgroundLight,
      appBar: AppBar(
        backgroundColor: SuperAppTheme.primaryEmerald,
        foregroundColor: Colors.white,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Merchant POS & Live KOT',
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
            ),
            Text(
              'Store: Bocca Café - Master Canteen (Terminal #01)',
              style: TextStyle(fontSize: 11, color: Colors.white.withOpacity(0.9)),
            ),
          ],
        ),
        actions: [
          TextButton.icon(
            onPressed: () {
              ref.read(appRoleProvider.notifier).state = AppRole.customer;
              ref.read(navModeProvider.notifier).state = NavMode.superHome;
              ref.read(bottomNavIndexProvider.notifier).state = 0;
            },
            icon: const Icon(Icons.swap_horiz_rounded, color: Colors.white),
            label: const Text('Customer App', style: TextStyle(color: Colors.white, fontSize: 12)),
          ),
        ],
      ),
      body: activeTab == 1
          ? _buildLiveKotList(context)
          : activeTab == 2
              ? _buildStockErpView(context)
              : activeTab == 3
                  ? _buildDealerPoView(context)
                  : _buildFastPosBillingView(context, ref),
      bottomNavigationBar: const DynamicBottomNavBar(),
    );
  }

  Widget _buildFastPosBillingView(BuildContext context, WidgetRef ref) {
    final menuItems = [
      {'name': 'Espresso Double Shot', 'price': 120, 'code': 'BEV-01'},
      {'name': 'Caffe Latte (Large)', 'price': 180, 'code': 'BEV-02'},
      {'name': 'Odia Chenna Poda Cake', 'price': 150, 'code': 'DES-01'},
      {'name': 'Crispy Chicken Burger', 'price': 220, 'code': 'FOD-03'},
      {'name': 'Paneer Tikka Roll', 'price': 160, 'code': 'FOD-04'},
      {'name': 'Signature Cold Brew', 'price': 190, 'code': 'BEV-05'},
    ];

    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Fast POS Billing Grid', style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18)),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: SuperAppTheme.squircleMintTint,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: SuperAppTheme.primaryEmerald),
                ),
                child: const Text('Table #04 Active', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12, color: SuperAppTheme.darkHeaderGreen)),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Expanded(
            child: GridView.builder(
              itemCount: menuItems.length,
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                childAspectRatio: 1.3,
              ),
              itemBuilder: (context, index) {
                final item = menuItems[index];
                return InkWell(
                  onTap: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('Added ${item['name']} (₹${item['price']}) to Table #04 Bill!'),
                        duration: const Duration(seconds: 1),
                      ),
                    );
                  },
                  borderRadius: BorderRadius.circular(14),
                  child: Container(
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: Colors.grey.shade200),
                      boxShadow: SuperAppTheme.softShadow,
                    ),
                    padding: const EdgeInsets.all(12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          item['code'] as String,
                          style: const TextStyle(fontSize: 10, color: SuperAppTheme.textMuted, fontWeight: FontWeight.w700),
                        ),
                        Text(
                          item['name'] as String,
                          maxLines: 2,
                          style: SuperAppTheme.titleMedium.copyWith(fontSize: 13),
                        ),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              '₹${item['price']}',
                              style: SuperAppTheme.titleMedium.copyWith(
                                color: SuperAppTheme.primaryEmerald,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.all(4),
                              decoration: const BoxDecoration(
                                color: SuperAppTheme.primaryEmerald,
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(Icons.add, color: Colors.white, size: 14),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              boxShadow: SuperAppTheme.softShadow,
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Total Bill (Table #04)', style: TextStyle(fontSize: 11, color: SuperAppTheme.textMuted)),
                      Text('₹490.00 (3 items)', style: SuperAppTheme.titleLarge.copyWith(fontSize: 18, color: SuperAppTheme.textDark)),
                    ],
                  ),
                ),
                ElevatedButton.icon(
                  onPressed: () async {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('KOT #14 Dispatched to Kitchen & UPI Soundbox Paid!'),
                        backgroundColor: SuperAppTheme.primaryEmerald,
                      ),
                    );

                    try {
                      final orderingRepo = ref.read(orderingRepositoryProvider);
                      await orderingRepo.placeOrder(
                        tableNumber: 'Table #04',
                        items: const [
                          OrderCartItem(
                            menuItem: RestaurantMenuItem(
                              id: 'pos-bev-01',
                              name: 'Espresso Double Shot',
                              description: 'Rich dark roast',
                              price: 120.0,
                              category: 'Beverages',
                            ),
                            quantity: 1,
                          ),
                          OrderCartItem(
                            menuItem: RestaurantMenuItem(
                              id: 'pos-bev-02',
                              name: 'Caffe Latte (Large)',
                              description: 'Steamed milk with double shot espresso',
                              price: 180.0,
                              category: 'Beverages',
                            ),
                            quantity: 1,
                          ),
                          OrderCartItem(
                            menuItem: RestaurantMenuItem(
                              id: 'pos-des-01',
                              name: 'Odia Chenna Poda Cake',
                              description: 'Traditional caramelized cottage cheese cake',
                              price: 150.0,
                              category: 'Desserts',
                            ),
                            quantity: 1,
                          ),
                        ],
                        instructions: 'Merchant Counter Fast POS Terminal #01',
                        operationId: const Uuid().v4(),
                      );
                      debugPrint('POS invoice successfully persisted to backend database');
                    } catch (e) {
                      debugPrint('POS backend dispatch note: $e (local mode logged)');
                    }
                  },
                  icon: const Icon(Icons.print_rounded, size: 16),
                  label: const Text('Send KOT & Settle'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: SuperAppTheme.primaryEmerald,
                    foregroundColor: Colors.white,
                    shape: const StadiumBorder(),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLiveKotList(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _buildKotCard('KOT #104', 'Table #04 (Dine-In)', '2x Cold Brew, 1x Chenna Poda Cake', 'Active: 4 mins ago', true),
        _buildKotCard('KOT #103', 'GrabFood Delivery #GF-928', '2x Crispy Chicken Burger, 1x Large Fries', 'Ready for Pickup', false),
        _buildKotCard('KOT #102', 'Table #12 (Dine-In)', '1x Espresso, 2x Paneer Tikka Roll', 'Served', false),
      ],
    );
  }

  Widget _buildKotCard(String kotId, String table, String items, String status, bool isUrgent) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: isUrgent ? SuperAppTheme.vibrantOrangeDeal : Colors.grey.shade200),
        boxShadow: SuperAppTheme.softShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(kotId, style: SuperAppTheme.titleMedium.copyWith(fontWeight: FontWeight.w800)),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: isUrgent ? const Color(0xFFFFEBEE) : SuperAppTheme.squircleMintTint,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  status,
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    color: isUrgent ? Colors.red.shade800 : SuperAppTheme.darkHeaderGreen,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(table, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: SuperAppTheme.primaryEmerald)),
          const SizedBox(height: 4),
          Text(items, style: const TextStyle(fontSize: 12, color: SuperAppTheme.textDark)),
          const SizedBox(height: 10),
          Row(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              OutlinedButton(
                onPressed: () {},
                style: OutlinedButton.styleFrom(shape: const StadiumBorder()),
                child: const Text('Reprint', style: TextStyle(fontSize: 11)),
              ),
              const SizedBox(width: 8),
              ElevatedButton(
                onPressed: () {},
                style: ElevatedButton.styleFrom(
                  backgroundColor: SuperAppTheme.primaryEmerald,
                  foregroundColor: Colors.white,
                  shape: const StadiumBorder(),
                ),
                child: const Text('Accept KOT', style: TextStyle(fontSize: 11)),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildStockErpView(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Stock ERP & Raw Inventory', style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18)),
        const SizedBox(height: 12),
        _buildStockItem('Arabica Coffee Beans (AA Grade)', '14.5 kg left', 'Reorder threshold: 5 kg', false),
        _buildStockItem('Full Cream Milk Packs', '38 Liters left', 'Optimal Stock', false),
        _buildStockItem('Thermal Paper Rolls (80mm)', '2 rolls left', 'CRITICAL LOW STOCK', true),
      ],
    );
  }

  Widget _buildStockItem(String item, String qty, String note, bool isLow) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: isLow ? Colors.red.shade300 : Colors.grey.shade200),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(item, style: SuperAppTheme.titleMedium.copyWith(fontSize: 13)),
                Text(note, style: TextStyle(fontSize: 11, color: isLow ? Colors.red.shade700 : SuperAppTheme.textMuted)),
              ],
            ),
          ),
          Text(qty, style: SuperAppTheme.titleMedium.copyWith(fontWeight: FontWeight.w800, color: SuperAppTheme.textDark)),
        ],
      ),
    );
  }

  Widget _buildDealerPoView(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Dealer Purchase Orders (PO)', style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18)),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            boxShadow: SuperAppTheme.softShadow,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('PO #PO-2026-904', style: TextStyle(fontWeight: FontWeight.w800)),
              const Text('Supplier: Odisha Dairy & Provisions Hub, Mancheswar', style: TextStyle(fontSize: 12, color: SuperAppTheme.textMuted)),
              const Divider(height: 20),
              const Text('• 50L Toned Milk • 10kg Butter • 200 Paper Cups'),
              const SizedBox(height: 10),
              const Text('Status: In Transit (Dispatch ETA: 35 mins)', style: TextStyle(color: SuperAppTheme.primaryEmerald, fontWeight: FontWeight.w700)),
            ],
          ),
        ),
      ],
    );
  }

  // ---------------------------------------------------------------------------
  // DRIVER PARTNER MODE VIEW
  // ---------------------------------------------------------------------------
  Widget _buildDriverPartnerView(BuildContext context, WidgetRef ref, int activeTab) {
    return Scaffold(
      backgroundColor: SuperAppTheme.backgroundLight,
      appBar: AppBar(
        backgroundColor: const Color(0xFF1E293B),
        foregroundColor: Colors.white,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Driver Partner (🟢 Online)',
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
            ),
            Text(
              'Vehicle: OD-02-AB-4890 (EV Auto) • Patia Stand',
              style: TextStyle(fontSize: 11, color: Colors.white.withOpacity(0.85)),
            ),
          ],
        ),
        actions: [
          TextButton.icon(
            onPressed: () {
              ref.read(appRoleProvider.notifier).state = AppRole.customer;
              ref.read(navModeProvider.notifier).state = NavMode.superHome;
              ref.read(bottomNavIndexProvider.notifier).state = 0;
            },
            icon: const Icon(Icons.swap_horiz_rounded, color: Colors.white),
            label: const Text('Customer App', style: TextStyle(color: Colors.white, fontSize: 12)),
          ),
        ],
      ),
      body: activeTab == 1
          ? _buildDriverActiveTripView(context)
          : activeTab == 2
              ? _buildDriverEarningsView(context)
              : _buildDriverDutyMapView(context),
      bottomNavigationBar: const DynamicBottomNavBar(),
    );
  }

  Widget _buildDriverDutyMapView(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          // Live Map Placeholder Card
          Container(
            height: 280,
            width: double.infinity,
            decoration: BoxDecoration(
              color: const Color(0xFFE2E8F0),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: Colors.grey.shade300),
            ),
            child: Stack(
              children: [
                Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.map_rounded, size: 56, color: SuperAppTheme.primaryEmerald),
                      const SizedBox(height: 8),
                      Text('High Surge Zone: KIIT & Infocity', style: SuperAppTheme.titleMedium),
                      const Text('1.4x Surge pricing active in Patia', style: TextStyle(fontSize: 12, color: SuperAppTheme.textMuted)),
                    ],
                  ),
                ),
                Positioned(
                  bottom: 12,
                  right: 12,
                  child: FloatingActionButton.small(
                    onPressed: () {},
                    backgroundColor: Colors.white,
                    child: const Icon(Icons.my_location, color: SuperAppTheme.primaryEmerald),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          // Incoming Ride Request Card
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              boxShadow: SuperAppTheme.softShadow,
              border: Border.all(color: SuperAppTheme.primaryEmerald, width: 1.5),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.bolt, color: SuperAppTheme.warmYellowDeal),
                        Text('New Trip Request', style: SuperAppTheme.titleMedium.copyWith(fontWeight: FontWeight.w800)),
                      ],
                    ),
                    Text('₹185.00', style: SuperAppTheme.headlineMedium.copyWith(color: SuperAppTheme.primaryEmerald)),
                  ],
                ),
                const SizedBox(height: 8),
                const Text('📍 Pickup: KIIT Square Gate #03 (0.3 km away)'),
                const Text('🏁 Drop: Biju Patnaik Int\'l Airport (12.4 km)'),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: ElevatedButton(
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Trip Accepted! Navigating to KIIT Square...'),
                          backgroundColor: SuperAppTheme.primaryEmerald,
                        ),
                      );
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: SuperAppTheme.primaryEmerald,
                      foregroundColor: Colors.white,
                      shape: const StadiumBorder(),
                    ),
                    child: const Text('Accept Trip (15s)', style: TextStyle(fontWeight: FontWeight.w800)),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDriverActiveTripView(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Active Ride Details', style: SuperAppTheme.headlineMedium),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
              boxShadow: SuperAppTheme.softShadow,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text('Passenger: Subhashree M.', style: TextStyle(fontWeight: FontWeight.w700)),
                    Text('⭐ 4.9', style: TextStyle(fontWeight: FontWeight.w700)),
                  ],
                ),
                const Divider(height: 20),
                const Text('🟢 Pickup: KIIT Road, Patia'),
                const SizedBox(height: 6),
                const Text('🔴 Destination: Master Canteen Station'),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () {},
                        icon: const Icon(Icons.call, size: 16),
                        label: const Text('Call Rider'),
                        style: OutlinedButton.styleFrom(shape: const StadiumBorder()),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () {},
                        icon: const Icon(Icons.navigation, size: 16),
                        label: const Text('Navigate'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: SuperAppTheme.primaryEmerald,
                          foregroundColor: Colors.white,
                          shape: const StadiumBorder(),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDriverEarningsView(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Today\'s Earnings', style: SuperAppTheme.headlineMedium),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFF1E293B), Color(0xFF0F172A)],
            ),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Total Net Payout', style: TextStyle(color: Colors.white70, fontSize: 13)),
              const SizedBox(height: 4),
              const Text('₹1,420.50', style: TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w900)),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Completed Trips: 8', style: TextStyle(color: Colors.white70)),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: SuperAppTheme.primaryEmerald,
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Text('Instant UPI Withdrawal', style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700)),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}
