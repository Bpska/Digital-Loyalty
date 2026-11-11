import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/history/presentation/history_controller.dart';
import 'package:scanloyal_customer/features/kirana/presentation/kirana_bill_receipt_sheet.dart';
import 'package:scanloyal_customer/features/kirana/presentation/kirana_order_tracker_sheet.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/features/salon/presentation/salon_booking_tracker_sheet.dart';
import 'package:scanloyal_customer/features/superapp/superapp_providers.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

class ActivityOrdersScreen extends ConsumerStatefulWidget {
  const ActivityOrdersScreen({super.key});

  @override
  ConsumerState<ActivityOrdersScreen> createState() => _ActivityOrdersScreenState();
}

class _ActivityOrdersScreenState extends ConsumerState<ActivityOrdersScreen> {
  int _selectedFilter = 0;
  final List<String> _filters = ['All', 'Food & Dine-In', 'Salons & Spa', 'Kirana & Grocery', 'Rides', 'Stays', 'Doctor Tokens'];

  List<Map<String, dynamic>> _liveSalonBookings = [];
  List<Map<String, dynamic>> _liveKiranaOrders = [];
  Timer? _refreshTimer;

  @override
  void initState() {
    super.initState();
    _fetchLiveSalonBookings();
    _fetchLiveKiranaOrders();
    _refreshTimer = Timer.periodic(const Duration(milliseconds: 2500), (_) {
      if (mounted) {
        _fetchLiveSalonBookings();
        _fetchLiveKiranaOrders();
      }
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      try {
        ref.read(historyRepositoryProvider).load();
      } catch (_) {}
    });
  }

  @override
  void dispose() {
    _refreshTimer?.cancel();
    super.dispose();
  }

  Future<void> _fetchLiveSalonBookings() async {
    final candidateUrls = [
      'http://127.0.0.1:4000/api/v1',
      'http://192.168.29.13:4000/api/v1',
      'http://10.0.2.2:4000/api/v1',
      AppEnvironment.defaultDevBaseUrl,
    ];

    for (final base in candidateUrls) {
      try {
        final dio = Dio(BaseOptions(
          baseUrl: base,
          connectTimeout: const Duration(seconds: 2),
          receiveTimeout: const Duration(seconds: 2),
        ));
        final res = await dio.get('/customer/salon/bookings');
        if (res.statusCode == 200 && res.data is List && mounted) {
          final list = (res.data as List).map((e) => Map<String, dynamic>.from(e as Map)).toList();
          final hasChanged = _liveSalonBookings.length != list.length ||
              list.any((item) => !_liveSalonBookings.any((b) => item['id'] == b['id'] && item['status'] == b['status']));
          if (hasChanged) {
            setState(() {
              _liveSalonBookings = list;
            });
          }
          break;
        }
      } catch (_) {}
    }
  }

  Future<String?> _resolveUserPhone() async {
    try {
      final sessionUser = ref.read(sessionControllerProvider).value?.user;
      if (sessionUser?.phone != null && sessionUser!.phone!.isNotEmpty) {
        return sessionUser.phone;
      }
    } catch (_) {}
    try {
      final profile = ref.read(profileControllerProvider).value;
      if (profile?.phone != null && profile!.phone.isNotEmpty) {
        return profile.phone;
      }
    } catch (_) {}
    try {
      final stored = await const FlutterSecureStorage().read(key: 'user_phone');
      if (stored != null && stored.isNotEmpty) return stored;
    } catch (_) {}
    return null;
  }

