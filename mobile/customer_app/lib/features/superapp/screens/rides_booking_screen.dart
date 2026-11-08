import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

class RidesBookingScreen extends ConsumerStatefulWidget {
  const RidesBookingScreen({super.key});

  @override
  ConsumerState<RidesBookingScreen> createState() => _RidesBookingScreenState();
}

class _RidesBookingScreenState extends ConsumerState<RidesBookingScreen> {
  int _selectedVehicle = 1; // Default to City Auto
  bool _useCoins = true;

  final List<Map<String, dynamic>> _vehicles = [
    {
      'name': 'SuperMoto',
      'emoji': '🛵',
      'eta': '2 mins away',
      'price': 65,
      'discountPrice': 55,
      'tag': 'Fastest in traffic',
    },
    {
      'name': 'City Auto (Bhubaneswar)',
      'emoji': '🛺',
      'eta': '3 mins away',
      'price': 130,
      'discountPrice': 115,
      'tag': 'Most Popular • 10% OFF',
    },
    {
      'name': 'Green EV Cab',
      'emoji': '⚡',
      'eta': '4 mins away',
      'price': 190,
      'discountPrice': 175,
      'tag': 'Zero Emission • AC',
    },
    {
      'name': 'Prime Sedan (AC)',
      'emoji': '🚗',
      'eta': '5 mins away',
      'price': 240,
      'discountPrice': 220,
      'tag': 'Spacious • Top Rated Drivers',
    },
  ];

  @override
  Widget build(BuildContext context) {
    final selectedRide = _vehicles[_selectedVehicle];
    final fare = _useCoins ? selectedRide['discountPrice'] : selectedRide['price'];

    return Scaffold(
      backgroundColor: SuperAppTheme.backgroundLight,
      appBar: AppBar(
        backgroundColor: SuperAppTheme.topBarPastelTeal,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: SuperAppTheme.textDark),
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else if (Navigator.of(context).canPop()) {
              Navigator.of(context).pop();
            } else {
              context.go('/');
            }
          },
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('SuperApp Rides', style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18)),
            const Text('Fast Cab & Auto in Bhubaneswar', style: TextStyle(fontSize: 11, color: SuperAppTheme.textMuted)),
          ],
        ),
      ),
      body: Column(
        children: [
          // Simulated Route Map Header
          Container(
            height: 180,
            width: double.infinity,
            color: const Color(0xFFE2E8F0),
            child: Stack(
              children: [
                Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.navigation_rounded, size: 48, color: SuperAppTheme.primaryEmerald),
                      const SizedBox(height: 6),
                      Text('Route: 12.4 km • Est. 26 mins', style: SuperAppTheme.titleMedium),
                      const Text('Patia Gate #3 ➔ Biju Patnaik Airport (BBI)', style: TextStyle(fontSize: 11.5, color: SuperAppTheme.textMuted)),
                    ],
                  ),
                ),
                Positioned(
                  top: 12,
                  right: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: SuperAppTheme.surfaceWhite,
                      borderRadius: BorderRadius.circular(14),
                      boxShadow: SuperAppTheme.softShadow,
                    ),
                    child: const Row(
                      children: [
                        Icon(Icons.shield_rounded, color: SuperAppTheme.primaryEmerald, size: 14),
                        SizedBox(width: 4),
                        Text('RideSafe Verified', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700)),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Pickup & Drop address pills
          Container(
            color: SuperAppTheme.surfaceWhite,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Column(
              children: [
                Row(
                  children: [
                    const Icon(Icons.trip_origin_rounded, color: SuperAppTheme.primaryEmerald, size: 18),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Pickup: Patia Square, Near KIIT Gate #03',
                        style: SuperAppTheme.titleMedium.copyWith(fontSize: 13),
                      ),
                    ),
                  ],
                ),
                Padding(
                  padding: const EdgeInsets.only(left: 8),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Container(height: 14, width: 2, color: SuperAppTheme.dividerColor),
                  ),
                ),
                Row(
                  children: [
                    const Icon(Icons.location_on_rounded, color: SuperAppTheme.vibrantOrangeDeal, size: 18),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Drop: Biju Patnaik International Airport (Terminal 1)',
                        style: SuperAppTheme.titleMedium.copyWith(fontSize: 13),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          const Divider(height: 1),

          // Vehicle Selector List
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              itemCount: _vehicles.length,
              itemBuilder: (context, index) {
                final v = _vehicles[index];
                final isSelected = _selectedVehicle == index;

                return GestureDetector(
                  onTap: () => setState(() => _selectedVehicle = index),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: isSelected ? SuperAppTheme.squircleMintTint : SuperAppTheme.surfaceWhite,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: isSelected ? SuperAppTheme.primaryEmerald : SuperAppTheme.dividerColor,
                        width: isSelected ? 1.8 : 1,
                      ),
                      boxShadow: SuperAppTheme.softShadow,
                    ),
                    child: Row(
                      children: [
                        Text(v['emoji'] as String, style: const TextStyle(fontSize: 32)),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Text(
                                    v['name'] as String,
                                    style: SuperAppTheme.titleMedium.copyWith(fontSize: 14),
                                  ),
                                  const SizedBox(width: 6),
                                  Text(
                                    v['eta'] as String,
                                    style: const TextStyle(fontSize: 11, color: SuperAppTheme.textMuted),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 2),
                              Text(
                                v['tag'] as String,
                                style: const TextStyle(fontSize: 10.5, color: SuperAppTheme.darkHeaderGreen, fontWeight: FontWeight.w600),
                              ),
                            ],
                          ),
                        ),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              '₹${_useCoins ? v['discountPrice'] : v['price']}',
                              style: SuperAppTheme.titleLarge.copyWith(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: SuperAppTheme.textDark,
                              ),
                            ),
                            if (_useCoins)
                              Text(
                                '₹${v['price']}',
                                style: const TextStyle(
                                  fontSize: 11,
                                  decoration: TextDecoration.lineThrough,
                                  color: SuperAppTheme.textLight,
                                ),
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

          // Bottom Booking Tray
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: SuperAppTheme.surfaceWhite,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.08),
                  blurRadius: 12,
                  offset: const Offset(0, -4),
                ),
              ],
            ),
            child: SafeArea(
              top: false,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Coins discount switch row
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Text('🪙', style: TextStyle(fontSize: 18)),
                          const SizedBox(width: 6),
                          const Text(
                            'Use 50 Universal Coins (Save ₹15)',
                            style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                          ),
                        ],
                      ),
                      Switch(
                        value: _useCoins,
                        activeColor: SuperAppTheme.primaryEmerald,
                        onChanged: (val) => setState(() => _useCoins = val),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  SizedBox(
                    width: double.infinity,
                    height: 52,
                    child: ElevatedButton(
                      onPressed: () {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(
                              '🚖 ${selectedRide['name']} booked for ₹$fare! Driver arriving in ${selectedRide['eta']}.',
                            ),
                            backgroundColor: SuperAppTheme.primaryEmerald,
                          ),
                        );
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: SuperAppTheme.primaryEmerald,
                        foregroundColor: Colors.white,
                        shape: const StadiumBorder(),
                        elevation: 4,
                      ),
                      child: Text(
                        'Book ${selectedRide['name']} • ₹$fare',
                        style: SuperAppTheme.titleLarge.copyWith(
                          color: Colors.white,
                          fontWeight: FontWeight.w800,
                          fontSize: 16,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
