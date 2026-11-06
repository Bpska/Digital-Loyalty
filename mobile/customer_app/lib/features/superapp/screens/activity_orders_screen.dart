import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/history/presentation/history_controller.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

class ActivityOrdersScreen extends ConsumerStatefulWidget {
  const ActivityOrdersScreen({super.key});

  @override
  ConsumerState<ActivityOrdersScreen> createState() => _ActivityOrdersScreenState();
}

class _ActivityOrdersScreenState extends ConsumerState<ActivityOrdersScreen> {
  int _selectedFilter = 0;
  final List<String> _filters = ['All', 'Food & Dine-In', 'Rides', 'Stays', 'Doctor Tokens'];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      try {
        ref.read(historyRepositoryProvider).load();
      } catch (_) {}
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: SuperAppTheme.backgroundLight,
      appBar: AppBar(
        backgroundColor: SuperAppTheme.topBarPastelTeal,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: SuperAppTheme.darkHeaderGreen),
          onPressed: () {
            ref.read(bottomNavIndexProvider.notifier).state = 0;
            if (Navigator.of(context).canPop()) {
              Navigator.of(context).pop();
            } else if (context.canPop()) {
              context.pop();
            }
          },
        ),
        title: Text('Activity & Bookings', style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18)),
        actions: [
          IconButton(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Downloading Consolidated Odisha Activity Statement')),
              );
            },
            icon: const Icon(Icons.download_rounded, color: SuperAppTheme.darkHeaderGreen),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 100),
        physics: const BouncingScrollPhysics(),
        children: [
          // Filter Horizontal Pills
          SizedBox(
            height: 38,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _filters.length,
              separatorBuilder: (_, __) => const SizedBox(width: 8),
              itemBuilder: (context, index) {
                final isSelected = _selectedFilter == index;
                return GestureDetector(
                  onTap: () => setState(() => _selectedFilter = index),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                    decoration: BoxDecoration(
                      color: isSelected ? SuperAppTheme.darkHeaderGreen : SuperAppTheme.surfaceWhite,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: isSelected ? SuperAppTheme.darkHeaderGreen : SuperAppTheme.dividerColor,
                      ),
                      boxShadow: isSelected ? SuperAppTheme.softShadow : null,
                    ),
                    child: Center(
                      child: Text(
                        _filters[index],
                        style: TextStyle(
                          color: isSelected ? Colors.white : SuperAppTheme.textDark,
                          fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),

          const SizedBox(height: 16),

          // LIVE / ACTIVE BOOKINGS SECTION
          Row(
            children: [
              Container(
                width: 8,
                height: 8,
                decoration: const BoxDecoration(
                  color: SuperAppTheme.primaryEmerald,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 6),
              Text('In Progress (2)', style: SuperAppTheme.titleLarge.copyWith(fontSize: 15)),
            ],
          ),
          const SizedBox(height: 10),

          // Live Card 1: Table #04 Dine-In (Bocca Café)
          _buildLiveActivityCard(
            context,
            icon: '🍽️',
            title: 'Table #04 - Bocca Café (Master Canteen)',
            subtitle: '2x Cold Brew, 1x Chenna Poda Cake',
            status: 'PREPARING (EST. 6 MINS)',
            statusColor: SuperAppTheme.primaryEmerald,
            price: '₹490.00',
            actionText: 'View Table Bill & Menu',
          ),

          const SizedBox(height: 10),

          // Live Card 2: Doctor Token (Apollo Jaydev Vihar)
          _buildLiveActivityCard(
            context,
            icon: '🩺',
            title: 'Token #14 • Apollo Clinic (Jaydev Vihar)',
            subtitle: 'Dr. P. Mohapatra (Cardiology) • 3 patients ahead',
            status: 'NOW SERVING: TOKEN #11',
            statusColor: SuperAppTheme.vibrantOrangeDeal,
            price: 'Token Active',
            actionText: 'Track Live Queue',
          ),

          const SizedBox(height: 22),

          // PAST ACTIVITY SECTION
          Text('Past Trips & Orders', style: SuperAppTheme.titleLarge.copyWith(fontSize: 15)),
          const SizedBox(height: 10),

          _buildPastActivityCard(
            context,
            icon: '🚖',
            title: 'City Auto (Patia to BBI Airport)',
            date: 'Yesterday, 4:20 PM',
            details: '12.4 km • Driver: Rajesh Sahu (OD-02-AB-4890)',
            amount: '₹180.00',
            rating: '⭐ 5.0 (Great ride)',
            coinsEarned: '+18 Coins',
          ),

          _buildPastActivityCard(
            context,
            icon: '🏨',
            title: 'Mayfair Lagoon Staycation',
            date: '18 Oct - 20 Oct 2026',
            details: 'Executive Suite • 2 Nights (Breakfast included)',
            amount: '₹8,500.00',
            rating: '⭐ 5.0',
            coinsEarned: '+850 Coins',
          ),

          _buildPastActivityCard(
            context,
            icon: '🍲',
            title: 'Dalma Authentic Odia Cuisine',
            date: '15 Oct 2026, 8:15 PM',
            details: '2x Special Veg Thali, 1x Mutton Kassa (Delivery)',
            amount: '₹620.00',
            rating: '⭐ 4.8',
            coinsEarned: '+62 Coins',
          ),

          _buildPastActivityCard(
            context,
            icon: '🥦',
            title: 'Local Mart Express (Patia)',
            date: '12 Oct 2026, 10:00 AM',
            details: 'Fresh Chenna 500g, Milk 2L, Brown Bread',
            amount: '₹265.00',
            rating: '⭐ 5.0',
            coinsEarned: '+26 Coins',
          ),
        ],
      ),
    );
  }

  Widget _buildLiveActivityCard(
    BuildContext context, {
    required String icon,
    required String title,
    required String subtitle,
    required String status,
    required Color statusColor,
    required String price,
    required String actionText,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: SuperAppTheme.surfaceWhite,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: statusColor.withOpacity(0.5), width: 1.5),
        boxShadow: [
          BoxShadow(
            color: statusColor.withOpacity(0.08),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: statusColor.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  status,
                  style: TextStyle(
                    color: statusColor,
                    fontWeight: FontWeight.w800,
                    fontSize: 10.5,
                    letterSpacing: 0.5,
                  ),
                ),
              ),
              Text(
                price,
                style: SuperAppTheme.titleMedium.copyWith(
                  fontWeight: FontWeight.w800,
                  color: SuperAppTheme.textDark,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Text(icon, style: const TextStyle(fontSize: 26)),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: SuperAppTheme.titleMedium.copyWith(fontSize: 13.5)),
                    const SizedBox(height: 2),
                    Text(subtitle, style: SuperAppTheme.bodySmall),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            height: 38,
            child: ElevatedButton(
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Opening details for: $title')),
                );
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: statusColor,
                foregroundColor: Colors.white,
                shape: const StadiumBorder(),
                elevation: 0,
              ),
              child: Text(actionText, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPastActivityCard(
    BuildContext context, {
    required String icon,
    required String title,
    required String date,
    required String details,
    required String amount,
    required String rating,
    required String coinsEarned,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: SuperAppTheme.surfaceWhite,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: SuperAppTheme.dividerColor),
        boxShadow: SuperAppTheme.softShadow,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(icon, style: const TextStyle(fontSize: 22)),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: SuperAppTheme.titleMedium.copyWith(fontSize: 13)),
                    Text(date, style: const TextStyle(fontSize: 10.5, color: SuperAppTheme.textLight)),
                  ],
                ),
              ),
              Text(
                amount,
                style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Text(details, style: SuperAppTheme.bodySmall.copyWith(fontSize: 11)),
          const Divider(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Text(rating, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700)),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFF9C4),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: Text(
                      coinsEarned,
                      style: const TextStyle(color: Color(0xFFE65100), fontSize: 9.5, fontWeight: FontWeight.w800),
                    ),
                  ),
                ],
              ),
              OutlinedButton(
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text('Re-order initiated for $title')),
                  );
                },
                style: OutlinedButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 0),
                  minimumSize: const Size(0, 30),
                  side: const BorderSide(color: SuperAppTheme.primaryEmerald),
                  shape: const StadiumBorder(),
                ),
                child: const Text('Re-order', style: TextStyle(fontSize: 11, color: SuperAppTheme.primaryEmerald)),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