  Future<void> _fetchLiveKiranaOrders() async {
    final candidateUrls = [
      'http://127.0.0.1:4000/api/v1',
      'http://192.168.29.13:4000/api/v1',
      'http://10.0.2.2:4000/api/v1',
      AppEnvironment.defaultDevBaseUrl,
    ];

    final userPhone = await _resolveUserPhone();
    final Map<String, dynamic> qParams = {};
    if (userPhone != null && userPhone.isNotEmpty) {
      qParams['customerPhone'] = userPhone;
    }

    for (final base in candidateUrls) {
      try {
        final dio = Dio(BaseOptions(
          baseUrl: base,
          connectTimeout: const Duration(seconds: 2),
          receiveTimeout: const Duration(seconds: 2),
        ));
        final res = await dio.get('/customer/kirana/orders', queryParameters: qParams);
        if (res.statusCode == 200 && mounted) {
          final raw = res.data;
          final List list = raw is List ? raw : (raw is Map && raw['orders'] is List ? raw['orders'] : []);
          final mapped = list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
          final hasChanged = _liveKiranaOrders.length != mapped.length ||
              mapped.any((item) => !_liveKiranaOrders.any((b) => item['id'] == b['id'] && item['status'] == b['status']));
          if (hasChanged) {
            setState(() {
              _liveKiranaOrders = mapped;
            });
          }
          break;
        }
      } catch (_) {}
    }
  }

