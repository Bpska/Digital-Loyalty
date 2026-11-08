import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/hotel/presentation/hotel_booking_controller.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

class StaysClinicsScreen extends ConsumerStatefulWidget {
  final int initialTab;
  const StaysClinicsScreen({super.key, this.initialTab = 0});

  @override
  ConsumerState<StaysClinicsScreen> createState() => _StaysClinicsScreenState();
}

class _StaysClinicsScreenState extends ConsumerState<StaysClinicsScreen> {
  late int _activeTab;

  @override
  void initState() {
    super.initState();
    _activeTab = widget.initialTab;
  }

  final List<Map<String, dynamic>> _hotels = [
    {
      'propertyId': '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
      'name': 'Hotel Kalinga Residency, Puri',
      'location': 'VIP Road, Near Golden Beach, Puri',
      'rating': 4.9,
      'reviews': 1420,
      'price': 2499,
      'originalPrice': 3200,
      'discount': '22% OFF',
      'emoji': '🏖️',
      'tags': ['Beachfront Access', 'Ocean Suites', 'Free Breakfast (CP)'],
      'isLiveDb': true,
    },
    {
      'propertyId': 'mayfair-lagoon-bbsr',
      'name': 'Mayfair Lagoon Staycation',
      'location': 'Jaydev Vihar, Bhubaneswar',
      'rating': 4.8,
      'reviews': 1240,
      'price': 4200,
      'originalPrice': 5000,
      'discount': '15% OFF',
      'emoji': '🏨',
      'tags': ['Eco Resort', 'Swimming Pool', 'Breakfast Included'],
    },
    {
      'propertyId': 'swosti-premium-bbsr',
      'name': 'Swosti Premium Hotel & Suites',
      'location': 'Puri-Cuttack Road, Bhubaneswar',
      'rating': 4.6,
      'reviews': 890,
      'price': 3100,
      'originalPrice': 3800,
      'discount': '20% OFF',
      'emoji': '🛎️',
      'tags': ['Business Center', 'Free Airport Shuttle', 'Gym'],
    },
    {
      'propertyId': 'vivanta-bhubaneswar-bbsr',
      'name': 'Vivanta Bhubaneswar DN Square',
      'location': 'Patia - Khandagiri Highway',
      'rating': 4.9,
      'reviews': 540,
      'price': 5800,
      'originalPrice': 6500,
      'discount': 'Flat ₹700 OFF',
      'emoji': '🌟',
      'tags': ['5-Star Luxury', 'Infinity Pool', 'Fine Dining'],
    },
  ];

  final List<Map<String, dynamic>> _clinics = [
    {
      'doctor': 'Dr. P. Mohapatra',
      'specialty': 'Senior Consultant Cardiologist',
      'clinic': 'Apollo Clinic (Jaydev Vihar)',
      'queue': 'Current: #11 • Your Token: #14',
      'wait': '~12 mins wait',
      'fee': '₹600',
      'status': 'ACTIVE QUEUE',
      'isMyToken': true,
    },
    {
      'doctor': 'Dr. Ananya Mishra',
      'specialty': 'Pediatrician & Child Health',
      'clinic': 'KIMS Hospital OPD (Patia Gate #04)',
      'queue': 'Current: #04 • Next Available: #09',
      'wait': '~20 mins wait',
      'fee': '₹500',
      'status': 'BOOKABLE',
      'isMyToken': false,
    },
    {
      'doctor': 'Dr. S. K. Das',
      'specialty': 'Orthopedic & Joint Specialist',
      'clinic': 'Care Hospitals (Chandrasekharpur)',
      'queue': 'Current: #18 • Next Available: #22',
      'wait': '~30 mins wait',
      'fee': '₹700',
      'status': 'BOOKABLE',
      'isMyToken': false,
    },
  ];

