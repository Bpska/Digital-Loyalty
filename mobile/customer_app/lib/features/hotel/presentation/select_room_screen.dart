import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/hotel/data/nest_hotel_repository.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

final class SelectRoomScreen extends ConsumerWidget {
  const SelectRoomScreen({super.key, this.hotelId = ''});
  final String hotelId;

  static const List<Map<String, dynamic>> _fallbackRooms = [
    {
      'id': 'room-type-deluxe-ac',
      'name': 'Classic Deluxe AC Room',
      'description': '1 King Bed • 280 sq ft • City / Garden View. Air Conditioning, Geyser, TV, Free High-Speed Wi-Fi.',
      'image': 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
      'amenities': ['King Bed', 'AC', 'Free Wi-Fi', 'TV', 'Geyser', 'Housekeeping'],
      'ratePlans': [
        {
          'ratePlan': {
            'id': 'plan-deluxe-ep',
            'name': 'Room Only (European Plan)',
            'price': 2499,
            'originalPrice': 3200,
            'discount': '22% OFF',
          }
        },
        {
          'ratePlan': {
            'id': 'plan-deluxe-cp',
            'name': 'Room + Free Buffet Breakfast (CP)',
            'price': 2899,
            'originalPrice': 3600,
            'discount': '20% OFF',
          }
        }
      ]
    },
    {
      'id': 'room-type-exec-suite',
      'name': 'Executive Suite & Living Lounge',
      'description': '1 Super King Bed • 450 sq ft • Sea Breeze Balcony. Living area, Bathtub, Smart TV, Mini-bar.',
      'image': 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
      'amenities': ['Super King Bed', 'Balcony', 'Bathtub', 'Smart TV', 'Free Breakfast', 'Lounge Access'],
      'ratePlans': [
        {
          'ratePlan': {
            'id': 'plan-exec-cp',
            'name': 'Suite + Complimentary Breakfast & Hi-Tea',
            'price': 3999,
            'originalPrice': 5000,
            'discount': '20% OFF',
          }
        }
      ]
    },
    {
      'id': 'room-type-family-grand',
      'name': 'Grand Presidential Family Suite',
      'description': '2 King Beds • 650 sq ft • Oceanfront View. 2 Private Bathrooms, Jacuzzi, Butler Service, All-Inclusive.',
      'image': 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
      'amenities': ['2 King Beds', 'Oceanfront', 'Jacuzzi', '2 Bathrooms', 'All Meals', '24/7 Butler'],
      'ratePlans': [
        {
          'ratePlan': {
            'id': 'plan-presidential-ai',
            'name': 'Presidential All-Inclusive (Breakfast + Lunch + Dinner)',
            'price': 5800,
            'originalPrice': 7200,
            'discount': 'Flat ₹1400 OFF',
          }
        }
      ]
    }
  ];

  void _handleBack(BuildContext context) {
    if (context.canPop()) {
      context.pop();
    } else if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    } else {
      context.go('/');
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final effectiveHotelId = hotelId.isNotEmpty ? hotelId : '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

    return PopScope(
      canPop: true,
      onPopInvokedWithResult: (didPop, result) {
        if (didPop) return;
        _handleBack(context);
      },
      child: Scaffold(
        backgroundColor: SuperAppTheme.backgroundLight,
        appBar: AppBar(
          leading: IconButton(
            icon: const Icon(Icons.arrow_back, color: Colors.white),
            onPressed: () => _handleBack(context),
          ),
          title: const Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Select Room & Rate Plan', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Colors.white)),
              Text('Instant Confirmation • OYO / HeyLane Assured', style: TextStyle(fontSize: 10, color: Colors.white70)),
            ],
          ),
          backgroundColor: SuperAppTheme.darkHeaderGreen,
          foregroundColor: Colors.white,
          elevation: 0,
        ),
      body: FutureBuilder<Map<String, dynamic>>(
        future: ref.read(hotelRepositoryProvider) is NestHotelRepository
            ? (ref.read(hotelRepositoryProvider) as NestHotelRepository)
                  .getRoomOptions(effectiveHotelId)
                  .catchError((_) => <String, dynamic>{'roomTypes': <dynamic>[]})
            : Future.value(<String, dynamic>{'roomTypes': <dynamic>[]}),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator(color: SuperAppTheme.primaryEmerald));
          }

          final dynamic rawRoomTypes = snapshot.data?['roomTypes'];
          List<dynamic> roomTypes = [];
          if (rawRoomTypes is List && rawRoomTypes.isNotEmpty) {
            roomTypes = rawRoomTypes;
          } else if (hotelId == 'prop-001') {
            roomTypes = [];
          } else {
            roomTypes = _fallbackRooms;
          }

          if (roomTypes.isEmpty) {
            return const Center(child: Text('No rooms are available for this hotel.'));
          }

