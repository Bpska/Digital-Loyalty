import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/kirana/domain/kirana_models.dart';
import 'package:scanloyal_customer/features/kirana/presentation/kirana_order_tracker_sheet.dart';
import 'package:scanloyal_customer/features/kirana/presentation/kirana_store_history_sheet.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/features/superapp/superapp_theme.dart';

final class KiranaStoreDetailsScreen extends ConsumerStatefulWidget {
  final KiranaStoreModel store;

  const KiranaStoreDetailsScreen({super.key, required this.store});

  @override
  ConsumerState<KiranaStoreDetailsScreen> createState() => _KiranaStoreDetailsScreenState();
}

final class _KiranaStoreDetailsScreenState extends ConsumerState<KiranaStoreDetailsScreen> {
  List<KiranaProductModel> _products = [];
  bool _isLoading = true;
  String _search = '';
  final Map<String, int> _cart = {};

  Future<(String, String)> _resolveCustomerDetails() async {
    String name = '';
    String phone = '';

    // 1. Check session controller
    try {
      final sessionUser = ref.read(sessionControllerProvider).value?.user;
      if (sessionUser != null) {
        if (sessionUser.name.isNotEmpty) name = sessionUser.name;
        if (sessionUser.phone != null && sessionUser.phone!.isNotEmpty) {
          phone = sessionUser.phone!;
        }
      }
    } catch (_) {}

    // 2. Check profile controller
    if (name.isEmpty || phone.isEmpty) {
      try {
        final profile = ref.read(profileControllerProvider).value;
        if (profile != null) {
          if (name.isEmpty && profile.name.isNotEmpty) name = profile.name;
          if (phone.isEmpty && profile.phone.isNotEmpty) phone = profile.phone;
        }
      } catch (_) {}
    }

    // 3. Check secure storage
    if (name.isEmpty || phone.isEmpty) {
      try {
        const storage = FlutterSecureStorage();
        if (name.isEmpty) {
          final storedName = await storage.read(key: 'user_name');
          if (storedName != null && storedName.isNotEmpty) name = storedName;
        }
        if (phone.isEmpty) {
          final storedPhone = await storage.read(key: 'user_phone');
          if (storedPhone != null && storedPhone.isNotEmpty) phone = storedPhone;
        }
      } catch (_) {}
    }

    // 4. Authenticated profile lookup if token exists
    if (name.isEmpty || phone.isEmpty) {
      final candidateUrls = [
        'http://127.0.0.1:4000/api/v1',
        'http://192.168.29.13:4000/api/v1',
        'http://10.0.2.2:4000/api/v1',
        AppEnvironment.defaultDevBaseUrl,
      ];
      try {
        final token = await const FlutterSecureStorage().read(key: 'refresh_token');
        if (token != null && token.isNotEmpty) {
          for (final base in candidateUrls) {
            try {
              final dio = Dio(BaseOptions(
                baseUrl: base,
                connectTimeout: const Duration(seconds: 2),
                receiveTimeout: const Duration(seconds: 2),
              ));
              final refreshRes = await dio.post('/auth/refresh', data: {'refreshToken': token});
              final access = refreshRes.data?['accessToken']?.toString();
              if (access != null && access.isNotEmpty) {
                final profRes = await dio.get(
                  '/customer/profile',
                  options: Options(headers: {'Authorization': 'Bearer $access'}),
                );
                if (profRes.statusCode == 200 && profRes.data is Map) {
                  final data = profRes.data as Map;
                  if (name.isEmpty && data['name'] != null) name = data['name'].toString();
                  if (phone.isEmpty && data['phone'] != null) phone = data['phone'].toString();
                  break;
                }
              }
            } catch (_) {}
          }
        }
      } catch (_) {}
    }

    return (name, phone);
  }

  @override
  void initState() {
    super.initState();
    _fetchProducts();
  }