  @override
  Widget build(BuildContext context) {
    // Calculate active and past salon bookings
    final activeSalonBookings = _liveSalonBookings.where((b) {
      final s = (b['status'] ?? '').toString().toUpperCase();
      return s == 'PENDING' || s == 'CONFIRMED' || s == 'APPROVED' || s == 'IN_PROGRESS' || s == 'STARTED';
    }).toList();

    final activeKiranaOrders = _liveKiranaOrders.where((o) {
      final s = (o['status'] ?? '').toString().toUpperCase();
      return s == 'PENDING';
    }).toList();

    final pastSalonBookings = _liveSalonBookings.where((b) {
      final s = (b['status'] ?? '').toString().toUpperCase();
      return s == 'COMPLETED' || s == 'CANCELLED';
    }).toList();

    final pastKiranaOrders = _liveKiranaOrders.where((o) {
      final s = (o['status'] ?? '').toString().toUpperCase();
      return s == 'BILLED' || s == 'COMPLETED';
    }).toList();

    final showSalon = _selectedFilter == 0 || _selectedFilter == 2;
    final showKirana = _selectedFilter == 0 || _selectedFilter == 3;
    final totalActiveCount = (showSalon ? activeSalonBookings.length : 0) + (showKirana ? activeKiranaOrders.length : 0);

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
              Text('In Progress ($totalActiveCount)', style: SuperAppTheme.titleLarge.copyWith(fontSize: 15)),
            ],
          ),
          const SizedBox(height: 10),

          // Dynamic Active Salon Bookings from DB
          if (showSalon) ...[
            for (final b in activeSalonBookings) ...[
              () {
                final status = (b['status'] ?? 'PENDING').toString().toUpperCase();
                String statusLabel;
                Color statusColor;

                if (status == 'PENDING') {
                  statusLabel = '⏳ AWAITING SALON APPROVAL';
                  statusColor = const Color(0xFFF57C00);
                } else if (status == 'CONFIRMED' || status == 'APPROVED') {
                  statusLabel = '🎉 APPOINTMENT APPROVED';
                  statusColor = const Color(0xFF2E7D32);
                } else if (status == 'IN_PROGRESS' || status == 'STARTED') {
                  statusLabel = '✂️ SERVICE IN PROGRESS';
                  statusColor = const Color(0xFF1565C0);
                } else {
                  statusLabel = status;
                  statusColor = SuperAppTheme.primaryEmerald;
                }

                final num amount = (b['amount'] is num) ? (b['amount'] as num) : 0;
                final bookingNumber = (b['bookingNumber'] ?? b['id'] ?? '').toString();
                final serviceName = (b['serviceName'] ?? 'Salon Service').toString();
                final stylistName = (b['staffName'] ?? 'Senior Stylist').toString();
                final dateStr = (b['bookingDate'] ?? 'Today').toString();
                final timeStr = (b['bookingTime'] ?? '').toString();

                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: _buildLiveActivityCard(
                    context,
                    icon: '💇',
                    title: 'Luxe Salon & Spa ($serviceName)',
                    subtitle: 'Booking #$bookingNumber • Stylist: $stylistName • $dateStr $timeStr',
                    status: statusLabel,
                    statusColor: statusColor,
                    price: '₹$amount',
                    actionText: 'Track Live Status & Notification 🔔',
                    onAction: () {
                      SalonBookingTrackerSheet.show(
                        context,
                        bookingId: (b['id'] ?? '').toString(),
                        bookingNumber: bookingNumber,
                        salonName: 'Luxe Salon & Spa',
                        serviceName: serviceName,
                        stylistName: stylistName,
                        bookingDate: dateStr,
                        bookingTime: timeStr,
                        amount: amount.toDouble(),
                        customerPhone: (b['customerPhone'] ?? '+91 99887 76655').toString(),
                        initialStatus: status,
                      );
                    },
                  ),
                );
              }(),
            ],
            if (activeSalonBookings.isEmpty)
              Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: SuperAppTheme.dividerColor),
                ),
                child: Column(
                  children: [
                    const Text('💇', style: TextStyle(fontSize: 32)),
                    const SizedBox(height: 8),
                    const Text('No Active Appointments', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                    const SizedBox(height: 4),
                    const Text('When you book an appointment, live owner approval and stylist progress will show here.', textAlign: TextAlign.center, style: TextStyle(fontSize: 12, color: SuperAppTheme.textMuted)),
                    const SizedBox(height: 12),
                    ElevatedButton(
                      onPressed: () => context.push('/salons'),
                      style: ElevatedButton.styleFrom(backgroundColor: SuperAppTheme.primaryEmerald, shape: const StadiumBorder()),
                      child: const Text('Explore Salons & Book', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
              ),
          ],

          // Dynamic Active Kirana Orders from DB
          if (showKirana && activeKiranaOrders.isNotEmpty) ...[
            for (final o in activeKiranaOrders) ...[
              () {
                final num amount = (o['totalAmount'] is num) ? (o['totalAmount'] as num) : 0;
                final orderNumber = (o['orderNumber'] ?? o['id'] ?? '').toString();
                final storeName = (o['businessName'] ?? 'Kirana Store').toString();
                final itemsList = o['items'] is List ? (o['items'] as List).map((it) => Map<String, dynamic>.from(it as Map)).toList() : <Map<String, dynamic>>[];
                final itemsCount = itemsList.length;

                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: _buildLiveActivityCard(
                    context,
                    icon: '🛒',
                    title: '$storeName ($itemsCount items)',
                    subtitle: 'Order #$orderNumber • Waiting for shop owner to create bill',
                    status: '⏳ ORDER SENT - AWAITING BILL',
                    statusColor: const Color(0xFFD97706),
                    price: '₹$amount',
                    actionText: 'Track Order & Live Bill Status 🔔',
                    onAction: () {
                      KiranaOrderTrackerSheet.show(
                        context,
                        orderId: (o['id'] ?? '').toString(),
                        orderNumber: orderNumber,
                        storeName: storeName,
                        totalAmount: amount.toDouble(),
                        items: itemsList,
                        customerPhone: (o['customerPhone'] ?? '').toString(),
                        initialStatus: 'PENDING',
                      );
                    },
                  ),
                );
              }(),
            ],
          ],

          const SizedBox(height: 12),

          // PAST ACTIVITY SECTION
          Text('Past Trips & Orders', style: SuperAppTheme.titleLarge.copyWith(fontSize: 15)),
          const SizedBox(height: 10),

          // Completed Salon Bookings from DB
          if (showSalon) ...[
            if (pastSalonBookings.isEmpty)
              Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: SuperAppTheme.dividerColor),
                ),
                child: const Center(
                  child: Text(
                    'No completed appointments yet.',
                    style: TextStyle(color: SuperAppTheme.textMuted, fontSize: 13),
                  ),
                ),
              )
            else
              for (final b in pastSalonBookings) ...[
                () {
                  final num amount = (b['amount'] is num) ? (b['amount'] as num) : 0;
                  final bookingNumber = (b['bookingNumber'] ?? b['id'] ?? '').toString();
                  final serviceName = (b['serviceName'] ?? 'Salon Service').toString();
                  final stylistName = (b['staffName'] ?? 'Senior Stylist').toString();
                  final dateStr = (b['bookingDate'] ?? 'Recent').toString();
                  final timeStr = (b['bookingTime'] ?? '').toString();
                  final coins = (amount * 0.1).round();

                  return _buildPastActivityCard(
                    context,
                    icon: '💇',
                    title: '$serviceName (Luxe Salon & Spa)',
                    date: '$dateStr, $timeStr',
                    details: 'Booking #$bookingNumber • Stylist: $stylistName • Completed & Paid',
                    amount: '₹$amount',
                    rating: '⭐ 5.0 (Service Completed)',
                    coinsEarned: '+$coins Coins',
                  );
                }(),
              ],
          ],

          // Completed Kirana Orders from DB
          if (showKirana && pastKiranaOrders.isNotEmpty) ...[
            for (final o in pastKiranaOrders) ...[
              () {
                final num amount = (o['totalAmount'] is num) ? (o['totalAmount'] as num) : 0;
                final orderNumber = (o['orderNumber'] ?? o['id'] ?? '').toString();
                final billNumber = (o['billNumber'] ?? 'INV-KIR-2001').toString();
                final storeName = (o['businessName'] ?? 'Kirana Store').toString();
                final dateStr = (o['billedAt'] ?? o['createdAt'] ?? 'Recent').toString().split('T').first;
                final itemsList = o['items'] is List ? (o['items'] as List).map((it) => Map<String, dynamic>.from(it as Map)).toList() : <Map<String, dynamic>>[];

                return Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: SuperAppTheme.surfaceWhite,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFFA7F3D0)),
                    boxShadow: SuperAppTheme.softShadow,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Row(
                            children: [
                              const Text('🛒', style: TextStyle(fontSize: 22)),
                              const SizedBox(width: 10),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(storeName, style: SuperAppTheme.titleMedium.copyWith(fontSize: 13.5)),
                                  Text(
                                    'Bill #$billNumber • Order #$orderNumber • $dateStr',
                                    style: const TextStyle(fontSize: 10.5, color: Color(0xFF0F766E), fontWeight: FontWeight.bold, fontFamily: 'monospace'),
                                  ),
                                ],
                              ),
                            ],
                          ),
                          Text(
                            '₹$amount',
                            style: SuperAppTheme.titleMedium.copyWith(fontWeight: FontWeight.w900, color: const Color(0xFF0F766E)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Items: ${itemsList.take(2).map((it) => "${it['quantity'] ?? it['qty'] ?? 1}x ${it['name']}").join(", ")}${itemsList.length > 2 ? " +${itemsList.length - 2} more" : ""}',
                        style: const TextStyle(fontSize: 11, color: Color(0xFF475569)),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: const Color(0xFFECFDF5),
                              borderRadius: BorderRadius.circular(6),
                              border: Border.all(color: const Color(0xFFA7F3D0)),
                            ),
                            child: const Text(
                              '✅ BILLED & READY',
                              style: TextStyle(fontSize: 9.5, fontWeight: FontWeight.w900, color: Color(0xFF065F46)),
                            ),
                          ),
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              OutlinedButton.icon(
                                onPressed: () {
                                  KiranaBillReceiptSheet.download(context, order: o);
                                },
                                icon: const Icon(Icons.download_rounded, size: 14),
                                label: const Text('Download', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                                style: OutlinedButton.styleFrom(
                                  foregroundColor: const Color(0xFF0F766E),
                                  side: const BorderSide(color: Color(0xFF0F766E)),
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                                  visualDensity: VisualDensity.compact,
                                ),
                              ),
                              const SizedBox(width: 8),
                              ElevatedButton.icon(
                                onPressed: () {
                                  KiranaBillReceiptSheet.show(context, order: o);
                                },
                                icon: const Icon(Icons.receipt_long, size: 14),
                                label: const Text('View Bill', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: const Color(0xFF0F766E),
                                  foregroundColor: Colors.white,
                                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                                  elevation: 0,
                                  visualDensity: VisualDensity.compact,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ],
                  ),
                );
              }(),
            ],
          ],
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
    VoidCallback? onAction,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: SuperAppTheme.surfaceWhite,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: statusColor.withValues(alpha: 0.5), width: 1.5),
        boxShadow: [
          BoxShadow(
            color: statusColor.withValues(alpha: 0.08),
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
                  color: statusColor.withValues(alpha: 0.12),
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
                if (onAction != null) {
                  onAction();
                  return;
                }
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
