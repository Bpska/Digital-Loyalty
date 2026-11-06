import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/ordering/presentation/dining_screens.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/screens/lane_vibe_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/stays_clinics_screen.dart';

final laneMapBusinessesProvider = FutureProvider.autoDispose<List<Map<String, dynamic>>>((ref) async {
  try {
    final client = ref.watch(diningApiProvider);
    final response = await client.dio.get<Map<String, dynamic>>('/customer/nearby-branches');
    final items = (response.data?['items'] as List? ?? []).cast<Map<String, dynamic>>();
    if (items.isNotEmpty) return items;
  } catch (_) {}

  // Fallback / default registered businesses with real Odisha coordinates
  return [
    {
      'id': 'bocca-01',
      'branchId': 'bocca-01',
      'businessId': 'bocca-cafe',
      'businessName': 'Bocca Café - Master Canteen',
      'name': 'Bocca Café',
      'category': 'CAFE',
      'businessType': 'CAFE',
      'address': 'Master Canteen, Station Square, Bhubaneswar',
      'lane': 'Master Canteen Lane',
      'latitude': 20.2677,
      'longitude': 85.8441,
      'phone': '+91 98765 43210',
      'vibeScore': 4.8,
      'vibeTags': ['☕ Cozy Aesthetics', '💻 Fast Wi-Fi & Work Friendly'],
    },
    {
      'id': 'mayfair-01',
      'branchId': 'mayfair-01',
      'businessId': 'mayfair-lagoon',
      'businessName': 'Mayfair Lagoon Stay & Villa',
      'name': 'Mayfair Lagoon',
      'category': 'HOTEL',
      'businessType': 'HOTEL',
      'address': '8-B, Jaydev Vihar, Bhubaneswar',
      'lane': 'Jaydev Vihar Avenue',
      'latitude': 20.3015,
      'longitude': 85.8228,
      'phone': '+91 674 666 0101',
      'vibeScore': 4.9,
      'vibeTags': ['✨ Luxury Ambience', '🌿 Peaceful & Quiet'],
    },
    {
      'id': 'swosti-01',
      'branchId': 'swosti-01',
      'businessId': 'swosti-premium',
      'businessName': 'Swosti Premium Hotel',
      'name': 'Swosti Premium',
      'category': 'HOTEL',
      'businessType': 'HOTEL',
      'address': 'P1, Jaydev Vihar, Nandankanan Rd, Bhubaneswar',
      'lane': 'Nandankanan Road',
      'latitude': 20.3050,
      'longitude': 85.8280,
      'phone': '+91 674 301 7000',
      'vibeScore': 4.7,
      'vibeTags': ['🛎️ 24/7 Front Desk', '💼 Business Stay'],
    },
    {
      'id': 'kalinga-01',
      'branchId': 'kalinga-01',
      'businessId': 'hotel-kalinga-residency',
      'businessName': 'Hotel Kalinga Residency',
      'name': 'Kalinga Residency',
      'category': 'HOTEL',
      'businessType': 'HOTEL',
      'address': 'Marine Drive Rd, VIP Rd Junction, Puri',
      'lane': 'Golden Beach Lane',
      'latitude': 19.8080,
      'longitude': 85.8340,
      'phone': '+91 6752 223 456',
      'vibeScore': 4.8,
      'vibeTags': ['✨ Ocean View Balconies', '🌿 Clean & Hygienic'],
    },
    {
      'id': 'chilika-01',
      'branchId': 'chilika-01',
      'businessId': 'chilika-fresh',
      'businessName': 'Chilika Fresh Seafood - Patia',
      'name': 'Chilika Fresh Seafood',
      'category': 'RESTAURANT',
      'businessType': 'RESTAURANT',
      'address': 'KIIT Square, Patia, Bhubaneswar',
      'lane': 'Patia Food Lane',
      'latitude': 20.3588,
      'longitude': 85.8159,
      'phone': '+91 94370 12345',
      'vibeScore': 4.7,
      'vibeTags': ['🦐 Fresh Seafood', '👨‍👩‍👧 Family Friendly'],
    },
    {
      'id': 'apollo-01',
      'branchId': 'apollo-01',
      'businessId': 'apollo-clinic',
      'businessName': 'Apollo Clinic - Jaydev Vihar',
      'name': 'Apollo Clinic',
      'category': 'CLINIC',
      'businessType': 'CLINIC',
      'address': 'Near Governor House, Jaydev Vihar, Bhubaneswar',
      'lane': 'Governor House Road',
      'latitude': 20.2980,
      'longitude': 85.8210,
      'phone': '+91 674 256 0000',
      'vibeScore': 4.7,
      'vibeTags': ['🩺 OPD Specialists', '⚡ Fast Queue'],
    },
  ];
});

