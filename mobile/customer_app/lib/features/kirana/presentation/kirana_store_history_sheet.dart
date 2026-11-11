import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/kirana/presentation/kirana_bill_receipt_sheet.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';

class KiranaStoreHistorySheet extends ConsumerStatefulWidget {
  const KiranaStoreHistorySheet({
    super.key,
    required this.storeId,
    required this.storeName,
    this.customerPhone = '',
  });

  final String storeId;
  final String storeName;
  final String customerPhone;

  static void show(
    BuildContext context, {
    required String storeId,
    required String storeName,
    String customerPhone = '',
  }) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => KiranaStoreHistorySheet(
        storeId: storeId,
        storeName: storeName,
        customerPhone: customerPhone,
      ),
    );
  }

  @override
  ConsumerState<KiranaStoreHistorySheet> createState() => _KiranaStoreHistorySheetState();
}

class _KiranaStoreHistorySheetState extends ConsumerState<KiranaStoreHistorySheet> {
  List<Map<String, dynamic>> _history = [];
  bool _isLoading = true;
  String _activePhone = '';

  @override
  void initState() {
    super.initState();
    _fetchStoreHistory();
  }

  Future<void> _fetchStoreHistory() async {
    String phone = widget.customerPhone.trim();
    if (phone.isEmpty) {
      try {
        final sessionUser = ref.read(sessionControllerProvider).value?.user;
        if (sessionUser?.phone != null && sessionUser!.phone!.isNotEmpty) {
          phone = sessionUser.phone!;
        }
      } catch (_) {}
      if (phone.isEmpty) {
        try {
          final profile = ref.read(profileControllerProvider).value;
          if (profile?.phone != null && profile!.phone.isNotEmpty) {
            phone = profile.phone;
          }
        } catch (_) {}
      }
      if (phone.isEmpty) {
        try {
          final stored = await const FlutterSecureStorage().read(key: 'user_phone');
          if (stored != null && stored.isNotEmpty) {
            phone = stored;
          }
        } catch (_) {}
      }
    }

    if (mounted) {
      setState(() {
        _activePhone = phone;
      });
    }

    final candidateUrls = [
      'http://127.0.0.1:4000/api/v1',
      'http://192.168.29.13:4000/api/v1',
      'http://10.0.2.2:4000/api/v1',
      AppEnvironment.defaultDevBaseUrl,
    ];

    final queryParams = <String, dynamic>{
      'businessId': widget.storeId,
    };
    if (phone.isNotEmpty) {
      queryParams['customerPhone'] = phone;
    }

    for (final base in candidateUrls) {
      try {
        final dio = Dio(BaseOptions(
          baseUrl: base,
          connectTimeout: const Duration(seconds: 3),
          receiveTimeout: const Duration(seconds: 3),
        ));
        final res = await dio.get(
          '/customer/kirana/orders',
          queryParameters: queryParams,
        );

        if (res.statusCode == 200 && mounted) {
          final raw = res.data;
          final List list = raw is List ? raw : (raw is Map && raw['orders'] is List ? raw['orders'] : []);
          setState(() {
            _history = list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
            _isLoading = false;
          });
          return;
        }
      } catch (_) {}
    }

    if (mounted) {
      setState(() {
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.88,
      ),
      decoration: const BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Drag handle
          Center(
            child: Container(
              margin: const EdgeInsets.only(top: 12, bottom: 8),
              width: 44,
              height: 5,
              decoration: BoxDecoration(
                color: Colors.grey.shade300,
                borderRadius: BorderRadius.circular(10),
              ),
            ),
          ),

          // Header
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Store Purchase History',
                      style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFF1E293B)),
                    ),
                    Text(
                      _activePhone.isNotEmpty ? '${widget.storeName} • $_activePhone' : widget.storeName,
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF0F766E)),
                    ),
                  ],
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.close, color: Colors.grey),
                ),
              ],
            ),
          ),

          const Divider(height: 1),

          // Content
          Expanded(
            child: _isLoading
                ? const Center(
                    child: CircularProgressIndicator(color: Color(0xFF0F766E)),
                  )
                : _history.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(28),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                padding: const EdgeInsets.all(16),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF0F766E).withValues(alpha: 0.1),
                                  shape: BoxShape.circle,
                                ),
                                child: const Icon(Icons.receipt_long, size: 36, color: Color(0xFF0F766E)),
                              ),
                              const SizedBox(height: 14),
                              const Text(
                                'No Store Purchases Yet',
                                style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: Color(0xFF1E293B)),
                              ),
                              const SizedBox(height: 6),
                              Text(
                                'When you place an order here or the shop owner creates a bill with your phone number, your digital bills will appear here.',
                                textAlign: TextAlign.center,
                                style: TextStyle(fontSize: 12, color: Colors.grey.shade600, height: 1.4),
                              ),
                            ],
                          ),
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                        itemCount: _history.length,
                        itemBuilder: (context, index) {
                          final item = _history[index];
                          final status = (item['status'] ?? 'PENDING').toString().toUpperCase();
                          final isBilled = status == 'BILLED' || status == 'COMPLETED';
                          final billNo = (item['billNumber'] ?? item['bill_number'] ?? '').toString();
                          final orderNo = (item['orderNumber'] ?? item['order_number'] ?? '').toString();
                          final total = (item['totalAmount'] is num)
                              ? (item['totalAmount'] as num).toDouble()
                              : double.tryParse(item['totalAmount']?.toString() ?? '0') ?? 0;
                          final dateStr = (item['billedAt'] ?? item['createdAt'] ?? 'Recent')
                              .toString()
                              .split('T')
                              .first;

                          final rawItems = item['items'];
                          final itemsList = rawItems is List
                              ? rawItems.map((e) => Map<String, dynamic>.from(e as Map)).toList()
                              : <Map<String, dynamic>>[];

                          return Container(
                            margin: const EdgeInsets.only(bottom: 12),
                            padding: const EdgeInsets.all(14),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: isBilled ? const Color(0xFFA7F3D0) : const Color(0xFFFDE68A),
                                width: 1.2,
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(alpha: 0.03),
                                  blurRadius: 8,
                                  offset: const Offset(0, 3),
                                ),
                              ],
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          isBilled ? 'Bill #$billNo' : 'Order #$orderNo',
                                          style: const TextStyle(
                                            fontSize: 13,
                                            fontWeight: FontWeight.w900,
                                            color: Color(0xFF1E293B),
                                            fontFamily: 'monospace',
                                          ),
                                        ),
                                        Text(
                                          dateStr,
                                          style: TextStyle(fontSize: 11, color: Colors.grey.shade500),
                                        ),
                                      ],
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                      decoration: BoxDecoration(
                                        color: isBilled ? const Color(0xFFECFDF5) : const Color(0xFFFFFBEB),
                                        borderRadius: BorderRadius.circular(6),
                                        border: Border.all(
                                          color: isBilled ? const Color(0xFFA7F3D0) : const Color(0xFFFDE68A),
                                        ),
                                      ),
                                      child: Text(
                                        isBilled ? '✅ BILLED' : '⏳ PENDING',
                                        style: TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w900,
                                          color: isBilled ? const Color(0xFF065F46) : const Color(0xFF92400E),
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                const Divider(height: 1),
                                const SizedBox(height: 8),

                                // Items summary
                                Text(
                                  'Items (${itemsList.length}):',
                                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF64748B)),
                                ),
                                const SizedBox(height: 4),
                                ...itemsList.take(3).map((it) {
                                  final name = (it['name'] ?? 'Item').toString();
                                  final qty = it['quantity'] ?? it['qty'] ?? 1;
                                  final price = (it['price'] is num) ? (it['price'] as num).toDouble() : 0.0;

                                  return Padding(
                                    padding: const EdgeInsets.symmetric(vertical: 2),
                                    child: Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Expanded(
                                          child: Text(
                                            '• ${qty}x $name',
                                            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Color(0xFF334155)),
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                        Text(
                                          '₹${(price * (qty is num ? qty : 1)).toStringAsFixed(0)}',
                                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFF1E293B)),
                                        ),
                                      ],
                                    ),
                                  );
                                }),
                                if (itemsList.length > 3)
                                  Text(
                                    '+ ${itemsList.length - 3} more items',
                                    style: TextStyle(fontSize: 11, color: Colors.grey.shade500, fontStyle: FontStyle.italic),
                                  ),

                                const SizedBox(height: 10),
                                const Divider(height: 1),
                                const SizedBox(height: 10),

                                // Footer with Total & View Bill button
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        const Text('Total Amount', style: TextStyle(fontSize: 10, color: Color(0xFF64748B))),
                                        Text(
                                          '₹${total.toStringAsFixed(0)}',
                                          style: const TextStyle(
                                            fontSize: 15,
                                            fontWeight: FontWeight.w900,
                                            color: Color(0xFF0F766E),
                                          ),
                                        ),
                                      ],
                                    ),
                                    Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        OutlinedButton.icon(
                                          onPressed: () {
                                            KiranaBillReceiptSheet.download(context, order: item);
                                          },
                                          icon: const Icon(Icons.download_rounded, size: 14),
                                          label: const Text('Download', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 11)),
                                          style: OutlinedButton.styleFrom(
                                            foregroundColor: const Color(0xFF0F766E),
                                            side: const BorderSide(color: Color(0xFF0F766E)),
                                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                                            visualDensity: VisualDensity.compact,
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        ElevatedButton.icon(
                                          onPressed: () {
                                            KiranaBillReceiptSheet.show(context, order: item);
                                          },
                                          icon: const Icon(Icons.receipt, size: 14),
                                          label: const Text('View Bill', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
                                          style: ElevatedButton.styleFrom(
                                            backgroundColor: const Color(0xFF0F766E),
                                            foregroundColor: Colors.white,
                                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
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
                        },
                      ),
          ),
        ],
      ),
    );
  }
}