  Future<void> _fetchProducts() async {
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
        final response = await dio.get(
          '/customer/kirana/products',
          queryParameters: {'businessId': widget.store.id},
        );
        if (response.statusCode == 200 && response.data is List) {
          final list = (response.data as List).map((raw) {
            final m = raw as Map<String, dynamic>;
            return KiranaProductModel(
              id: m['id']?.toString() ?? '',
              businessId: m['businessId']?.toString() ?? widget.store.id,
              name: m['name']?.toString() ?? 'Product',
              brand: m['brand']?.toString() ?? '',
              mrp: double.tryParse(m['mrp']?.toString() ?? '0') ?? 0,
              sellingPrice: double.tryParse(m['sellingPrice']?.toString() ?? '0') ?? 0,
              unit: m['unit']?.toString() ?? 'PCS',
              inStock: m['inStock'] == true,
            );
          }).where((p) => p.id.isNotEmpty).toList();

          if (mounted) {
            setState(() {
              _products = list;
              _isLoading = false;
            });
          }
          return;
        }
      } catch (_) {}
    }

    if (mounted) {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _products.where((p) {
      if (_search.isEmpty) return true;
      return p.name.toLowerCase().contains(_search.toLowerCase()) ||
          p.brand.toLowerCase().contains(_search.toLowerCase());
    }).toList();

    final totalCartCount = _cart.values.fold(0, (sum, count) => sum + count);
    final totalCartAmount = _cart.entries.fold(0.0, (sum, entry) {
      final product = _products.firstWhere(
        (p) => p.id == entry.key,
        orElse: () => KiranaProductModel(
          id: '',
          businessId: '',
          name: '',
          brand: '',
          mrp: 0,
          sellingPrice: 0,
          unit: '',
          inStock: false,
        ),
      );
      return sum + (product.sellingPrice * entry.value);
    });

    return AppScaffold(
      backgroundColor: const Color(0xFFF7F9FA),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded, color: Colors.black87),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(
          widget.store.name,
          style: const TextStyle(
            color: Colors.black87,
            fontSize: 18,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      body: Stack(
        children: [
          CustomScrollView(
            slivers: [
              // Store Header Card
              SliverToBoxAdapter(
                child: Container(
                  margin: const EdgeInsets.all(16),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: Colors.teal.shade100),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.04),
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
                          Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: Colors.teal.shade50,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: Colors.teal.shade200),
                            ),
                            child: const Text('🛒', style: TextStyle(fontSize: 28)),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  widget.store.name,
                                  style: SuperAppTheme.titleLarge.copyWith(fontSize: 18),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  widget.store.tagline,
                                  style: SuperAppTheme.bodySmall.copyWith(color: SuperAppTheme.textMuted),
                                ),
                              ],
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.amber.shade50,
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(color: Colors.amber.shade300),
                            ),
                            child: Row(
                              children: [
                                const Icon(Icons.star_rounded, size: 16, color: Colors.amber),
                                const SizedBox(width: 3),
                                Text(
                                  widget.store.rating.toStringAsFixed(1),
                                  style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      const Divider(height: 1),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          const Icon(Icons.location_on_outlined, size: 16, color: SuperAppTheme.textMuted),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              widget.store.address,
                              style: SuperAppTheme.bodySmall.copyWith(color: SuperAppTheme.textDark),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          const Icon(Icons.phone_outlined, size: 16, color: SuperAppTheme.textMuted),
                          const SizedBox(width: 6),
                          Text(
                            widget.store.phone,
                            style: SuperAppTheme.bodySmall.copyWith(
                              color: SuperAppTheme.primaryEmerald,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const Spacer(),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: Colors.teal.shade50,
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(color: Colors.teal.shade200),
                            ),
                            child: Text(
                              widget.store.openTiming,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: Colors.teal.shade800,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Container(
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF0FDF4),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: const Color(0xFFBBF7D0)),
                        ),
                        child: Row(
                          children: [
                            const Text('🪙', style: TextStyle(fontSize: 16)),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                widget.store.loyaltyPerk,
                                style: const TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: Color(0xFF166534),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 10),
                      InkWell(
                        onTap: () async {
                          final (_, phone) = await _resolveCustomerDetails();
                          if (context.mounted) {
                            KiranaStoreHistorySheet.show(
                              context,
                              storeId: widget.store.id,
                              storeName: widget.store.name,
                              customerPhone: phone,
                            );
                          }
                        },
                        borderRadius: BorderRadius.circular(12),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                          decoration: BoxDecoration(
                            color: const Color(0xFF0F766E).withValues(alpha: 0.08),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: const Color(0xFF0F766E).withValues(alpha: 0.25)),
                          ),
                          child: const Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Row(
                                children: [
                                  Icon(Icons.history_rounded, size: 18, color: Color(0xFF0F766E)),
                                  SizedBox(width: 8),
                                  Text(
                                    'View History & Store Bills',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                      color: Color(0xFF0F766E),
                                    ),
                                  ),
                                ],
                              ),
                              Row(
                                children: [
                                  Text(
                                    'All Purchases',
                                    style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFF0F766E)),
                                  ),
                                  Icon(Icons.chevron_right, size: 16, color: Color(0xFF0F766E)),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),

              // Search Box
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                  child: TextField(
                    onChanged: (val) => setState(() => _search = val),
                    decoration: InputDecoration(
                      hintText: 'Search products in ${widget.store.name}...',
                      prefixIcon: const Icon(Icons.search_rounded, color: Colors.teal),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      filled: true,
                      fillColor: Colors.white,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                        borderSide: BorderSide(color: Colors.teal.shade200),
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(16),
                        borderSide: BorderSide(color: Colors.teal.shade100),
                      ),
                    ),
                  ),
                ),
              ),

              // Section Header
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Available Products in Database',
                        style: SuperAppTheme.titleMedium.copyWith(fontSize: 16),
                      ),
                      Text(
                        '${filtered.length} items',
                        style: SuperAppTheme.bodySmall.copyWith(
                          color: Colors.teal.shade700,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              ),

              // Products List or Loading
              if (_isLoading)
                const SliverToBoxAdapter(
                  child: Padding(
                    padding: EdgeInsets.all(40),
                    child: Center(
                      child: CircularProgressIndicator(color: Colors.teal),
                    ),
                  ),
                )
              else if (filtered.isEmpty)
                SliverToBoxAdapter(
                  child: Container(
                    margin: const EdgeInsets.all(24),
                    padding: const EdgeInsets.all(32),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Column(
                      children: [
                        const Text('📦', style: TextStyle(fontSize: 42)),
                        const SizedBox(height: 12),
                        const Text(
                          'No products matching query',
                          style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Products registered by the owner in the inventory panel will appear here.',
                          textAlign: TextAlign.center,
                          style: SuperAppTheme.bodySmall.copyWith(color: SuperAppTheme.textMuted),
                        ),
                      ],
                    ),
                  ),
                )
              else
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 100),
                  sliver: SliverList(
                    delegate: SliverChildBuilderDelegate(
                      (context, index) {
                        final product = filtered[index];
                        final inCartQty = _cart[product.id] ?? 0;

                        return Container(
                          margin: const EdgeInsets.only(bottom: 12),
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: inCartQty > 0 ? Colors.teal.shade300 : const Color(0xFFF1F5F9),
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.03),
                                blurRadius: 6,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: Row(
                            children: [
                              Container(
                                width: 50,
                                height: 50,
                                decoration: BoxDecoration(
                                  color: Colors.teal.shade50,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(color: Colors.teal.shade100),
                                ),
                                child: const Center(
                                  child: Text('🌾', style: TextStyle(fontSize: 22)),
                                ),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    if (product.brand.isNotEmpty)
                                      Text(
                                        product.brand.toUpperCase(),
                                        style: TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w800,
                                          color: Colors.teal.shade700,
                                          letterSpacing: 0.5,
                                        ),
                                      ),
                                    Text(
                                      product.name,
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w800,
                                        fontSize: 14,
                                        color: Color(0xFF1E293B),
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Row(
                                      children: [
                                        Text(
                                          '₹${product.sellingPrice.toStringAsFixed(0)}',
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w900,
                                            fontSize: 15,
                                            color: Color(0xFF0F766E),
                                          ),
                                        ),
                                        if (product.mrp > product.sellingPrice) ...[
                                          const SizedBox(width: 6),
                                          Text(
                                            '₹${product.mrp.toStringAsFixed(0)}',
                                            style: const TextStyle(
                                              decoration: TextDecoration.lineThrough,
                                              color: Colors.grey,
                                              fontSize: 12,
                                            ),
                                          ),
                                        ],
                                        const SizedBox(width: 8),
                                        Text(
                                          'per ${product.unit}',
                                          style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                              // Counter or Add button
                              if (inCartQty == 0)
                                ElevatedButton(
                                  onPressed: () {
                                    setState(() {
                                      _cart[product.id] = 1;
                                    });
                                  },
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: Colors.teal.shade700,
                                    foregroundColor: Colors.white,
                                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                    elevation: 0,
                                  ),
                                  child: const Text('ADD', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
                                )
                              else
                                Container(
                                  decoration: BoxDecoration(
                                    color: Colors.teal.shade50,
                                    borderRadius: BorderRadius.circular(10),
                                    border: Border.all(color: Colors.teal.shade400),
                                  ),
                                  child: Row(
                                    children: [
                                      IconButton(
                                        icon: const Icon(Icons.remove, size: 16, color: Color(0xFF0F766E)),
                                        padding: const EdgeInsets.all(4),
                                        constraints: const BoxConstraints(),
                                        onPressed: () {
                                          setState(() {
                                            if (inCartQty <= 1) {
                                              _cart.remove(product.id);
                                            } else {
                                              _cart[product.id] = inCartQty - 1;
                                            }
                                          });
                                        },
                                      ),
                                      Padding(
                                        padding: const EdgeInsets.symmetric(horizontal: 8),
                                        child: Text(
                                          '$inCartQty',
                                          style: const TextStyle(
                                            fontWeight: FontWeight.w900,
                                            fontSize: 13,
                                            color: Color(0xFF0F766E),
                                          ),
                                        ),
                                      ),
                                      IconButton(
                                        icon: const Icon(Icons.add, size: 16, color: Color(0xFF0F766E)),
                                        padding: const EdgeInsets.all(4),
                                        constraints: const BoxConstraints(),
                                        onPressed: () {
                                          setState(() {
                                            _cart[product.id] = inCartQty + 1;
                                          });
                                        },
                                      ),
                                    ],
                                  ),
                                ),
                            ],
                          ),
                        );
                      },
                      childCount: filtered.length,
                    ),
                  ),
                ),
            ],
          ),

          // Floating Cart Bottom Strip
          if (totalCartCount > 0)
            Positioned(
              left: 16,
              right: 16,
              bottom: 20,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 14),
                decoration: BoxDecoration(
                  color: const Color(0xFF0F766E),
                  borderRadius: BorderRadius.circular(20),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF0F766E).withValues(alpha: 0.35),
                      blurRadius: 14,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.2),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Text('🛒', style: TextStyle(fontSize: 16)),
                    ),
                    const SizedBox(width: 12),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          '$totalCartCount ${totalCartCount == 1 ? 'item' : 'items'} selected',
                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 13),
                        ),
                        Text(
                          'Total: ₹${totalCartAmount.toStringAsFixed(0)}',
                          style: const TextStyle(color: Color(0xFF99F6E4), fontWeight: FontWeight.w900, fontSize: 15),
                        ),
                      ],
                    ),
                    const Spacer(),
                    ElevatedButton(
                      onPressed: () => _openCheckoutSheet(context),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.white,
                        foregroundColor: const Color(0xFF0F766E),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                      ),
                      child: const Text('Place Order', style: TextStyle(fontWeight: FontWeight.w900)),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  Future<void> _openCheckoutSheet(BuildContext context) async {
    final selectedItems = <Map<String, dynamic>>[];
    for (final entry in _cart.entries) {
      if (entry.value <= 0) continue;
      final product = _products.firstWhere(
        (p) => p.id == entry.key,
        orElse: () => KiranaProductModel(
          id: entry.key,
          businessId: widget.store.id,
          name: 'Item',
          brand: '',
          mrp: 0,
          sellingPrice: 0,
          unit: 'PCS',
          inStock: true,
        ),
      );
      selectedItems.add({
        'id': product.id,
        'productId': product.id,
        'name': product.name,
        'price': product.sellingPrice,
        'mrp': product.mrp,
        'quantity': entry.value,
        'unit': product.unit,
        'brand': product.brand,
        'lineTotal': product.sellingPrice * entry.value,
      });
    }

    if (selectedItems.isEmpty) return;

    // Dynamically load the logged-in customer's actual profile details
    final (resolvedName, resolvedPhone) = await _resolveCustomerDetails();

    final nameController = TextEditingController(text: resolvedName);
    final phoneController = TextEditingController(text: resolvedPhone);
    final notesController = TextEditingController();
    bool isSubmitting = false;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (bottomSheetContext) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            final sheetTotal = selectedItems.fold<double>(
              0.0,
              (sum, item) => sum + (((item['price'] is num) ? (item['price'] as num).toDouble() : 0.0) * ((item['quantity'] is int) ? (item['quantity'] as int) : 1)),
            );

            return Container(
              padding: EdgeInsets.only(
                bottom: MediaQuery.of(ctx).viewInsets.bottom,
              ),
              constraints: BoxConstraints(
                maxHeight: MediaQuery.of(ctx).size.height * 0.88,
              ),
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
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
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Confirm Order with Store',
                              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFF1E293B)),
                            ),
                            Text(
                              widget.store.name,
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF0F766E)),
                            ),
                          ],
                        ),
                        IconButton(
                          onPressed: () => Navigator.pop(bottomSheetContext),
                          icon: const Icon(Icons.close, color: Colors.grey),
                        ),
                      ],
                    ),
                  ),
                  const Divider(height: 1),
                  Expanded(
                    child: ListView(
                      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                      children: [
                        const Text(
                          'YOUR DETAILS',
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF64748B), letterSpacing: 0.5),
                        ),
                        const SizedBox(height: 8),
                        Row(
                          children: [
                            Expanded(
                              child: TextField(
                                controller: nameController,
                                decoration: InputDecoration(
                                  labelText: 'Customer Name',
                                  labelStyle: const TextStyle(fontSize: 12),
                                  prefixIcon: const Icon(Icons.person, size: 18),
                                  isDense: true,
                                  filled: true,
                                  fillColor: const Color(0xFFF8FAFC),
                                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.grey.shade300)),
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: TextField(
                                controller: phoneController,
                                keyboardType: TextInputType.phone,
                                decoration: InputDecoration(
                                  labelText: 'Phone Number',
                                  labelStyle: const TextStyle(fontSize: 12),
                                  prefixIcon: const Icon(Icons.phone, size: 18),
                                  isDense: true,
                                  filled: true,
                                  fillColor: const Color(0xFFF8FAFC),
                                  border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.grey.shade300)),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 14),

                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'ORDER ITEMS (${selectedItems.length})',
                              style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w900, color: Color(0xFF64748B), letterSpacing: 0.5),
                            ),
                            Text(
                              'Total: ₹${sheetTotal.toStringAsFixed(0)}',
                              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFF0F766E)),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),

                        ...selectedItems.map((item) {
                          final pName = (item['name'] ?? 'Item').toString();
                          final pPrice = (item['price'] is num) ? (item['price'] as num).toDouble() : 0.0;
                          final pQty = (item['quantity'] is int) ? (item['quantity'] as int) : 1;
                          final pUnit = (item['unit'] ?? 'PCS').toString();

                          return Container(
                            margin: const EdgeInsets.only(bottom: 8),
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                            decoration: BoxDecoration(
                              color: const Color(0xFFF8FAFC),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: Colors.grey.shade200),
                            ),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        pName,
                                        style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13, color: Color(0xFF1E293B)),
                                      ),
                                      Text(
                                        '₹${pPrice.toStringAsFixed(0)} / $pUnit',
                                        style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                                      ),
                                    ],
                                  ),
                                ),
                                Row(
                                  children: [
                                    InkWell(
                                      onTap: () {
                                        setSheetState(() {
                                          if (pQty > 1) {
                                            item['quantity'] = pQty - 1;
                                            _cart[item['id']?.toString() ?? ''] = pQty - 1;
                                          } else {
                                            selectedItems.remove(item);
                                            _cart.remove(item['id']?.toString() ?? '');
                                          }
                                        });
                                        setState(() {});
                                      },
                                      child: Container(
                                        padding: const EdgeInsets.all(4),
                                        decoration: BoxDecoration(
                                          color: Colors.grey.shade200,
                                          borderRadius: BorderRadius.circular(6),
                                        ),
                                        child: const Icon(Icons.remove, size: 14),
                                      ),
                                    ),
                                    Padding(
                                      padding: const EdgeInsets.symmetric(horizontal: 10),
                                      child: Text(
                                        '$pQty',
                                        style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13),
                                      ),
                                    ),
                                    InkWell(
                                      onTap: () {
                                        setSheetState(() {
                                          item['quantity'] = pQty + 1;
                                          _cart[item['id']?.toString() ?? ''] = pQty + 1;
                                        });
                                        setState(() {});
                                      },
                                      child: Container(
                                        padding: const EdgeInsets.all(4),
                                        decoration: BoxDecoration(
                                          color: const Color(0xFF0F766E),
                                          borderRadius: BorderRadius.circular(6),
                                        ),
                                        child: const Icon(Icons.add, size: 14, color: Colors.white),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(width: 14),
                                Text(
                                  '₹${(pPrice * pQty).toStringAsFixed(0)}',
                                  style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13, color: Color(0xFF1E293B)),
                                ),
                              ],
                            ),
                          );
                        }),

                        const SizedBox(height: 12),
                        TextField(
                          controller: notesController,
                          decoration: InputDecoration(
                            labelText: 'Special instructions / pickup note (optional)',
                            labelStyle: const TextStyle(fontSize: 12),
                            isDense: true,
                            filled: true,
                            fillColor: const Color(0xFFF8FAFC),
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: Colors.grey.shade300)),
                          ),
                        ),
                        const SizedBox(height: 14),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: const Color(0xFFF0FDF4),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(color: const Color(0xFFBBF7D0)),
                          ),
                          child: const Row(
                            children: [
                              Icon(Icons.info_outline, size: 18, color: Color(0xFF16A34A)),
                              SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  'Once you place the order, this list is instantly sent to the shop owner\'s Billing Section to prepare your bill.',
                                  style: TextStyle(fontSize: 11, color: Color(0xFF15803D), fontWeight: FontWeight.w600),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Divider(height: 1),
                  Padding(
                    padding: EdgeInsets.fromLTRB(20, 12, 20, MediaQuery.of(ctx).padding.bottom + 12),
                    child: SizedBox(
                      width: double.infinity,
                      height: 52,
                      child: ElevatedButton(
                        onPressed: isSubmitting || selectedItems.isEmpty
                            ? null
                            : () async {
                                setSheetState(() => isSubmitting = true);
                                await _submitOrder(
                                  bottomSheetContext: bottomSheetContext,
                                  name: nameController.text.trim(),
                                  phone: phoneController.text.trim(),
                                  notes: notesController.text.trim(),
                                  items: selectedItems,
                                  totalAmount: sheetTotal,
                                );
                              },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF0F766E),
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                          elevation: 0,
                        ),
                        child: isSubmitting
                            ? const SizedBox(
                                width: 22,
                                height: 22,
                                child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white),
                              )
                            : Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  const Icon(Icons.check_circle_outline, size: 20),
                                  const SizedBox(width: 8),
                                  Text(
                                    'Place Order with Store • ₹${sheetTotal.toStringAsFixed(0)}',
                                    style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14),
                                  ),
                                ],
                              ),
                      ),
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

  Future<void> _submitOrder({
    required BuildContext bottomSheetContext,
    required String name,
    required String phone,
    required String notes,
    required List<Map<String, dynamic>> items,
    required double totalAmount,
  }) async {
    final customerCleanPhone = phone.trim();
    final customerCleanName = name.trim();

    if (customerCleanPhone.isEmpty) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Please enter your mobile number so your bill can be delivered to your account.'),
            backgroundColor: Colors.amber,
          ),
        );
      }
      return;
    }

    // Persist this active customer info for subsequent orders
    try {
      const storage = FlutterSecureStorage();
      if (customerCleanName.isNotEmpty) {
        await storage.write(key: 'user_name', value: customerCleanName);
      }
      await storage.write(key: 'user_phone', value: customerCleanPhone);
    } catch (_) {}

    final candidateBaseUrls = [
      'http://127.0.0.1:4000/api/v1',
      'http://192.168.29.13:4000/api/v1',
      'http://10.0.2.2:4000/api/v1',
      AppEnvironment.defaultDevBaseUrl,
    ];

    final payload = {
      'businessId': widget.store.id,
      'customerName': customerCleanName.isNotEmpty ? customerCleanName : 'Mobile Customer',
      'customerPhone': customerCleanPhone,
      'customerAddress': widget.store.address,
      'items': items,
      'notes': notes,
    };

    Map<String, dynamic>? createdOrder;

    for (final base in candidateBaseUrls) {
      try {
        final dio = Dio(BaseOptions(
          baseUrl: base,
          connectTimeout: const Duration(seconds: 4),
          receiveTimeout: const Duration(seconds: 4),
        ));
        final res = await dio.post('/customer/kirana/orders', data: payload);
        if ((res.statusCode == 200 || res.statusCode == 201) && res.data != null) {
          final data = res.data is Map ? res.data : null;
          createdOrder = (data?['order'] ?? data) as Map<String, dynamic>?;
          break;
        }
      } catch (err) {
        // try next candidate url
      }
    }

    if (!mounted) return;

    if (createdOrder != null) {
      final orderId = createdOrder['id']?.toString() ?? '';
      final orderNumber = createdOrder['orderNumber']?.toString() ?? 'KRN-ORD-XXXX';

      setState(() {
        _cart.clear();
      });

      if (bottomSheetContext.mounted) {
        Navigator.pop(bottomSheetContext);
      }

      if (mounted) {
        KiranaOrderTrackerSheet.show(
          context,
          orderId: orderId,
          orderNumber: orderNumber,
          storeName: widget.store.name,
          totalAmount: totalAmount,
          items: items,
          customerPhone: payload['customerPhone'].toString(),
          initialStatus: 'PENDING',
        );
      }
    } else {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Failed to place order. Please check your connection and try again.'),
            backgroundColor: Colors.redAccent,
          ),
        );
      }
    }
  }
}