          return ListView.builder(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
            itemCount: roomTypes.length,
            itemBuilder: (context, index) {
              final room = roomTypes[index];
              if (room is! Map<String, dynamic>) return const SizedBox.shrink();

              final roomName = room['name']?.toString() ?? 'Deluxe Room';
              final roomDesc = room['description']?.toString() ?? 'Air-conditioned room with premium amenities';
              final roomImg = room['image']?.toString() ?? 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80';
              final rawPlans = room['ratePlans'] as List<dynamic>? ?? [];
              final amenities = (room['amenities'] as List<dynamic>?)?.map((e) => e.toString()).toList() ??
                  ['King Bed', 'AC', 'Free Wi-Fi', 'TV', 'Geyser'];

              final plans = rawPlans.isNotEmpty
                  ? rawPlans
                  : [
                      {
                        'ratePlan': {
                          'id': 'plan-std',
                          'name': 'Standard Room Only',
                          'price': 2499,
                          'discount': '20% OFF'
                        }
                      }
                    ];

              return Container(
                margin: const EdgeInsets.only(bottom: 20),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(18),
                  boxShadow: SuperAppTheme.softShadow,
                  border: Border.all(color: SuperAppTheme.dividerColor),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Room Image Header with Badges
                    Stack(
                      children: [
                        ClipRRect(
                          borderRadius: const BorderRadius.vertical(top: Radius.circular(18)),
                          child: Image.network(
                            roomImg,
                            height: 180,
                            width: double.infinity,
                            fit: BoxFit.cover,
                            errorBuilder: (_, __, ___) => Container(
                              height: 180,
                              color: SuperAppTheme.squircleMintTint,
                              child: const Center(
                                child: Icon(Icons.hotel_rounded, size: 64, color: SuperAppTheme.primaryEmerald),
                              ),
                            ),
                          ),
                        ),
                        Positioned(
                          top: 12,
                          left: 12,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: SuperAppTheme.primaryEmerald,
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.verified_rounded, color: Colors.white, size: 12),
                                SizedBox(width: 4),
                                Text('OYO / HEYLANE ASSURED', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800)),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),

                    Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            roomName,
                            style: SuperAppTheme.headlineMedium.copyWith(fontSize: 17, fontWeight: FontWeight.w800),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            roomDesc,
                            style: SuperAppTheme.bodySmall.copyWith(color: SuperAppTheme.textLight, height: 1.3),
                          ),
                          const SizedBox(height: 12),

                          // Amenity Pills
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: amenities.take(5).map((a) {
                              return Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                decoration: BoxDecoration(
                                  color: Colors.grey.shade100,
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    const Icon(Icons.check_circle_outline_rounded, size: 12, color: SuperAppTheme.primaryEmerald),
                                    const SizedBox(width: 4),
                                    Text(a, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: SuperAppTheme.textDark)),
                                  ],
                                ),
                              );
                            }).toList(),
                          ),

                          const Divider(height: 28),

                          const Text(
                            'SELECT A RATE PLAN',
                            style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: SuperAppTheme.textMuted, letterSpacing: 0.5),
                          ),
                          const SizedBox(height: 10),

                          // Rate Plans List
                          for (final entry in plans)
                            if (entry is Map<String, dynamic> && entry['ratePlan'] is Map<String, dynamic>)
                              () {
                                final plan = entry['ratePlan'] as Map<String, dynamic>;
                                final planName = plan['name']?.toString() ?? 'Standard Rate';
                                final price = plan['price'] ?? 2499;
                                final originalPrice = plan['originalPrice'] ?? ((price is num ? price : 2499) * 1.25).toInt();
                                final discount = plan['discount']?.toString() ?? '20% OFF';
                                final roomId = room['id']?.toString() ?? 'deluxe';
                                final planId = plan['id']?.toString() ?? 'ep';

                                return Container(
                                  margin: const EdgeInsets.only(bottom: 10),
                                  padding: const EdgeInsets.all(12),
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(12),
                                    border: Border.all(color: SuperAppTheme.primaryEmerald.withValues(alpha: 0.35)),
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Text(
                                              planName,
                                              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: SuperAppTheme.textDark),
                                            ),
                                            const SizedBox(height: 4),
                                            Row(
                                              children: [
                                                Text(
                                                  '₹$price',
                                                  style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: SuperAppTheme.primaryEmerald),
                                                ),
                                                const SizedBox(width: 6),
                                                Text(
                                                  '₹$originalPrice',
                                                  style: const TextStyle(
                                                    fontSize: 12,
                                                    color: Colors.grey,
                                                    decoration: TextDecoration.lineThrough,
                                                  ),
                                                ),
                                                const SizedBox(width: 6),
                                                Container(
                                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                                  decoration: BoxDecoration(
                                                    color: SuperAppTheme.vibrantOrangeDeal.withValues(alpha: 0.12),
                                                    borderRadius: BorderRadius.circular(4),
                                                  ),
                                                  child: Text(
                                                    discount,
                                                    style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: SuperAppTheme.vibrantOrangeDeal),
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ],
                                        ),
                                      ),
                                      ElevatedButton(
                                        onPressed: () {
                                          context.push('/hotel/book/${effectiveHotelId}_${roomId}_$planId');
                                        },
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: SuperAppTheme.primaryEmerald,
                                          foregroundColor: Colors.white,
                                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                        ),
                                        child: const Text('Book Room', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
                                      ),
                                    ],
                                  ),
                                );
                              }(),
                        ],
                      ),
                    ),
                  ],
                ),
              );
            },
          );
        },
      ),
    ),
    );
  }
}
