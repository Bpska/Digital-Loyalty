import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

class NavDestinationItem {
  final IconData icon;
  final IconData selectedIcon;
  final String label;
  final String? badge;

  const NavDestinationItem({
    required this.icon,
    required this.selectedIcon,
    required this.label,
    this.badge,
  });
}

class DynamicBottomNavBar extends ConsumerWidget {
  final ValueChanged<int>? onTabSelected;

  const DynamicBottomNavBar({
    super.key,
    this.onTabSelected,
  });

  List<NavDestinationItem> _getItemsForMode(NavMode mode) {
    switch (mode) {
      case NavMode.superHome:
        return const [
          NavDestinationItem(
            icon: Icons.home_outlined,
            selectedIcon: Icons.home_rounded,
            label: 'Home',
          ),
          NavDestinationItem(
            icon: Icons.account_balance_wallet_outlined,
            selectedIcon: Icons.account_balance_wallet_rounded,
            label: 'Payment/UPI',
          ),
          NavDestinationItem(
            icon: Icons.receipt_long_outlined,
            selectedIcon: Icons.receipt_long_rounded,
            label: 'Activity',
          ),
          NavDestinationItem(
            icon: Icons.chat_bubble_outline_rounded,
            selectedIcon: Icons.chat_bubble_rounded,
            label: 'Messages',
            badge: '2',
          ),
        ];

      case NavMode.foodDineIn:
        return const [
          NavDestinationItem(
            icon: Icons.restaurant_outlined,
            selectedIcon: Icons.restaurant_rounded,
            label: 'Discover',
          ),
          NavDestinationItem(
            icon: Icons.near_me_outlined,
            selectedIcon: Icons.near_me_rounded,
            label: 'Near Me',
          ),
          NavDestinationItem(
            icon: Icons.local_offer_outlined,
            selectedIcon: Icons.local_offer_rounded,
            label: 'Offers',
          ),
          NavDestinationItem(
            icon: Icons.shopping_bag_outlined,
            selectedIcon: Icons.shopping_bag_rounded,
            label: 'Cart',
            badge: '1',
          ),
        ];

      case NavMode.hotelsClinics:
        return const [
          NavDestinationItem(
            icon: Icons.search_rounded,
            selectedIcon: Icons.search_rounded,
            label: 'Search',
          ),
          NavDestinationItem(
            icon: Icons.language_rounded,
            selectedIcon: Icons.language_rounded,
            label: 'Language',
          ),
          NavDestinationItem(
            icon: Icons.hotel_rounded,
            selectedIcon: Icons.hotel_rounded,
            label: 'Stays/Tokens',
          ),
          NavDestinationItem(
            icon: Icons.favorite_border_rounded,
            selectedIcon: Icons.favorite_rounded,
            label: 'Favorites',
          ),
        ];

      case NavMode.merchantPos:
        return const [
          NavDestinationItem(
            icon: Icons.point_of_sale_rounded,
            selectedIcon: Icons.point_of_sale_rounded,
            label: 'Fast POS',
          ),
          NavDestinationItem(
            icon: Icons.notifications_active_outlined,
            selectedIcon: Icons.notifications_active_rounded,
            label: 'Live KOT',
            badge: '4',
          ),
          NavDestinationItem(
            icon: Icons.inventory_2_outlined,
            selectedIcon: Icons.inventory_2_rounded,
            label: 'Stock ERP',
          ),
          NavDestinationItem(
            icon: Icons.local_shipping_outlined,
            selectedIcon: Icons.local_shipping_rounded,
            label: 'Dealer PO',
          ),
        ];

      case NavMode.driverPartner:
        return const [
          NavDestinationItem(
            icon: Icons.map_outlined,
            selectedIcon: Icons.map_rounded,
            label: 'Duty Map',
          ),
          NavDestinationItem(
            icon: Icons.navigation_rounded,
            selectedIcon: Icons.navigation_rounded,
            label: 'Active Trip',
            badge: 'LIVE',
          ),
          NavDestinationItem(
            icon: Icons.payments_outlined,
            selectedIcon: Icons.payments_rounded,
            label: 'Earnings',
          ),
        ];
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final navMode = ref.watch(navModeProvider);
    final selectedIndex = ref.watch(bottomNavIndexProvider);
    final items = _getItemsForMode(navMode);
    final safeIndex = selectedIndex >= items.length ? 0 : selectedIndex;

    return Container(
      decoration: BoxDecoration(
        color: SuperAppTheme.surfaceWhite,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.06),
            blurRadius: 16,
            offset: const Offset(0, -4),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: List.generate(items.length, (index) {
              final item = items[index];
              final isSelected = safeIndex == index;

              return Expanded(
                child: InkWell(
                  onTap: () {
                    ref.read(bottomNavIndexProvider.notifier).state = index;
                    onTabSelected?.call(index);
                  },
                  borderRadius: BorderRadius.circular(12),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Stack(
                          clipBehavior: Clip.none,
                          children: [
                            AnimatedContainer(
                              duration: const Duration(milliseconds: 200),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 16,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: isSelected
                                    ? SuperAppTheme.squircleMintTint
                                    : Colors.transparent,
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: Icon(
                                isSelected ? item.selectedIcon : item.icon,
                                size: 23,
                                color: isSelected
                                    ? SuperAppTheme.primaryEmerald
                                    : SuperAppTheme.textMuted,
                              ),
                            ),
                            if (item.badge != null)
                              Positioned(
                                top: -2,
                                right: 6,
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 5,
                                    vertical: 1.5,
                                  ),
                                  decoration: BoxDecoration(
                                    color: SuperAppTheme.vibrantOrangeDeal,
                                    borderRadius: BorderRadius.circular(10),
                                    border: Border.all(
                                      color: Colors.white,
                                      width: 1.5,
                                    ),
                                  ),
                                  child: Text(
                                    item.badge!,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 9,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 3),
                        Text(
                          item.label,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                            color: isSelected
                                ? SuperAppTheme.primaryEmerald
                                : SuperAppTheme.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            }),
          ),
        ),
      ),
    );
  }
}
