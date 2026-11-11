import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';
import 'package:scanloyal_customer/features/salon/domain/salon_models.dart';
import 'package:scanloyal_customer/features/salon/presentation/salon_booking_tracker_sheet.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

final class SalonDetailsScreen extends StatefulWidget {
  final SalonModel salon;

  const SalonDetailsScreen({super.key, required this.salon});

  @override
  State<SalonDetailsScreen> createState() => _SalonDetailsScreenState();
}

final class _SalonDetailsScreenState extends State<SalonDetailsScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final Set<String> _selectedServiceIds = {};
  String? _selectedStylistId;
  DateTime _selectedDate = DateTime.now();
  String _selectedTimeSlot = '11:00 AM';

  final List<String> _timeSlots = [
    '10:00 AM',
    '11:00 AM',
    '12:30 PM',
    '02:00 PM',
    '03:30 PM',
    '05:00 PM',
    '06:30 PM',
    '08:00 PM',
  ];

  List<SalonServiceModel> _services = [];
  List<SalonStylistModel> _stylists = [];
  List<Map<String, dynamic>> _salonBookings = [];
  String? _lastCreatedBookingId;
  Timer? _pollTimer;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 5, vsync: this);
    _services = List<SalonServiceModel>.from(widget.salon.services);
    _stylists = List<SalonStylistModel>.from(widget.salon.stylists);
    _fetchLiveServices();
    _fetchLiveStaff();
    _fetchSalonBookings();

    // Periodic refresh so services, stylists and bookings stay synced in real-time
    _pollTimer = Timer.periodic(const Duration(seconds: 4), (_) {
      if (mounted) {
        _fetchLiveServices();
        _fetchLiveStaff();
        _fetchSalonBookings();
      }
    });
  }

  Future<void> _fetchSalonBookings() async {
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
          connectTimeout: const Duration(seconds: 2),
          receiveTimeout: const Duration(seconds: 2),
        ));
        final response = await dio.get('/customer/salon/bookings', queryParameters: {
          'businessId': widget.salon.id,
        });
        if (response.statusCode == 200 && response.data is List && mounted) {
          final list = (response.data as List).map((e) => Map<String, dynamic>.from(e as Map)).toList();
          final hasChanged = _salonBookings.length != list.length ||
              list.any((item) => !_salonBookings.any((b) => item['id'] == b['id'] && item['status'] == b['status']));
          if (hasChanged) {
            setState(() {
              _salonBookings = list;
            });
          }
          break;
        }
      } catch (_) {}
    }
  }

  Future<void> _fetchLiveStaff() async {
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
        final response = await dio.get('/business/salon/staff', queryParameters: {
          'businessId': widget.salon.id,
        });
        if (response.statusCode == 200 && response.data is List) {
          final list = (response.data as List).map((raw) {
            final m = raw as Map<String, dynamic>;
            final age = int.tryParse(m['age']?.toString() ?? '25') ?? 25;
            final isMale = m['gender']?.toString().toLowerCase() == 'male';
            final specs = m['specialties'] is List
                ? (m['specialties'] as List).map((e) => e.toString()).toList()
                : <String>[m['role']?.toString() ?? 'Stylist'];

            return SalonStylistModel(
              id: m['id']?.toString() ?? '',
              name: m['name']?.toString() ?? 'Stylist',
              role: m['role']?.toString() ?? 'Senior Stylist',
              experience: '${age > 18 ? age - 18 : 3} Years Exp.',
              rating: 4.9,
              avatarEmoji: isMale ? '🧔' : '👩',
              specialties: specs,
            );
          }).where((st) => st.id.isNotEmpty).toList();

          if (mounted) {
            final hasChanged = _stylists.length != list.length ||
                _stylists.any((st) => !list.any((item) => item.id == st.id));
            if (hasChanged) {
              setState(() {
                _stylists = list;
              });
            }
            break;
          }
        }
      } catch (_) {}
    }
  }

  Future<void> _fetchLiveServices() async {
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
        final response = await dio.get('/customer/salon/services', queryParameters: {
          'businessId': widget.salon.id,
        });
        if (response.statusCode == 200 && response.data is List) {
          final list = (response.data as List).map((raw) {
            final m = raw as Map<String, dynamic>;
            final price = double.tryParse(m['price']?.toString() ?? '0') ?? 0.0;
            final offerPrice = m['offerPrice'] != null
                ? (double.tryParse(m['offerPrice']?.toString() ?? '') ?? price)
                : price;
            final inc = m['includedItems'] is List
                ? (m['includedItems'] as List).map((e) => e.toString()).toList()
                : <String>['Consultation', 'Service Delivery'];

            return SalonServiceModel(
              id: m['id']?.toString() ?? '',
              name: m['name']?.toString() ?? 'Service',
              category: m['category']?.toString() ?? 'Hair Care & Styling',
              gender: m['gender']?.toString() ?? 'Unisex',
              durationMinutes: int.tryParse(m['durationMinutes']?.toString() ?? '45') ?? 45,
              price: price,
              offerPrice: offerPrice,
              description: m['description']?.toString() ?? '',
              includedItems: inc,
              popularityBadge: m['popularityBadge']?.toString(),
            );
          }).where((s) => s.id.isNotEmpty).toList();

          if (mounted) {
            final hasChanged = _services.length != list.length ||
                _services.any((s) => !list.any((item) => item.id == s.id));
            if (hasChanged) {
              setState(() {
                _services = list;
              });
            }
            break;
          }
        }
      } catch (_) {}
    }
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    _tabController.dispose();
    super.dispose();
  }

  double get _totalPrice {
    double sum = 0;
    for (final s in _services) {
      if (_selectedServiceIds.contains(s.id)) {
        sum += s.offerPrice;
      }
    }
    return sum;
  }

  int get _totalDuration {
    int sum = 0;
    for (final s in _services) {
      if (_selectedServiceIds.contains(s.id)) {
        sum += s.durationMinutes;
      }
    }
    return sum;
  }

  @override
  Widget build(BuildContext context) {
    return AppScaffold(
      backgroundColor: const Color(0xFFF7F9FA),
      body: Stack(
        children: [
          NestedScrollView(
            headerSliverBuilder: (context, innerBoxIsScrolled) => [
              // 1. Sliver Hero App Bar with Cover Image
              _buildSliverAppBar(),

              // 2. Salon Overview Card (Name, Category, Rating, Address, Action Buttons)
              SliverToBoxAdapter(
                child: _buildHeaderCard(),
              ),

              // 3. Loyalty & Perks Strip
              SliverToBoxAdapter(
                child: _buildLoyaltyStrip(),
              ),

              // 4. Tab Bar (Services, Stylists, Loyalty, Reviews)
              SliverPersistentHeader(
                pinned: true,
                delegate: _SliverTabHeaderDelegate(
                  TabBar(
                    controller: _tabController,
                    isScrollable: true,
                    tabAlignment: TabAlignment.start,
                    indicatorColor: SuperAppTheme.primaryEmerald,
                    indicatorWeight: 3,
                    labelColor: SuperAppTheme.primaryEmerald,
                    unselectedLabelColor: SuperAppTheme.textMuted,
                    labelPadding: const EdgeInsets.symmetric(horizontal: 18),
                    labelStyle: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                    ),
                    unselectedLabelStyle: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w500,
                    ),
                    tabs: [
                      Tab(text: 'Services (${_services.length})'),
                      Tab(text: 'Stylists (${_stylists.length})'),
                      Tab(text: 'Booked History (${_salonBookings.length})'),
                      const Tab(text: 'VIP Loyalty'),
                      Tab(text: 'Reviews (${widget.salon.reviewsCount})'),
                    ],
                  ),
                ),
              ),
            ],
            body: TabBarView(
              controller: _tabController,
              children: [
                _buildServicesTab(),
                _buildStylistsTab(),
                _buildBookedHistoryTab(),
                _buildLoyaltyTab(),
                _buildReviewsTab(),
              ],
            ),
          ),

          // Sticky Bottom Booking Bar
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: _buildBottomBookingBar(),
          ),
        ],
      ),
    );
  }

  Widget _buildSliverAppBar() {
    return SliverAppBar(
      expandedHeight: 220,
      pinned: true,
      elevation: 0,
      backgroundColor: SuperAppTheme.primaryEmerald,
      leading: Padding(
        padding: const EdgeInsets.all(8.0),
        child: CircleAvatar(
          backgroundColor: Colors.white.withOpacity(0.9),
          child: IconButton(
            icon: const Icon(Icons.arrow_back_rounded, color: Colors.black87, size: 20),
            onPressed: () => Navigator.of(context).pop(),
          ),
        ),
      ),
      actions: [
        Padding(
          padding: const EdgeInsets.only(right: 12.0),
          child: CircleAvatar(
            backgroundColor: Colors.white.withOpacity(0.9),
            child: IconButton(
              icon: const Icon(Icons.share_outlined, color: Colors.black87, size: 20),
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('Salon link copied: ${widget.salon.name}')),
                );
              },
            ),
          ),
        ),
      ],
      flexibleSpace: FlexibleSpaceBar(
        background: Stack(
          fit: StackFit.expand,
          children: [
            Image.network(
              widget.salon.coverUrl,
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => Container(
                color: const Color(0xFF004D40),
                child: const Center(
                  child: Icon(Icons.spa_rounded, color: Colors.white70, size: 64),
                ),
              ),
            ),
            Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Colors.black.withOpacity(0.3),
                    Colors.black.withOpacity(0.7),
                  ],
                ),
              ),
            ),
            Positioned(
              left: 16,
              bottom: 16,
              right: 16,
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: SuperAppTheme.primaryEmerald,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Text(
                      'VERIFIED SALON PARTNER',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ),
                  const Spacer(),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.9),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.star_rounded, color: Color(0xFFFFB300), size: 16),
                        const SizedBox(width: 4),
                        Text(
                          '${widget.salon.rating}',
                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHeaderCard() {
    return Container(
      color: Colors.white,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.salon.name,
                      style: SuperAppTheme.titleLarge.copyWith(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '${widget.salon.category} • ${widget.salon.genderTarget}',
                      style: SuperAppTheme.bodySmall.copyWith(
                        color: SuperAppTheme.textMuted,
                        fontSize: 12.5,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xFFE8F5E9),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 6,
                      height: 6,
                      decoration: const BoxDecoration(
                        color: Color(0xFF00C853),
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 5),
                    Text(
                      widget.salon.openTiming,
                      style: const TextStyle(
                        color: Color(0xFF2E7D32),
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              const Icon(Icons.location_on_outlined, color: SuperAppTheme.primaryEmerald, size: 16),
              const SizedBox(width: 4),
              Expanded(
                child: Text(
                  widget.salon.address,
                  style: SuperAppTheme.bodySmall.copyWith(fontSize: 12),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              Text(
                '${widget.salon.distanceKm} km away',
                style: SuperAppTheme.labelSmall.copyWith(
                  color: SuperAppTheme.primaryEmerald,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Calling ${widget.salon.name}: ${widget.salon.phone}')),
                    );
                  },
                  icon: const Icon(Icons.phone_outlined, size: 16),
                  label: const Text('Call Salon'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: SuperAppTheme.textDark,
                    side: BorderSide(color: Colors.grey.shade300),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () {
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Opening directions to ${widget.salon.name}')),
                    );
                  },
                  icon: const Icon(Icons.directions_outlined, size: 16),
                  label: const Text('Directions'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: SuperAppTheme.textDark,
                    side: BorderSide(color: Colors.grey.shade300),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildLoyaltyStrip() {
    return Container(
      margin: const EdgeInsets.all(12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFFE8F5E9), Color(0xFFF1F8E9)],
        ),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFC8E6C9)),
      ),
      child: Row(
        children: [
          const Text('🪙', style: TextStyle(fontSize: 24)),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  widget.salon.offerBadge,
                  style: const TextStyle(
                    color: Color(0xFF2E7D32),
                    fontWeight: FontWeight.w900,
                    fontSize: 11,
                  ),
                ),
                Text(
                  widget.salon.loyaltyPerk,
                  style: const TextStyle(
                    color: Color(0xFF1B5E20),
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildServicesTab() {
    if (_services.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 48),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Text('✂️', style: TextStyle(fontSize: 44)),
              const SizedBox(height: 12),
              const Text(
                'No Services Available',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.black87),
              ),
              const SizedBox(height: 6),
              Text(
                'All services have been cleared by the salon owner. When the owner adds new services in the business panel, they will appear here automatically.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12, color: Colors.grey.shade600, height: 1.4),
              ),
            ],
          ),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 120),
      itemCount: _services.length,
      separatorBuilder: (_, __) => const SizedBox(height: 10),
      itemBuilder: (context, index) {
        final s = _services[index];
        final isSelected = _selectedServiceIds.contains(s.id);

        return Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: isSelected ? SuperAppTheme.primaryEmerald : Colors.grey.shade200,
              width: isSelected ? 2 : 1,
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.03),
                blurRadius: 6,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (s.popularityBadge != null)
                          Container(
                            margin: const EdgeInsets.only(bottom: 4),
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFFECB3),
                              borderRadius: BorderRadius.circular(4),
                            ),
                            child: Text(
                              s.popularityBadge!,
                              style: const TextStyle(
                                color: Color(0xFFE65100),
                                fontSize: 9.5,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        Text(
                          s.name,
                          style: SuperAppTheme.titleMedium.copyWith(
                            fontWeight: FontWeight.w700,
                            fontSize: 14,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${s.category} • ${s.durationMinutes} mins',
                          style: SuperAppTheme.bodySmall.copyWith(
                            color: SuperAppTheme.textMuted,
                            fontSize: 11.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        '₹${s.offerPrice.toInt()}',
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                          color: Color(0xFF1B5E20),
                        ),
                      ),
                      if (s.price > s.offerPrice)
                        Text(
                          '₹${s.price.toInt()}',
                          style: const TextStyle(
                            fontSize: 11,
                            color: Colors.grey,
                            decoration: TextDecoration.lineThrough,
                          ),
                        ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                s.description,
                style: SuperAppTheme.bodySmall.copyWith(
                  fontSize: 11.5,
                  color: Colors.black87,
                ),
              ),
              if (s.includedItems.isNotEmpty) ...[
                const SizedBox(height: 8),
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: s.includedItems.map((item) {
                    return Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF1F8E9),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        '✓ $item',
                        style: const TextStyle(
                          fontSize: 10,
                          color: Color(0xFF33691E),
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    );
                  }).toList(),
                ),
              ],
              const SizedBox(height: 12),
              Align(
                alignment: Alignment.centerRight,
                child: SizedBox(
                  height: 34,
                  child: ElevatedButton(
                    onPressed: () {
                      setState(() {
                        if (isSelected) {
                          _selectedServiceIds.remove(s.id);
                        } else {
                          _selectedServiceIds.add(s.id);
                        }
                      });
                    },
                    style: ElevatedButton.styleFrom(
                      backgroundColor: isSelected ? Colors.red.shade50 : SuperAppTheme.primaryEmerald,
                      foregroundColor: isSelected ? Colors.red.shade700 : Colors.white,
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(8),
                        side: isSelected ? BorderSide(color: Colors.red.shade300) : BorderSide.none,
                      ),
                    ),
                    child: Text(
                      isSelected ? 'Remove' : '+ Add Service',
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildStylistsTab() {
    if (_stylists.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 48),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Text('💇', style: TextStyle(fontSize: 44)),
              const SizedBox(height: 12),
              const Text(
                'No Stylists Listed Yet',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.black87),
              ),
              const SizedBox(height: 6),
              Text(
                'Stylists added by the salon owner in the business panel will appear here automatically.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12, color: Colors.grey.shade600, height: 1.4),
              ),
            ],
          ),
        ),
      );
    }

    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 120),
      itemCount: _stylists.length,
      separatorBuilder: (_, __) => const SizedBox(height: 10),
      itemBuilder: (context, index) {
        final st = _stylists[index];
        final isSelected = _selectedStylistId == st.id;

        return InkWell(
          onTap: () {
            setState(() {
              _selectedStylistId = isSelected ? null : st.id;
            });
          },
          borderRadius: BorderRadius.circular(14),
          child: Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: isSelected ? SuperAppTheme.primaryEmerald : Colors.grey.shade200,
                width: isSelected ? 2 : 1,
              ),
            ),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 26,
                  backgroundColor: const Color(0xFFE0F2F1),
                  child: Text(st.avatarEmoji, style: const TextStyle(fontSize: 26)),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Text(
                            st.name,
                            style: SuperAppTheme.titleMedium.copyWith(
                              fontWeight: FontWeight.w700,
                              fontSize: 14,
                            ),
                          ),
                          const Spacer(),
                          Row(
                            children: [
                              const Icon(Icons.star_rounded, color: Color(0xFFFFB300), size: 16),
                              Text(
                                '${st.rating}',
                                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                              ),
                            ],
                          ),
                        ],
                      ),
                      Text(
                        '${st.role} • ${st.experience}',
                        style: SuperAppTheme.bodySmall.copyWith(
                          color: SuperAppTheme.textMuted,
                          fontSize: 12,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 4,
                        children: st.specialties.map((spec) {
                          return Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF5F5F5),
                              borderRadius: BorderRadius.circular(4),
                            ),
                            child: Text(spec, style: const TextStyle(fontSize: 9.5, color: Colors.black87)),
                          );
                        }).toList(),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Icon(
                  isSelected ? Icons.check_circle_rounded : Icons.radio_button_unchecked_rounded,
                  color: isSelected ? SuperAppTheme.primaryEmerald : Colors.grey,
                  size: 22,
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildLoyaltyTab() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 120),
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFF2E7D32), Color(0xFF1B5E20)],
            ),
            borderRadius: BorderRadius.circular(16),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF1B5E20).withOpacity(0.3),
                blurRadius: 10,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Text('👑', style: TextStyle(fontSize: 28)),
                  const SizedBox(width: 10),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Glamour VIP Member Perks',
                        style: TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w800,
                          fontSize: 15,
                        ),
                      ),
                      Text(
                        'Universal Coins & Punch Rewards',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.85),
                          fontSize: 11,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              const Divider(color: Colors.white24, height: 24),
              const Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('Coins Earn Rate', style: TextStyle(color: Colors.white70, fontSize: 12)),
                  Text('10 Coins / ₹100', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
                ],
              ),
              const SizedBox(height: 6),
              const Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('Free Reward Stamp', style: TextStyle(color: Colors.white70, fontSize: 12)),
                  Text('Hair Spa on 5th Visit', style: TextStyle(color: Color(0xFFFFD54F), fontWeight: FontWeight.bold, fontSize: 13)),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildBookedHistoryTab() {
    final totalCount = _salonBookings.length;
    final confirmedCount = _salonBookings.where((b) {
      final s = (b['status'] ?? '').toString().toUpperCase();
      return s == 'CONFIRMED' || s == 'APPROVED';
    }).length;
    final inProgressCount = _salonBookings.where((b) {
      final s = (b['status'] ?? '').toString().toUpperCase();
      return s == 'IN_PROGRESS' || s == 'STARTED';
    }).length;
    final completedCount = _salonBookings.where((b) {
      final s = (b['status'] ?? '').toString().toUpperCase();
      return s == 'COMPLETED';
    }).length;
    final pendingCount = _salonBookings.where((b) {
      final s = (b['status'] ?? '').toString().toUpperCase();
      return s == 'PENDING';
    }).length;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 120),
      children: [
        // Summary Counts Row
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.grey.shade200),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.04),
                blurRadius: 8,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Salon Booking Summary',
                    style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: SuperAppTheme.primaryEmerald.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      'Live Tracking Active',
                      style: TextStyle(
                        color: SuperAppTheme.primaryEmerald,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  _buildSummaryBadge('Total', '$totalCount', const Color(0xFF1E293B), const Color(0xFFF1F5F9)),
                  const SizedBox(width: 6),
                  _buildSummaryBadge('Pending', '$pendingCount', const Color(0xFFE65100), const Color(0xFFFFF3E0)),
                  const SizedBox(width: 6),
                  _buildSummaryBadge('Confirmed', '$confirmedCount', const Color(0xFF2E7D32), const Color(0xFFE8F5E9)),
                  const SizedBox(width: 6),
                  _buildSummaryBadge('In Service', '$inProgressCount', const Color(0xFF1565C0), const Color(0xFFE3F2FD)),
                  const SizedBox(width: 6),
                  _buildSummaryBadge('Done', '$completedCount', const Color(0xFF00796B), const Color(0xFFE0F2F1)),
                ],
              ),
            ],
          ),
        ),

        const SizedBox(height: 16),

        if (_salonBookings.isEmpty)
          Container(
            padding: const EdgeInsets.all(28),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: Colors.grey.shade200),
            ),
            child: Column(
              children: [
                const Text('📅', style: TextStyle(fontSize: 44)),
                const SizedBox(height: 12),
                Text(
                  'No Bookings Yet at ${widget.salon.name}',
                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 15),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 6),
                Text(
                  'Book a hair spa, styling, or facial appointment below. You can track salon owner approval, assigned stylist, and live service status in real-time right here.',
                  style: TextStyle(fontSize: 12, color: Colors.grey.shade600, height: 1.4),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 16),
                ElevatedButton.icon(
                  onPressed: _openBookingBottomSheet,
                  icon: const Icon(Icons.add_task_rounded, size: 16),
                  label: const Text('Book Your First Appointment', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: SuperAppTheme.primaryEmerald,
                    foregroundColor: Colors.white,
                    shape: const StadiumBorder(),
                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                  ),
                ),
              ],
            ),
          )
        else
          ..._salonBookings.map((b) {
            final status = (b['status'] ?? 'PENDING').toString().toUpperCase();
            String statusLabel;
            Color statusColor;
            IconData statusIcon;

            if (status == 'PENDING') {
              statusLabel = '⏳ Awaiting Salon Approval';
              statusColor = const Color(0xFFE65100);
              statusIcon = Icons.hourglass_top_rounded;
            } else if (status == 'CONFIRMED' || status == 'APPROVED') {
              statusLabel = '🎉 Confirmed & Approved';
              statusColor = const Color(0xFF2E7D32);
              statusIcon = Icons.check_circle_rounded;
            } else if (status == 'IN_PROGRESS' || status == 'STARTED') {
              statusLabel = '✂️ Stylist In Progress';
              statusColor = const Color(0xFF1565C0);
              statusIcon = Icons.content_cut_rounded;
            } else if (status == 'COMPLETED') {
              statusLabel = '✨ Service Completed & Paid';
              statusColor = const Color(0xFF00796B);
              statusIcon = Icons.verified_rounded;
            } else {
              statusLabel = '❌ Cancelled';
              statusColor = const Color(0xFFD32F2F);
              statusIcon = Icons.cancel_rounded;
            }

            final bookingNumber = (b['bookingNumber'] ?? b['id'] ?? '').toString();
            final serviceName = (b['serviceName'] ?? 'Salon Service').toString();
            final stylistName = (b['staffName'] ?? 'Senior Stylist').toString();
            final dateStr = (b['bookingDate'] ?? 'Today').toString();
            final timeStr = (b['bookingTime'] ?? '').toString();
            final num amount = (b['amount'] is num) ? (b['amount'] as num) : 0;
            final isCompleted = status == 'COMPLETED';

            return Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(15),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: statusColor.withValues(alpha: 0.4), width: 1.5),
                boxShadow: [
                  BoxShadow(
                    color: statusColor.withValues(alpha: 0.06),
                    blurRadius: 10,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Top Row: Booking # & Status Badge
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF1F5F9),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          '#$bookingNumber',
                          style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 11, fontFamily: 'monospace'),
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                        decoration: BoxDecoration(
                          color: statusColor.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(statusIcon, size: 12, color: statusColor),
                            const SizedBox(width: 4),
                            Text(
                              statusLabel,
                              style: TextStyle(
                                color: statusColor,
                                fontWeight: FontWeight.w800,
                                fontSize: 10.5,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 10),

                  // Service & Stylist Details
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 42,
                        height: 42,
                        decoration: BoxDecoration(
                          color: SuperAppTheme.primaryEmerald.withValues(alpha: 0.1),
                          shape: BoxShape.circle,
                        ),
                        child: const Center(
                          child: Text('💇', style: TextStyle(fontSize: 20)),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              serviceName,
                              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              'Stylist: $stylistName • $dateStr at $timeStr',
                              style: TextStyle(fontSize: 11, color: Colors.grey.shade700),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              'Charge: ₹$amount • ${b['paymentMethod'] == 'ONLINE_QR' ? 'Prepaid UPI' : 'Cash on Shop'}',
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: SuperAppTheme.darkHeaderGreen),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 12),

                  // Action Button
                  SizedBox(
                    width: double.infinity,
                    height: 38,
                    child: ElevatedButton.icon(
                      onPressed: () {
                        SalonBookingTrackerSheet.show(
                          context,
                          bookingId: (b['id'] ?? '').toString(),
                          bookingNumber: bookingNumber,
                          salonName: widget.salon.name,
                          serviceName: serviceName,
                          stylistName: stylistName,
                          bookingDate: dateStr,
                          bookingTime: timeStr,
                          amount: amount.toDouble(),
                          customerPhone: (b['customerPhone'] ?? '+91 98765 43210').toString(),
                          initialStatus: status,
                        );
                      },
                      icon: Icon(
                        isCompleted ? Icons.receipt_long_rounded : Icons.radar_rounded,
                        size: 16,
                      ),
                      label: Text(
                        isCompleted ? 'View Receipt & Details' : 'Track Live Status & Owner Approval 🔔',
                        style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 12),
                      ),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: statusColor,
                        foregroundColor: Colors.white,
                        shape: const StadiumBorder(),
                        elevation: 0,
                      ),
                    ),
                  ),
                ],
              ),
            );
          }),
      ],
    );
  }

  Widget _buildSummaryBadge(String label, String value, Color textColor, Color bgColor) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 8),
        decoration: BoxDecoration(
          color: bgColor,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Column(
          children: [
            Text(
              value,
              style: TextStyle(
                fontWeight: FontWeight.w900,
                fontSize: 14,
                color: textColor,
              ),
            ),
            const SizedBox(height: 1),
            Text(
              label,
              style: TextStyle(
                fontSize: 9.5,
                fontWeight: FontWeight.bold,
                color: textColor.withValues(alpha: 0.8),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildReviewsTab() {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 120),
      children: [
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: Colors.grey.shade200),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const CircleAvatar(
                    radius: 18,
                    backgroundColor: Color(0xFFE8F5E9),
                    child: Text('AS', style: TextStyle(color: Color(0xFF2E7D32), fontWeight: FontWeight.bold)),
                  ),
                  const SizedBox(width: 10),
                  const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Aarav Sharma', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                      Text('Visited 3 days ago • Verified Customer', style: TextStyle(fontSize: 10, color: Colors.grey)),
                    ],
                  ),
                  const Spacer(),
                  const Row(
                    children: [
                      Icon(Icons.star_rounded, color: Color(0xFFFFB300), size: 16),
                      Text('5.0', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 8),
              const Text(
                'Got the Keratin Hair Spa and Beard Trim from Pooja. Top notch service, hygiene was excellent, and the complimentary head massage was so relaxing!',
                style: TextStyle(fontSize: 12, height: 1.4),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildBottomBookingBar() {
    final count = _selectedServiceIds.length;

    return Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.08),
            blurRadius: 10,
            offset: const Offset(0, -3),
          ),
        ],
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  count == 0 ? 'No service selected' : '$count service(s) selected • $_totalDuration mins',
                  style: const TextStyle(fontSize: 11, color: Colors.grey, fontWeight: FontWeight.w600),
                ),
                Text(
                  count == 0 ? 'Pick from Services tab' : '₹${_totalPrice.toInt()}',
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFF1B5E20)),
                ),
              ],
            ),
          ),
          SizedBox(
            height: 46,
            child: ElevatedButton.icon(
              onPressed: () => _openBookingBottomSheet(),
              icon: const Icon(Icons.calendar_month_rounded, size: 18),
              label: const Text('Book Appointment', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
              style: ElevatedButton.styleFrom(
                backgroundColor: SuperAppTheme.primaryEmerald,
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _openBookingBottomSheet() {
    if (_services.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('No services currently available to book.')),
      );
      return;
    }

    // If no service selected, preselect the first service
    if (_selectedServiceIds.isEmpty && _services.isNotEmpty) {
      _selectedServiceIds.add(_services.first.id);
    }

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (modalCtx) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            return Container(
              height: MediaQuery.of(context).size.height * 0.75,
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
              ),
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Text(
                        'Select Slot & Stylist',
                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                      ),
                      const Spacer(),
                      IconButton(
                        icon: const Icon(Icons.close_rounded),
                        onPressed: () => Navigator.of(modalCtx).pop(),
                      ),
                    ],
                  ),
                  const Divider(),
                  Expanded(
                    child: SingleChildScrollView(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            '1. Choose Date',
                            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              _buildDateChip('Today', DateTime.now(), setModalState),
                              const SizedBox(width: 8),
                              _buildDateChip('Tomorrow', DateTime.now().add(const Duration(days: 1)), setModalState),
                              const SizedBox(width: 8),
                              _buildDateChip('Day After', DateTime.now().add(const Duration(days: 2)), setModalState),
                            ],
                          ),
                          const SizedBox(height: 18),
                          const Text(
                            '2. Available Time Slot',
                            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: _timeSlots.map((slot) {
                              final isSelected = _selectedTimeSlot == slot;
                              return ChoiceChip(
                                label: Text(slot),
                                selected: isSelected,
                                selectedColor: const Color(0xFFE8F5E9),
                                labelStyle: TextStyle(
                                  color: isSelected ? const Color(0xFF2E7D32) : Colors.black87,
                                  fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                                  fontSize: 12,
                                ),
                                onSelected: (_) {
                                  setModalState(() {
                                    _selectedTimeSlot = slot;
                                  });
                                },
                              );
                            }).toList(),
                          ),
                          const SizedBox(height: 18),
                          const Text(
                            '3. Preferred Stylist',
                            style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [
                              ChoiceChip(
                                label: const Text('Any Available Stylist'),
                                selected: _selectedStylistId == null,
                                selectedColor: const Color(0xFFE8F5E9),
                                onSelected: (_) {
                                  setModalState(() {
                                    _selectedStylistId = null;
                                  });
                                },
                              ),
                              ..._stylists.map((st) {
                                final isSelected = _selectedStylistId == st.id;
                                return ChoiceChip(
                                  label: Text('${st.avatarEmoji} ${st.name}'),
                                  selected: isSelected,
                                  selectedColor: const Color(0xFFE8F5E9),
                                  onSelected: (_) {
                                    setModalState(() {
                                      _selectedStylistId = st.id;
                                    });
                                  },
                                );
                              }),
                            ],
                          ),
                          const SizedBox(height: 20),
                          Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF5F5F5),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      '${_selectedServiceIds.length} service(s) • Total bill',
                                      style: const TextStyle(fontSize: 11, color: Colors.grey),
                                    ),
                                    Text(
                                      '₹${_totalPrice.toInt()}',
                                      style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF1B5E20)),
                                    ),
                                  ],
                                ),
                                const Text(
                                  'Pay at Salon (Cash/UPI)',
                                  style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Colors.black87),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: ElevatedButton(
                      onPressed: () async {
                        Navigator.of(modalCtx).pop();
                        final bookingNumber = await _submitBookingToBackend();
                        _fetchSalonBookings();
                        _showConfirmationDialog(bookingNumber);
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: SuperAppTheme.primaryEmerald,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: const Text('Confirm Appointment', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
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

  Future<String> _submitBookingToBackend() async {
    final selectedServices = _services.where((s) => _selectedServiceIds.contains(s.id)).toList();
    final firstService = selectedServices.isNotEmpty
        ? selectedServices.first
        : (_services.isNotEmpty ? _services.first : null);

    final stylistName = _selectedStylistId == null
        ? 'Any Available Stylist'
        : _stylists.firstWhere(
            (s) => s.id == _selectedStylistId,
            orElse: () => _stylists.isNotEmpty
                ? _stylists.first
                : const SalonStylistModel(
                    id: 'any',
                    name: 'Assigned Stylist',
                    role: 'Stylist',
                    experience: '1 Year Exp.',
                    rating: 5.0,
                    avatarEmoji: '✂️',
                    specialties: [],
                  ),
          ).name;

    final dateFormatted = '${_selectedDate.year}-${_selectedDate.month.toString().padLeft(2, '0')}-${_selectedDate.day.toString().padLeft(2, '0')}';

    final serviceId = firstService?.id ?? 'srv-appointment';
    final serviceName = selectedServices.isNotEmpty
        ? (selectedServices.length > 1
            ? '${selectedServices.first.name} (+${selectedServices.length - 1} more)'
            : selectedServices.first.name)
        : (firstService?.name ?? 'Salon Appointment');
    final serviceCategory = firstService?.category ?? 'Hair Care & Styling';
    final duration = _totalDuration > 0 ? _totalDuration : (firstService?.durationMinutes ?? 45);
    final amount = _totalPrice > 0 ? _totalPrice : (firstService?.offerPrice ?? 499.0);

    final payload = {
      'businessId': widget.salon.id,
      'customerName': 'Subhra Jena (Mobile Customer)',
      'customerPhone': '+91 98765 43210',
      'serviceId': serviceId,
      'serviceName': serviceName,
      'serviceCategory': serviceCategory,
      'durationMinutes': duration,
      'amount': amount,
      'bookingDate': dateFormatted,
      'bookingTime': _selectedTimeSlot,
      'staffId': _selectedStylistId,
      'staffName': stylistName,
      'paymentMethod': 'CASH_ON_SHOP',
      'notes': 'Booked via HeyLane Customer Mobile App',
    };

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
          connectTimeout: const Duration(seconds: 4),
          receiveTimeout: const Duration(seconds: 4),
        ));

        final response = await dio.post(
          '/customer/salon/bookings',
          data: payload,
        );

        if (response.statusCode == 201 || response.statusCode == 200) {
          final data = response.data;
          if (data != null && data['bookingNumber'] != null) {
            _lastCreatedBookingId = data['id']?.toString() ?? data['bookingNumber'].toString();
            return data['bookingNumber'].toString();
          }
        }
      } catch (_) {
        // Try next candidate endpoint
      }
    }

    return 'SLN-BK-${DateTime.now().millisecondsSinceEpoch.toString().substring(7)}';
  }

  Widget _buildDateChip(String label, DateTime date, StateSetter setModalState) {
    final isSelected = _selectedDate.day == date.day && _selectedDate.month == date.month;

    return Expanded(
      child: InkWell(
        onTap: () {
          setModalState(() {
            _selectedDate = date;
          });
        },
        borderRadius: BorderRadius.circular(10),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            color: isSelected ? const Color(0xFFE8F5E9) : Colors.white,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: isSelected ? SuperAppTheme.primaryEmerald : Colors.grey.shade300,
              width: isSelected ? 2 : 1,
            ),
          ),
          child: Column(
            children: [
              Text(
                label,
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                  color: isSelected ? const Color(0xFF2E7D32) : Colors.black87,
                ),
              ),
              Text(
                '${date.day}/${date.month}',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.bold,
                  color: isSelected ? const Color(0xFF2E7D32) : Colors.grey.shade700,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showConfirmationDialog(String bookingNumber) {
    showDialog(
      context: context,
      builder: (ctx) {
        return AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const CircleAvatar(
                radius: 32,
                backgroundColor: Color(0xFFE8F5E9),
                child: Icon(Icons.check_circle_rounded, color: Color(0xFF2E7D32), size: 48),
              ),
              const SizedBox(height: 16),
              const Text(
                'Appointment Confirmed!',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 6),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: const Color(0xFFE8F5E9),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text(
                  'Booking: $bookingNumber',
                  style: const TextStyle(fontSize: 12, color: Color(0xFF2E7D32), fontWeight: FontWeight.bold),
                ),
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF9F9F9),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Salon:', style: TextStyle(fontSize: 12, color: Colors.grey)),
                        Text(widget.salon.name, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Date & Time:', style: TextStyle(fontSize: 12, color: Colors.grey)),
                        Text('${_selectedDate.day}/${_selectedDate.month} at $_selectedTimeSlot', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text('Stylist:', style: TextStyle(fontSize: 12, color: Colors.grey)),
                        Text(
                          _selectedStylistId == null
                              ? 'Any Available'
                              : _stylists.firstWhere(
                                  (s) => s.id == _selectedStylistId,
                                  orElse: () => _stylists.isNotEmpty
                                      ? _stylists.first
                                      : const SalonStylistModel(
                                          id: 'any',
                                          name: 'Assigned Stylist',
                                          role: 'Stylist',
                                          experience: '1 Year Exp.',
                                          rating: 5.0,
                                          avatarEmoji: '✂️',
                                          specialties: [],
                                        ),
                                ).name,
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              SizedBox(
                width: double.infinity,
                height: 46,
                child: ElevatedButton.icon(
                  onPressed: () {
                    Navigator.of(ctx).pop();
                    _tabController.animateTo(2);
                    SalonBookingTrackerSheet.show(
                      context,
                      bookingId: _lastCreatedBookingId ?? bookingNumber,
                      bookingNumber: bookingNumber,
                      salonName: widget.salon.name,
                      serviceName: _services.isNotEmpty ? _services.first.name : 'Salon Service',
                      stylistName: _selectedStylistId == null ? 'Any Available Stylist' : (_stylists.firstWhere((s) => s.id == _selectedStylistId, orElse: () => _stylists.first).name),
                      bookingDate: '${_selectedDate.year}-${_selectedDate.month.toString().padLeft(2, '0')}-${_selectedDate.day.toString().padLeft(2, '0')}',
                      bookingTime: _selectedTimeSlot,
                      amount: _totalPrice > 0 ? _totalPrice : 499.0,
                    );
                  },
                  icon: const Icon(Icons.radar_rounded, size: 18),
                  label: const Text('Track Live Status (Owner Approval)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: SuperAppTheme.primaryEmerald,
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
              ),
              const SizedBox(height: 6),
              SizedBox(
                width: double.infinity,
                child: TextButton(
                  onPressed: () {
                    Navigator.of(ctx).pop();
                    _tabController.animateTo(2);
                  },
                  child: const Text('View in Booked History', style: TextStyle(color: SuperAppTheme.primaryEmerald, fontWeight: FontWeight.bold)),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _SliverTabHeaderDelegate extends SliverPersistentHeaderDelegate {
  final TabBar tabBar;

  _SliverTabHeaderDelegate(this.tabBar);

  @override
  double get minExtent => 48.0;

  @override
  double get maxExtent => 48.0;

  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) {
    return Container(
      height: 48,
      decoration: BoxDecoration(
        color: Colors.white,
        border: Border(
          bottom: BorderSide(color: Colors.grey.shade200, width: 1),
        ),
        boxShadow: shrinkOffset > 0
            ? [
                BoxShadow(
                  color: Colors.black.withOpacity(0.06),
                  blurRadius: 4,
                  offset: const Offset(0, 2),
                ),
              ]
            : null,
      ),
      child: tabBar,
    );
  }

  @override
  bool shouldRebuild(_SliverTabHeaderDelegate oldDelegate) {
    return false;
  }
}