  void _handleBack(BuildContext context) {
    ref.read(navModeProvider.notifier).state = NavMode.superHome;
    ref.read(bottomNavIndexProvider.notifier).state = 0;
    if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    } else if (context.canPop()) {
      context.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: true,
      onPopInvokedWithResult: (didPop, result) {
        ref.read(navModeProvider.notifier).state = NavMode.superHome;
        ref.read(bottomNavIndexProvider.notifier).state = 0;
      },
      child: Scaffold(
        backgroundColor: SuperAppTheme.backgroundLight,
        body: CustomScrollView(
          physics: const BouncingScrollPhysics(),
          slivers: [
            // Curved Dark Header Green (#00693E) Top Bar
            SliverAppBar(
              pinned: true,
              backgroundColor: SuperAppTheme.darkHeaderGreen,
              foregroundColor: Colors.white,
              expandedHeight: 130,
              collapsedHeight: 70,
              elevation: 0,
              leading: IconButton(
                icon: const Icon(Icons.arrow_back_rounded, color: Colors.white),
                onPressed: () => _handleBack(context),
              ),
            flexibleSpace: FlexibleSpaceBar(
              background: Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    colors: [SuperAppTheme.darkHeaderGreen, Color(0xFF004D2C)],
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                  ),
                ),
                padding: const EdgeInsets.fromLTRB(16, 45, 16, 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          _activeTab == 0 ? 'Stays & Staycations' : 'Clinics & Digital Tokens',
                          style: SuperAppTheme.headlineLarge.copyWith(color: Colors.white, fontSize: 20),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.2),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Text('Bhubaneswar Hub', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700)),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _activeTab == 0
                          ? 'Resorts, business suites & villas with Universal Coin cashback'
                          : 'Skip OPD lines with live doctor queues & smartphone tokens',
                      style: TextStyle(color: Colors.white.withValues(alpha: 0.85), fontSize: 11),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Switcher Bar: Hotels vs Clinics
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
              child: Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: Colors.grey.shade200,
                  borderRadius: BorderRadius.circular(24),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: GestureDetector(
                        onTap: () => setState(() => _activeTab = 0),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(vertical: 8),
                          decoration: BoxDecoration(
                            color: _activeTab == 0 ? SuperAppTheme.primaryEmerald : Colors.transparent,
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Center(
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Text('🏨', style: TextStyle(fontSize: 14)),
                                const SizedBox(width: 6),
                                Text(
                                  'Hotels & Stays',
                                  style: TextStyle(
                                    color: _activeTab == 0 ? Colors.white : SuperAppTheme.textDark,
                                    fontWeight: _activeTab == 0 ? FontWeight.w800 : FontWeight.w600,
                                    fontSize: 12.5,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                    Expanded(
                      child: GestureDetector(
                        onTap: () => setState(() => _activeTab = 1),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(vertical: 8),
                          decoration: BoxDecoration(
                            color: _activeTab == 1 ? SuperAppTheme.primaryEmerald : Colors.transparent,
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Center(
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Text('🩺', style: TextStyle(fontSize: 14)),
                                const SizedBox(width: 6),
                                Text(
                                  'Clinics & Tokens',
                                  style: TextStyle(
                                    color: _activeTab == 1 ? Colors.white : SuperAppTheme.textDark,
                                    fontWeight: _activeTab == 1 ? FontWeight.w800 : FontWeight.w600,
                                    fontSize: 12.5,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Content List
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 6, 16, 100),
            sliver: _activeTab == 0 ? _buildHotelsSliver() : _buildClinicsSliver(),
          ),
        ],
      ),
    ),
    );
  }

  Widget _buildHotelsSliver() {
    final propertiesAsync = ref.watch(publicHotelPropertiesProvider);
    final List<Map<String, dynamic>> combinedHotels = [];

    // Live hotels registered in business admin dashboard
    final liveProperties = propertiesAsync.asData?.value;
    if (liveProperties != null && liveProperties.isNotEmpty) {
      for (final p in liveProperties) {
        combinedHotels.add({
          'propertyId': p.id,
          'name': p.name,
          'location': '${p.address}, ${p.city}',
          'rating': p.reviewScore > 0 ? p.reviewScore : 4.9,
          'reviews': p.reviewCount > 0 ? p.reviewCount : 1420,
          'price': p.startingPrice > 0 ? p.startingPrice.toInt() : 2499,
          'originalPrice': ((p.startingPrice > 0 ? p.startingPrice : 2499) * 1.25).toInt(),
          'discount': '20% OFF',
          'emoji': '🏖️',
          'tags': p.amenities.isNotEmpty
              ? p.amenities.take(3).toList()
              : ['Beach Access', 'Ocean View', 'Breakfast Included'],
          'isLiveDb': true,
        });
      }
    }

    for (final h in _hotels) {
      if (!combinedHotels.any((c) => c['propertyId'] == h['propertyId'])) {
        combinedHotels.add(h);
      }
    }

    final displayList = combinedHotels.isNotEmpty ? combinedHotels : _hotels;

    return SliverList(
      delegate: SliverChildBuilderDelegate(
        (context, index) {
          final h = displayList[index];
          final propId = h['propertyId'] as String? ?? '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

          return InkWell(
            borderRadius: BorderRadius.circular(18),
            onTap: () {
              context.push('/hotel/detail/$propId');
            },
            child: Container(
              margin: const EdgeInsets.only(bottom: 14),
              decoration: BoxDecoration(
                color: SuperAppTheme.surfaceWhite,
                borderRadius: BorderRadius.circular(18),
                boxShadow: SuperAppTheme.softShadow,
                border: Border.all(color: SuperAppTheme.dividerColor),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Top Stay Banner
                  Container(
                    height: 120,
                  decoration: BoxDecoration(
                    color: SuperAppTheme.squircleMintTint,
                    borderRadius: const BorderRadius.vertical(top: Radius.circular(18)),
                  ),
                  child: Stack(
                    children: [
                      Center(
                        child: Text(h['emoji'] as String, style: const TextStyle(fontSize: 54)),
                      ),
                      Positioned(
                        top: 10,
                        left: 10,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(
                            color: SuperAppTheme.vibrantOrangeDeal,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            h['discount'] as String,
                            style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800),
                          ),
                        ),
                      ),
                      Positioned(
                        top: 10,
                        right: 10,
                        child: CircleAvatar(
                          radius: 16,
                          backgroundColor: Colors.white,
                          child: const Icon(Icons.favorite_border_rounded, size: 18, color: Colors.grey),
                        ),
                      ),
                    ],
                  ),
                ),

                // Details
                Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              h['name'] as String,
                              style: SuperAppTheme.titleLarge.copyWith(fontSize: 15),
                            ),
                          ),
                          Row(
                            children: [
                              const Icon(Icons.star_rounded, color: SuperAppTheme.goldStar, size: 17),
                              Text('${h['rating']}', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
                            ],
                          ),
                        ],
                      ),
                      const SizedBox(height: 2),
                      Text(h['location'] as String, style: SuperAppTheme.bodySmall),
                      const SizedBox(height: 8),
                      Wrap(
                        spacing: 6,
                        children: (h['tags'] as List<String>).map((tag) {
                          return Container(
                            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                            decoration: BoxDecoration(
                              color: Colors.grey.shade100,
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(tag, style: const TextStyle(fontSize: 10, color: SuperAppTheme.textDark)),
                          );
                        }).toList(),
                      ),
                      const Divider(height: 20),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('₹${h['price']}', style: SuperAppTheme.headlineMedium.copyWith(fontSize: 18)),
                              const Text('per night + taxes', style: TextStyle(fontSize: 10, color: SuperAppTheme.textLight)),
                            ],
                          ),
                          ElevatedButton(
                            onPressed: () {
                              context.push('/hotel/detail/$propId');
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: SuperAppTheme.primaryEmerald,
                              foregroundColor: Colors.white,
                              shape: const StadiumBorder(),
                            ),
                            child: const Text('View Hotel & Rooms', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12)),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
        childCount: displayList.length,
      ),
    );
  }

  Widget _buildClinicsSliver() {
    return SliverList(
      delegate: SliverChildBuilderDelegate(
        (context, index) {
          final c = _clinics[index];
          final isMine = c['isMyToken'] == true;

          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: SuperAppTheme.surfaceWhite,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: isMine ? SuperAppTheme.primaryEmerald : SuperAppTheme.dividerColor,
                width: isMine ? 1.8 : 1,
              ),
              boxShadow: SuperAppTheme.softShadow,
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
                        color: isMine ? SuperAppTheme.squircleMintTint : Colors.grey.shade100,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        c['status'] as String,
                        style: TextStyle(
                          color: isMine ? SuperAppTheme.primaryEmerald : SuperAppTheme.textMuted,
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    Text(
                      c['fee'] as String,
                      style: SuperAppTheme.titleMedium.copyWith(fontWeight: FontWeight.w800),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(c['doctor'] as String, style: SuperAppTheme.titleMedium.copyWith(fontSize: 15)),
                Text(c['specialty'] as String, style: const TextStyle(fontSize: 11.5, color: SuperAppTheme.darkHeaderGreen, fontWeight: FontWeight.w600)),
                const SizedBox(height: 2),
                Text(c['clinic'] as String, style: SuperAppTheme.bodySmall),
                const SizedBox(height: 10),
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF1F5F9),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(c['queue'] as String, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 11.5)),
                      Text(c['wait'] as String, style: const TextStyle(color: SuperAppTheme.vibrantOrangeDeal, fontWeight: FontWeight.w700, fontSize: 11.5)),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  height: 38,
                  child: ElevatedButton(
                    onPressed: () {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(isMine ? 'Live Token #14 queue tracking active' : 'Booked Token for ${c['doctor']}!'),
                          backgroundColor: SuperAppTheme.primaryEmerald,
                        ),
                      );
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: isMine ? SuperAppTheme.primaryEmerald : SuperAppTheme.squircleMintTint,
                      foregroundColor: isMine ? Colors.white : SuperAppTheme.primaryEmerald,
                      elevation: 0,
                      shape: const StadiumBorder(),
                    ),
                    child: Text(
                      isMine ? 'Track Token Queue' : 'Book Next Token',
                      style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
                    ),
                  ),
                ),
              ],
            ),
          );
        },
        childCount: _clinics.length,
      ),
    );
  }
}