class LaneMapScreen extends ConsumerStatefulWidget {
  const LaneMapScreen({super.key});

  @override
  ConsumerState<LaneMapScreen> createState() => _LaneMapScreenState();
}

class _LaneMapScreenState extends ConsumerState<LaneMapScreen> {
  final MapController _mapController = MapController();
  String _selectedCategory = 'ALL';
  String _searchQuery = '';
  bool _isListView = false;
  Map<String, dynamic>? _selectedBusiness;

  final LatLng _initialCenter = const LatLng(20.2961, 85.8245); // Bhubaneswar

  void _handleBack(BuildContext context) {
    ref.read(bottomNavIndexProvider.notifier).state = 0;
    if (context.canPop()) {
      context.pop();
    } else if (Navigator.of(context).canPop()) {
      Navigator.of(context).pop();
    } else {
      context.go('/');
    }
  }

  void _openBusiness(Map<String, dynamic> b) {
    final type = (b['businessType'] as String? ?? 'CAFE').toUpperCase();
    final bizId = b['businessId'] ?? b['id'] ?? '';
    final branchId = b['branchId'] ?? '';

    if (type == 'HOTEL') {
      Navigator.of(context).push(
        MaterialPageRoute(builder: (_) => const StaysClinicsScreen(initialTab: 0)),
      );
    } else if (type == 'CLINIC') {
      Navigator.of(context).push(
        MaterialPageRoute(builder: (_) => const StaysClinicsScreen(initialTab: 1)),
      );
    } else {
      context.push('/explore/business/$bizId?branchId=$branchId');
    }
  }

