import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';
import 'package:scanloyal_customer/features/kirana/domain/kirana_models.dart';
import 'package:scanloyal_customer/features/kirana/presentation/kirana_store_details_screen.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

final class KiranaDirectoryScreen extends StatefulWidget {
  const KiranaDirectoryScreen({super.key});

  @override
  State<KiranaDirectoryScreen> createState() => _KiranaDirectoryScreenState();
}

final class _KiranaDirectoryScreenState extends State<KiranaDirectoryScreen> {
  String _searchQuery = '';
  String _selectedFilter = 'All Stores';
  List<KiranaStoreModel> _stores = [];
  bool _isLoading = true;
  Timer? _pollTimer;

  final List<String> _filters = [
    'All Stores',
    'Open Now',
    'Bhubaneswar',
    'Express Mart',
  ];

  @override
  void initState() {
    super.initState();
    _fetchLiveKiranaStores();
    // Periodic refresh every 15 seconds to sync newly registered stores from database
    _pollTimer = Timer.periodic(const Duration(seconds: 15), (_) {
      if (mounted) _fetchLiveKiranaStores();
    });
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }

  Future<void> _fetchLiveKiranaStores() async {
    final candidateBaseUrls = [
      'http://127.0.0.1:4000/api/v1',
      'http://192.168.29.13:4000/api/v1',
      'http://10.0.2.2:4000/api/v1',
      AppEnvironment.defaultDevBaseUrl,
    ];

    for (final base in candidateBaseUrls) {
      try {
        final dio = Dio(BaseOptions(
          baseUrl: base,
          connectTimeout: const Duration(seconds: 3),
          receiveTimeout: const Duration(seconds: 3),
        ));
        final response = await dio.get('/customer/kirana/directory');
        if (response.statusCode == 200 && response.data is List) {
          final list = (response.data as List).map((raw) {
            final m = raw as Map<String, dynamic>;
            final tags = m['tags'] is List
                ? (m['tags'] as List).map((t) => t.toString()).toList()
                : <String>['Groceries & Staples', 'Dairy & Eggs', 'Daily FMCG'];

            return KiranaStoreModel(
              id: m['id']?.toString() ?? '',
              name: m['name']?.toString() ?? 'Kirana Store',
              slug: m['slug']?.toString() ?? '',
              category: m['category']?.toString() ?? 'Kirana & Supermarket',
              tagline: m['tagline']?.toString() ?? 'Daily Groceries, Staples & FMCG',
              area: m['area']?.toString() ?? 'Patia, Bhubaneswar',
              city: m['city']?.toString() ?? 'Bhubaneswar',
              address: m['address']?.toString() ?? 'KIIT Square, Patia',
              phone: m['phone']?.toString() ?? '+91 98711 99887',
              branchName: m['branchName']?.toString() ?? 'Main Counter',
              rating: double.tryParse(m['rating']?.toString() ?? '4.8') ?? 4.8,
              reviewsCount: int.tryParse(m['reviewsCount']?.toString() ?? '186') ?? 186,
              distanceKm: double.tryParse(m['distanceKm']?.toString() ?? '1.2') ?? 1.2,
              openTiming: m['openTiming']?.toString() ?? 'Open till 10:00 PM',
              isOpen: m['isOpen'] == true,
              coverUrl: m['coverUrl']?.toString() ??
                  'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80',
              tags: tags,
              offerBadge: m['offerBadge']?.toString() ?? 'UP TO 25% OFF DAILY ESSENTIALS',
              loyaltyPerk: m['loyaltyPerk']?.toString() ?? 'Earn 10 coins per ₹100 • Instant Counter & Home Delivery',
              totalItems: int.tryParse(m['totalItems']?.toString() ?? '0') ?? 0,
            );
          }).where((s) => s.id.isNotEmpty).toList();

          if (mounted) {
            final hasChanged = _stores.length != list.length ||
                _stores.any((s) => !list.any((item) => item.id == s.id));
            if (hasChanged || _isLoading) {
              setState(() {
                _stores = list;
                _isLoading = false;
              });
            }
          }
          return;
        }
      } catch (_) {}
    }

    if (mounted && _isLoading) {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _stores.where((store) {
      if (_searchQuery.isNotEmpty) {
        final query = _searchQuery.toLowerCase();
        final match = store.name.toLowerCase().contains(query) ||
            store.address.toLowerCase().contains(query) ||
            store.city.toLowerCase().contains(query) ||
            store.tags.any((t) => t.toLowerCase().contains(query));
        if (!match) {
          return false;
        }
      }

      if (_selectedFilter == 'Open Now' && !store.isOpen) {
        return false;
      }
      if (_selectedFilter == 'Bhubaneswar' &&
          !store.city.toLowerCase().contains('bhubaneswar')) {
        return false;
      }

      return true;
    }).toList();

    return AppScaffold(
      backgroundColor: const Color(0xFFF7F9FA),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: Colors.black87),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Kirana & Supermarkets',
              style: TextStyle(
                color: Colors.black87,
                fontSize: 18,
                fontWeight: FontWeight.w700,
              ),
            ),
            Text(
              'Live Platform Directory • Daily Essentials',
              style: TextStyle(
                color: Colors.grey.shade600,
                fontSize: 12,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
      body: RefreshIndicator(
        color: const Color(0xFF0D9488),
        onRefresh: _fetchLiveKiranaStores,
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            // Header Search & Banner
            SliverToBoxAdapter(
              child: Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    colors: [Color(0xFF042F2E), Color(0xFF0F766E), Color(0xFF14B8A6)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.only(
                    bottomLeft: Radius.circular(28),
                    bottomRight: Radius.circular(28),
                  ),
                ),
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Text('🛒', style: TextStyle(fontSize: 24)),
                        ),
                        const SizedBox(width: 12),
                        const Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Local Kirana & Supermarkets',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 18,
                                  fontWeight: FontWeight.w900,
                                ),
                              ),
                              SizedBox(height: 2),
                              Text(
                                'Direct from verified merchants in your neighborhood',
                                style: TextStyle(
                                  color: Color(0xFFCCFBF1),
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),

                    // Search input
                    Container(
                      height: 48,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(24),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.1),
                            blurRadius: 10,
                            offset: const Offset(0, 3),
                          ),
                        ],
                      ),
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                      child: Row(
                        children: [
                          const Icon(Icons.search_rounded, color: Color(0xFF0F766E)),
                          const SizedBox(width: 8),
                          Expanded(
                            child: TextField(
                              onChanged: (val) => setState(() => _searchQuery = val),
                              decoration: const InputDecoration(
                                hintText: 'Search kirana, grocery, atta, rice, oil...',
                                hintStyle: TextStyle(color: SuperAppTheme.textMuted, fontSize: 13),
                                border: InputBorder.none,
                                isDense: true,
                              ),
                            ),
                          ),
                          if (_searchQuery.isNotEmpty)
                            GestureDetector(
                              onTap: () => setState(() => _searchQuery = ''),
                              child: const Icon(Icons.close_rounded, size: 18, color: Colors.grey),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Filter chips row
                    SizedBox(
                      height: 36,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: _filters.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 8),
                        itemBuilder: (context, i) {
                          final f = _filters[i];
                          final isSelected = _selectedFilter == f;
                          return GestureDetector(
                            onTap: () => setState(() => _selectedFilter = f),
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                              decoration: BoxDecoration(
                                color: isSelected ? Colors.white : Colors.white.withValues(alpha: 0.2),
                                borderRadius: BorderRadius.circular(18),
                                border: Border.all(
                                  color: isSelected ? Colors.white : Colors.white.withValues(alpha: 0.4),
                                ),
                              ),
                              child: Center(
                                child: Text(
                                  f,
                                  style: TextStyle(
                                    color: isSelected ? const Color(0xFF0F766E) : Colors.white,
                                    fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                                    fontSize: 12,
                                  ),
                                ),
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Live status & count strip
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: const BoxDecoration(
                            color: Color(0xFF10B981),
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          '${filtered.length} Registered Kirana Stores Online',
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 14,
                            color: Color(0xFF0F172A),
                          ),
                        ),
                      ],
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF0FDF4),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: const Color(0xFFBBF7D0)),
                      ),
                      child: const Row(
                        children: [
                          Icon(Icons.verified_rounded, size: 14, color: Color(0xFF15803D)),
                          SizedBox(width: 4),
                          Text(
                            'Verified DB',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF15803D),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Content: Loading or Stores list or Empty
            if (_isLoading)
              const SliverFillRemaining(
                child: Center(
                  child: CircularProgressIndicator(color: Color(0xFF0D9488)),
                ),
              )
            else if (filtered.isEmpty)
              SliverFillRemaining(
                child: Center(
                  child: Padding(
                    padding: const EdgeInsets.all(32),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Text('🛒', style: TextStyle(fontSize: 54)),
                        const SizedBox(height: 14),
                        const Text(
                          'No Kirana Stores Found',
                          style: TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 18,
                            color: Color(0xFF1E293B),
                          ),
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'Only registered stores saved in the PostgreSQL database are displayed.',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: SuperAppTheme.textMuted, fontSize: 13),
                        ),
                        const SizedBox(height: 18),
                        ElevatedButton.icon(
                          onPressed: _fetchLiveKiranaStores,
                          icon: const Icon(Icons.refresh_rounded, size: 18),
                          label: const Text('Refresh from Database'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF0F766E),
                            foregroundColor: Colors.white,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              )
            else
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 120),
                sliver: SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (context, index) {
                      final store = filtered[index];
                      return _buildKiranaStoreCard(context, store);
                    },
                    childCount: filtered.length,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildKiranaStoreCard(BuildContext context, KiranaStoreModel store) {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE2E8F0)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: () {
            Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => KiranaStoreDetailsScreen(store: store)),
            );
          },
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Store Header with cover image
              Stack(
                children: [
                  ClipRRect(
                    borderRadius: const BorderRadius.only(
                      topLeft: Radius.circular(20),
                      topRight: Radius.circular(20),
                    ),
                    child: Image.network(
                      store.coverUrl,
                      height: 135,
                      width: double.infinity,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Container(
                        height: 135,
                        color: Colors.teal.shade100,
                        child: const Center(
                          child: Text('🛒', style: TextStyle(fontSize: 48)),
                        ),
                      ),
                    ),
                  ),
                  // Gradient overlay
                  Positioned.fill(
                    child: Container(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            Colors.black.withValues(alpha: 0.5),
                            Colors.transparent,
                            Colors.black.withValues(alpha: 0.6),
                          ],
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                        ),
                      ),
                    ),
                  ),
                  // Open badge
                  Positioned(
                    top: 12,
                    left: 12,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: const Color(0xFF10B981),
                        borderRadius: BorderRadius.circular(12),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.2),
                            blurRadius: 4,
                          ),
                        ],
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.check_circle_rounded, color: Colors.white, size: 12),
                          SizedBox(width: 4),
                          Text(
                            'OPEN NOW',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 10,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 0.5,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  // Rating pill
                  Positioned(
                    top: 12,
                    right: 12,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.star_rounded, size: 15, color: Colors.amber),
                          const SizedBox(width: 3),
                          Text(
                            store.rating.toStringAsFixed(1),
                            style: const TextStyle(
                              fontWeight: FontWeight.w900,
                              fontSize: 12,
                              color: Color(0xFF1E293B),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  // Distance & Area badge at bottom left of cover
                  Positioned(
                    bottom: 10,
                    left: 12,
                    child: Row(
                      children: [
                        const Icon(Icons.location_on_rounded, size: 14, color: Colors.white),
                        const SizedBox(width: 4),
                        Text(
                          '${store.distanceKm} km • ${store.city}',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                  // Total items badge at bottom right
                  Positioned(
                    bottom: 10,
                    right: 12,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(
                        color: Colors.black.withValues(alpha: 0.6),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        '${store.totalItems} Items Listed',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ),
                ],
              ),

              // Details section
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                store.name,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w900,
                                  fontSize: 16.5,
                                  color: Color(0xFF0F172A),
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                store.tagline,
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: SuperAppTheme.textMuted,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: Colors.teal.shade50,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: Colors.teal.shade200),
                          ),
                          child: const Icon(Icons.storefront_rounded, color: Color(0xFF0F766E), size: 20),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),

                    // Address line
                    Row(
                      children: [
                        const Icon(Icons.map_outlined, size: 14, color: SuperAppTheme.textMuted),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            store.address,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 12, color: Color(0xFF475569)),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),

                    // Phone & Timing
                    Row(
                      children: [
                        const Icon(Icons.call_outlined, size: 14, color: Color(0xFF0F766E)),
                        const SizedBox(width: 6),
                        Text(
                          store.phone,
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF0F766E),
                          ),
                        ),
                        const Spacer(),
                        Text(
                          store.openTiming,
                          style: const TextStyle(fontSize: 11, color: SuperAppTheme.textMuted),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),

                    // Loyalty coins & perks banner
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF0FDF4),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: const Color(0xFFBBF7D0)),
                      ),
                      child: Row(
                        children: [
                          const Text('🪙', style: TextStyle(fontSize: 14)),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              store.loyaltyPerk,
                              style: const TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w700,
                                color: Color(0xFF166534),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Action buttons: "Browse Products" + "Call Store"
                    Row(
                      children: [
                        Expanded(
                          child: ElevatedButton(
                            onPressed: () {
                              Navigator.of(context).push(
                                MaterialPageRoute(builder: (_) => KiranaStoreDetailsScreen(store: store)),
                              );
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF0F766E),
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(vertical: 11),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                              elevation: 0,
                            ),
                            child: const Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Text('Browse Store & Products', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
                                SizedBox(width: 6),
                                Icon(Icons.arrow_forward_rounded, size: 16),
                              ],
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
        ),
      ),
    );
  }
}