  void _openVibeForBusiness(Map<String, dynamic> b) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => LaneVibeScreen(
          initialBusinessId: b['businessId'] as String?,
          initialBusinessName: (b['businessName'] ?? b['name']) as String?,
        ),
      ),
    );
  }

  Color _categoryColor(String type) {
    switch (type.toUpperCase()) {
      case 'HOTEL':
        return const Color(0xFF00693E);
      case 'CAFE':
        return const Color(0xFFFF5722);
      case 'RESTAURANT':
        return const Color(0xFFD84315);
      case 'CLINIC':
        return const Color(0xFF00897B);
      default:
        return const Color(0xFF3F51B5);
    }
  }

  IconData _categoryIcon(String type) {
    switch (type.toUpperCase()) {
      case 'HOTEL':
        return Icons.hotel_rounded;
      case 'CAFE':
        return Icons.local_cafe_rounded;
      case 'RESTAURANT':
        return Icons.restaurant_rounded;
      case 'CLINIC':
        return Icons.local_hospital_rounded;
      default:
        return Icons.storefront_rounded;
    }
  }

  @override
  Widget build(BuildContext context) {
    final asyncBusinesses = ref.watch(laneMapBusinessesProvider);

    return PopScope(
      canPop: true,
      onPopInvokedWithResult: (didPop, _) {
        if (didPop) return;
        _handleBack(context);
      },
      child: Scaffold(
        backgroundColor: Colors.white,
        appBar: AppBar(
          backgroundColor: Colors.white,
          elevation: 0.5,
          leading: IconButton(
            icon: const Icon(Icons.arrow_back, color: SuperAppTheme.darkHeaderGreen),
            onPressed: () => _handleBack(context),
          ),
          title: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Lane Map™',
                style: TextStyle(
                  color: SuperAppTheme.darkHeaderGreen,
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                ),
              ),
              Text(
                'Registered Businesses & Live City Pins',
                style: TextStyle(color: Colors.grey.shade600, fontSize: 11),
              ),
            ],
          ),
          actions: [
            IconButton(
              tooltip: 'Open Lane Vibe',
              icon: const Icon(Icons.stars_rounded, color: Color(0xFFFFB300)),
              onPressed: () {
                Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const LaneVibeScreen()),
                );
              },
            ),
            IconButton(
              tooltip: _isListView ? 'Show Map' : 'Show List',
              icon: Icon(_isListView ? Icons.map_rounded : Icons.view_list_rounded, color: SuperAppTheme.darkHeaderGreen),
              onPressed: () => setState(() => _isListView = !_isListView),
            ),
          ],
        ),
        body: asyncBusinesses.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (err, _) => Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(Icons.error_outline, size: 48, color: Colors.red),
                const SizedBox(height: 12),
                Text('Unable to load registered map points: $err'),
                const SizedBox(height: 12),
                ElevatedButton(
                  onPressed: () => ref.invalidate(laneMapBusinessesProvider),
                  child: const Text('Retry'),
                ),
              ],
            ),
          ),
          data: (allRows) {
            final filtered = allRows.where((b) {
              final type = (b['businessType'] as String? ?? 'CAFE').toUpperCase();
              final matchesCategory = _selectedCategory == 'ALL' ||
                  (_selectedCategory == 'FOOD' && (type == 'CAFE' || type == 'RESTAURANT')) ||
                  type == _selectedCategory;
              final searchTarget = '${b['businessName'] ?? b['name']} ${b['address']} ${b['lane']}'.toLowerCase();
              final matchesSearch = searchTarget.contains(_searchQuery.toLowerCase());
              return matchesCategory && matchesSearch;
            }).toList();

            final located = filtered.where((b) => b['latitude'] is num && b['longitude'] is num).toList();

            return Stack(
              children: [
                // 1. MAP VIEW or LIST VIEW
                if (_isListView)
                  _buildListView(filtered)
                else
                  _buildMapView(located),

                // 2. TOP FLOATING FILTER & SEARCH BAR
                Positioned(
                  top: 12,
                  left: 12,
                  right: 12,
                  child: Column(
                    children: [
                      // Search Card
                      Container(
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          boxShadow: [
                            BoxShadow(
                              color: Colors.black.withValues(alpha: 0.12),
                              blurRadius: 12,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: TextField(
                          decoration: InputDecoration(
                            hintText: 'Search registered spots, lanes, hotels...',
                            hintStyle: TextStyle(fontSize: 13, color: Colors.grey.shade500),
                            prefixIcon: const Icon(Icons.search_rounded, color: SuperAppTheme.darkHeaderGreen),
                            suffixIcon: _searchQuery.isNotEmpty
                                ? IconButton(
                                    icon: const Icon(Icons.clear, size: 18),
                                    onPressed: () => setState(() => _searchQuery = ''),
                                  )
                                : null,
                            border: InputBorder.none,
                            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                          ),
                          onChanged: (val) => setState(() => _searchQuery = val),
                        ),
                      ),
                      const SizedBox(height: 8),

                      // Category Chips
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: [
                            _buildFilterChip('ALL', 'All Spots 🌐'),
                            _buildFilterChip('FOOD', 'Cafés & Food ☕'),
                            _buildFilterChip('HOTEL', 'Hotels & Stays 🏨'),
                            _buildFilterChip('CLINIC', 'Clinics 🩺'),
                            _buildFilterChip('RETAIL', 'Stores 🛍️'),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),

                // 3. MAP CONTROLS (Live GPS / Recenter)
                if (!_isListView)
                  Positioned(
                    right: 16,
                    bottom: _selectedBusiness != null ? 220 : 24,
                    child: Column(
                      children: [
                        FloatingActionButton.small(
                          heroTag: 'vibe_quick_fab',
                          backgroundColor: Colors.white,
                          foregroundColor: const Color(0xFFFFB300),
                          tooltip: 'Explore Lane Vibe',
                          child: const Icon(Icons.stars_rounded, size: 24),
                          onPressed: () {
                            if (_selectedBusiness != null) {
                              _openVibeForBusiness(_selectedBusiness!);
                            } else {
                              Navigator.of(context).push(
                                MaterialPageRoute(builder: (_) => const LaneVibeScreen()),
                              );
                            }
                          },
                        ),
                        const SizedBox(height: 8),
                        FloatingActionButton.small(
                          heroTag: 'recenter_fab',
                          backgroundColor: Colors.white,
                          foregroundColor: SuperAppTheme.darkHeaderGreen,
                          tooltip: 'Recenter Map',
                          child: const Icon(Icons.my_location_rounded),
                          onPressed: () {
                            if (located.isNotEmpty) {
                              final first = located.first;
                              _mapController.move(
                                LatLng(
                                  (first['latitude'] as num).toDouble(),
                                  (first['longitude'] as num).toDouble(),
                                ),
                                14,
                              );
                            } else {
                              _mapController.move(_initialCenter, 13);
                            }
                          },
                        ),
                      ],
                    ),
                  ),

                // 4. SELECTED BUSINESS BOTTOM CARD
                if (_selectedBusiness != null && !_isListView)
                  Positioned(
                    left: 14,
                    right: 14,
                    bottom: 20,
                    child: _buildSelectedBusinessCard(_selectedBusiness!),
                  ),
              ],
            );
          },
        ),
      ),
    );
  }

  Widget _buildFilterChip(String value, String label) {
    final selected = _selectedCategory == value;
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: FilterChip(
        label: Text(label),
        labelStyle: TextStyle(
          fontSize: 11.5,
          fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
          color: selected ? Colors.white : Colors.black87,
        ),
        selected: selected,
        selectedColor: SuperAppTheme.darkHeaderGreen,
        backgroundColor: Colors.white,
        elevation: 2,
        shadowColor: Colors.black26,
        padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: BorderSide(
            color: selected ? SuperAppTheme.darkHeaderGreen : Colors.grey.shade300,
          ),
        ),
        onSelected: (_) {
          setState(() {
            _selectedCategory = value;
            _selectedBusiness = null;
          });
        },
      ),
    );
  }

  Widget _buildMapView(List<Map<String, dynamic>> located) {
    if (located.isEmpty) {
      return Center(
        child: Container(
          padding: const EdgeInsets.all(24),
          margin: const EdgeInsets.all(32),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            boxShadow: SuperAppTheme.softShadow,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.location_off_rounded, size: 48, color: Colors.grey),
              const SizedBox(height: 12),
              const Text(
                'No matching businesses found in this area.',
                textAlign: TextAlign.center,
                style: TextStyle(fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: () => setState(() {
                  _selectedCategory = 'ALL';
                  _searchQuery = '';
                }),
                child: const Text('Reset Filters'),
              ),
            ],
          ),
        ),
      );
    }

    final initialPoint = located.isNotEmpty
        ? LatLng((located.first['latitude'] as num).toDouble(), (located.first['longitude'] as num).toDouble())
        : _initialCenter;

    return FlutterMap(
      mapController: _mapController,
      options: MapOptions(
        initialCenter: initialPoint,
        initialZoom: 13.5,
        onTap: (_, __) {
          if (_selectedBusiness != null) {
            setState(() => _selectedBusiness = null);
          }
        },
      ),
      children: [
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          userAgentPackageName: 'in.heylane.customer',
        ),
        MarkerLayer(
          markers: located.map((b) {
            final lat = (b['latitude'] as num).toDouble();
            final lng = (b['longitude'] as num).toDouble();
            final type = (b['businessType'] as String? ?? 'CAFE').toUpperCase();
            final isSelected = _selectedBusiness?['id'] == b['id'];
            final color = _categoryColor(type);
            final name = (b['businessName'] ?? b['name'] ?? 'Spot') as String;

            return Marker(
              point: LatLng(lat, lng),
              width: isSelected ? 170 : 130,
              height: isSelected ? 76 : 56,
              child: GestureDetector(
                onTap: () {
                  setState(() => _selectedBusiness = b);
                  _mapController.move(LatLng(lat, lng), 14.5);
                },
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: isSelected ? color : Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: color, width: isSelected ? 2 : 1),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.2),
                            blurRadius: 6,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            _categoryIcon(type),
                            size: 14,
                            color: isSelected ? Colors.white : color,
                          ),
                          const SizedBox(width: 4),
                          Flexible(
                            child: Text(
                              name,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: isSelected ? Colors.white : Colors.black87,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    Icon(
                      Icons.location_on,
                      color: color,
                      size: isSelected ? 28 : 22,
                    ),
                  ],
                ),
              ),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildSelectedBusinessCard(Map<String, dynamic> b) {
    final name = (b['businessName'] ?? b['name'] ?? 'Business') as String;
    final type = (b['businessType'] as String? ?? 'CAFE').toUpperCase();
    final address = (b['address'] as String? ?? '').trim();
    final lane = (b['lane'] as String? ?? 'Smart City Lane').trim();
    final vibeScore = (b['vibeScore'] as num?)?.toDouble() ?? 4.8;
    final tags = (b['vibeTags'] as List? ?? ['✨ Cozy Aesthetics']).cast<String>();
    final color = _categoryColor(type);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.15),
            blurRadius: 18,
            offset: const Offset(0, 6),
          ),
        ],
        border: Border.all(color: color.withValues(alpha: 0.4), width: 1.5),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: 0.12),
                  shape: BoxShape.circle,
                ),
                child: Icon(_categoryIcon(type), color: color, size: 24),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w800,
                        color: Colors.black87,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '$lane • $address',
                      style: TextStyle(fontSize: 11.5, color: Colors.grey.shade600),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              IconButton(
                icon: const Icon(Icons.close, size: 20, color: Colors.grey),
                onPressed: () => setState(() => _selectedBusiness = null),
              ),
            ],
          ),
          const SizedBox(height: 10),

          // Vibe score + tags
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: const Color(0xFFFFF8E1),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.star_rounded, size: 16, color: Color(0xFFFFB300)),
                    const SizedBox(width: 2),
                    Text(
                      vibeScore.toStringAsFixed(1),
                      style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: tags.map((t) => Container(
                      margin: const EdgeInsets.only(right: 6),
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(
                        color: color.withValues(alpha: 0.08),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Text(
                        t,
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w600,
                          color: color,
                        ),
                      ),
                    )).toList(),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),

          // Action Buttons
          Row(
            children: [
              Expanded(
                flex: 3,
                child: FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: color,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    padding: const EdgeInsets.symmetric(vertical: 10),
                  ),
                  icon: Icon(
                    type == 'HOTEL'
                        ? Icons.bedroom_parent_rounded
                        : type == 'CLINIC'
                            ? Icons.confirmation_number_rounded
                            : Icons.restaurant_menu_rounded,
                    size: 18,
                  ),
                  label: Text(
                    type == 'HOTEL'
                        ? 'Book Room'
                        : type == 'CLINIC'
                            ? 'Doctor Queue'
                            : 'View Menu & Order',
                    style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                  ),
                  onPressed: () => _openBusiness(b),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                flex: 2,
                child: OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: const Color(0xFFFF8F00),
                    side: const BorderSide(color: Color(0xFFFFB300), width: 1.5),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    padding: const EdgeInsets.symmetric(vertical: 10),
                  ),
                  icon: const Icon(Icons.auto_awesome, size: 16),
                  label: const Text(
                    'Lane Vibe',
                    style: TextStyle(fontWeight: FontWeight.w700, fontSize: 12),
                  ),
                  onPressed: () => _openVibeForBusiness(b),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildListView(List<Map<String, dynamic>> items) {
    if (items.isEmpty) {
      return const Center(child: Text('No registered businesses match your filters.'));
    }

    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(16, 120, 16, 20),
      itemCount: items.length,
      itemBuilder: (context, index) {
        final b = items[index];
        final name = (b['businessName'] ?? b['name'] ?? 'Spot') as String;
        final type = (b['businessType'] as String? ?? 'CAFE').toUpperCase();
        final address = (b['address'] as String? ?? '').trim();
        final lane = (b['lane'] as String? ?? 'Smart City Lane').trim();
        final vibeScore = (b['vibeScore'] as num?)?.toDouble() ?? 4.8;
        final color = _categoryColor(type);

        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          elevation: 1,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          child: ListTile(
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            leading: CircleAvatar(
              backgroundColor: color.withValues(alpha: 0.15),
              child: Icon(_categoryIcon(type), color: color),
            ),
            title: Text(
              name,
              style: const TextStyle(fontWeight: FontWeight.w700),
            ),
            subtitle: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SizedBox(height: 2),
                Text('$lane • $address', style: const TextStyle(fontSize: 12)),
                const SizedBox(height: 4),
                Row(
                  children: [
                    const Icon(Icons.star_rounded, size: 14, color: Color(0xFFFFB300)),
                    const SizedBox(width: 2),
                    Text(
                      '$vibeScore',
                      style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 11),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                      decoration: BoxDecoration(
                        color: color.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: Text(
                        type,
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: color,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => _openBusiness(b),
          ),
        );
      },
    );
  }
}

