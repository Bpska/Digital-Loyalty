import 'package:scanloyal_customer/features/bookings/bookings_providers.dart' as home_activity;
import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/coupon_code_field.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/coupons/presentation/coupons_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_qr_scanner_dialog.dart';
import 'package:scanloyal_customer/features/switch_compare/domain/switch_models.dart';
import 'package:scanloyal_customer/features/switch_compare/presentation/product_switch_widgets.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

/// Full-screen category-wise Café Menu & Table Ordering screen opened after scanning a Table QR.
class TableMenuOrderingScreen extends ConsumerStatefulWidget {
  final String businessId;
  final String? branchId;
  final String businessName;
  final String tableCode;
  final String? tableId;

  const TableMenuOrderingScreen({
    super.key,
    required this.businessId,
    this.branchId,
    required this.businessName,
    required this.tableCode,
    this.tableId,
  });

  @override
  ConsumerState<TableMenuOrderingScreen> createState() =>
      _TableMenuOrderingScreenState();
}

class _TableMenuOrderingScreenState
    extends ConsumerState<TableMenuOrderingScreen> {
  final TextEditingController _searchController = TextEditingController();
  CancelToken? _cancelToken;

  bool _loading = true;
  String? _error;
  Map<String, dynamic> _menuData = {};
  List<Map<String, dynamic>> _items = [];

  late String _activeBusinessId;
  String? _activeBranchId;
  late String _activeTableCode;
  String? _activeTableId;

  String _selectedCategory = 'All';
  String _searchQuery = '';
  bool _vegOnly = false;

  // variantId / item id -> qty
  final Map<String, int> _cart = {};
  Map<String, dynamic>? _lastPlacedOrder;

  @override
  void initState() {
    super.initState();
    _activeBusinessId = widget.businessId;
    _activeBranchId = widget.branchId;
    _activeTableCode = widget.tableCode;
    _activeTableId = widget.tableId;
    _loadMenu();
  }

  @override
  void dispose() {
    _cancelToken?.cancel();
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadMenu() async {
    _cancelToken?.cancel();
    _cancelToken = CancelToken();
    setState(() {
      _loading = true;
      _error = null;
    });

    final api = ref.read(diningApiProvider);
    try {
      Response<Map<String, dynamic>> res;
      if ((_activeTableId != null && _activeTableId!.isNotEmpty) ||
          _activeTableCode.isNotEmpty) {
        try {
          res = await api.dio.get<Map<String, dynamic>>(
            '/customer/dining/resolve',
            queryParameters: {
              'businessId': _activeBusinessId,
              if (_activeBranchId != null && _activeBranchId!.isNotEmpty)
                'branchId': _activeBranchId,
              if (_activeTableId != null && _activeTableId!.isNotEmpty)
                'tableId': _activeTableId,
              if (_activeTableId == null || _activeTableId!.isEmpty)
                'table': _activeTableCode,
            },
            cancelToken: _cancelToken,
          );
        } catch (_) {
          // Fallback to business menu if table code couldn't be resolved yet
          res = await api.dio.get<Map<String, dynamic>>(
            '/customer/dining/businesses/$_activeBusinessId/menu',
            queryParameters: {
              if (_activeBranchId != null && _activeBranchId!.isNotEmpty)
                'branchId': _activeBranchId,
            },
            cancelToken: _cancelToken,
          );
        }
      } else {
        res = await api.dio.get<Map<String, dynamic>>(
          '/customer/dining/businesses/$_activeBusinessId/menu',
          queryParameters: {
            if (_activeBranchId != null && _activeBranchId!.isNotEmpty)
              'branchId': _activeBranchId,
          },
          cancelToken: _cancelToken,
        );
      }

      final data = res.data ?? <String, dynamic>{};
      final rawItems =
          (data['items'] as List?)
              ?.whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList() ??
          [];

      if (!mounted) return;
      setState(() {
        _menuData = data;
        _items = rawItems;
        if (data['branchId'] is String &&
            (data['branchId'] as String).isNotEmpty) {
          _activeBranchId = data['branchId'] as String;
        }
        if (data['tableId'] is String &&
            (data['tableId'] as String).isNotEmpty) {
          _activeTableId = data['tableId'] as String;
        }
        if (data['tableNumber'] is String &&
            (data['tableNumber'] as String).isNotEmpty) {
          _activeTableCode = data['tableNumber'] as String;
        }
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error =
            'Could not load café menu. Please check your connection and try again.';
      });
    }
  }

  String get _displayBusinessName {
    final fromApi = _menuData['businessName']?.toString().trim() ?? '';
    return fromApi.isNotEmpty ? fromApi : widget.businessName;
  }

  String get _displayTable {
    final trimmed = _activeTableCode.trim();
    if (trimmed.isEmpty) return 'Dine-In Table';
    if (RegExp(r'^\d+$').hasMatch(trimmed)) return 'Table $trimmed';
    return trimmed;
  }

  List<String> get _categories {
    final set = <String>{};
    for (final item in _items) {
      final cat = (item['category']?.toString().trim() ?? '');
      set.add(cat.isNotEmpty ? cat : 'Menu');
    }
    return ['All', ...set];
  }

  List<Map<String, dynamic>> get _filteredItems {
    final q = _searchQuery.trim().toLowerCase();
    return _items.where((item) {
      final cat = (item['category']?.toString().trim() ?? '');
      final effectiveCat = cat.isNotEmpty ? cat : 'Menu';
      if (_selectedCategory != 'All' && effectiveCat != _selectedCategory)
        return false;
      if (_vegOnly && item['isVeg'] == false) return false;
      if (q.isNotEmpty) {
        final name = (item['name']?.toString() ?? '').toLowerCase();
        final desc = (item['description']?.toString() ?? '').toLowerCase();
        if (!name.contains(q) &&
            !desc.contains(q) &&
            !effectiveCat.toLowerCase().contains(q)) {
          return false;
        }
      }
      return true;
    }).toList();
  }

  Map<String, List<Map<String, dynamic>>> get _groupedByCategory {
    final grouped = <String, List<Map<String, dynamic>>>{};
    for (final item in _filteredItems) {
      final cat = (item['category']?.toString().trim() ?? '');
      final key = cat.isNotEmpty ? cat : 'Menu';
      grouped.putIfAbsent(key, () => []).add(item);
    }
    return grouped;
  }

  int get _totalCartCount => _cart.values.fold(0, (a, b) => a + b);

  double get _cartSubtotal {
    double sum = 0;
    for (final item in _items) {
      final id = item['id']?.toString() ?? '';
      final qty = _cart[id] ?? 0;
      if (qty > 0) {
        sum += ((item['price'] as num?)?.toDouble() ?? 0.0) * qty;
      }
    }
    return sum;
  }

  void _incrementItem(String id) {
    setState(() {
      _cart[id] = (_cart[id] ?? 0) + 1;
    });
  }

  void _decrementItem(String id) {
    setState(() {
      final cur = _cart[id] ?? 0;
      if (cur <= 1) {
        _cart.remove(id);
      } else {
        _cart[id] = cur - 1;
      }
    });
  }

  Future<void> _rescanTable() async {
    final result = await TableQrScannerDialog.show(
      context,
      initialTableCode: _activeTableCode,
      onTableSelected: (code, id) {},
    );
    if (result == null || !mounted) return;
    final newCode = result['tableCode']?.trim() ?? '';
    final newId = result['tableId']?.trim() ?? '';
    final newBiz = result['businessId']?.trim() ?? '';
    final newBranch = result['branchId']?.trim() ?? '';
    setState(() {
      if (newCode.isNotEmpty) _activeTableCode = newCode;
      _activeTableId = newId.isNotEmpty ? newId : null;
      if (newBiz.isNotEmpty && newBiz != _activeBusinessId) {
        _activeBusinessId = newBiz;
        _cart.clear();
      }
      if (newBranch.isNotEmpty) _activeBranchId = newBranch;
    });
    await _loadMenu();
  }

  void _openCartSheet() {
    final selectedItems = <Map<String, dynamic>>[];
    for (final item in _items) {
      final id = item['id']?.toString() ?? '';
      final qty = _cart[id] ?? 0;
      if (qty > 0) {
        final price = (item['price'] as num?)?.toDouble() ?? 0.0;
        selectedItems.add({
          'id': id,
          'variantId': item['variantId'] ?? id,
          'name': item['name'] ?? 'Item',
          'price': price,
          'quantity': qty,
          'isVeg': item['isVeg'],
        });
      }
    }
    if (selectedItems.isEmpty) return;

    final user = ref.read(sessionControllerProvider).asData?.value?.user;
    final nameController = TextEditingController(text: user?.name ?? '');
    final phoneController = TextEditingController(text: user?.phone ?? '');
    final noteController = TextEditingController();

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useRootNavigator: true,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) {
        bool isSubmitting = false;
        bool isValidatingCoupon = false;
        Map<String, dynamic>? appliedCoupon;
        String? submissionKey;
        String? submissionFingerprint;
        String? submitError;

        return StatefulBuilder(
          builder: (ctx, setModalState) {
            final currentItems = <Map<String, dynamic>>[];
            double subtotal = 0;
            for (final item in _items) {
              final id = item['id']?.toString() ?? '';
              final qty = _cart[id] ?? 0;
              if (qty > 0) {
                final price = (item['price'] as num?)?.toDouble() ?? 0.0;
                subtotal += price * qty;
                currentItems.add({
                  'id': id,
                  'variantId': item['variantId'] ?? id,
                  'name': item['name'] ?? 'Item',
                  'price': price,
                  'quantity': qty,
                  'lineTotal': price * qty,
                  'isVeg': item['isVeg'],
                });
              }
            }

            final validCoupon =
                appliedCoupon != null &&
                    double.tryParse(
                          appliedCoupon!['cartSubtotal'].toString(),
                        ) ==
                        double.parse(subtotal.toStringAsFixed(2))
                ? appliedCoupon
                : null;
            final couponDiscount =
                double.tryParse(
                  validCoupon?['discountAmount']?.toString() ?? '',
                ) ??
                0;
            final estimatedTotal =
                double.tryParse(
                  validCoupon?['totalAfterDiscount']?.toString() ?? '',
                ) ??
                subtotal;

            if (currentItems.isEmpty) {
              WidgetsBinding.instance.addPostFrameCallback((_) {
                if (Navigator.of(sheetCtx).canPop())
                  Navigator.of(sheetCtx).pop();
              });
            }

            final bottomInset = MediaQuery.of(ctx).viewInsets.bottom;

            return Padding(
              padding: EdgeInsets.only(bottom: bottomInset),
              child: Container(
                constraints: BoxConstraints(
                  maxHeight: MediaQuery.of(ctx).size.height * 0.86,
                ),
                decoration: const BoxDecoration(
                  color: HeyLaneColors.paper,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    // Drag handle
                    const SizedBox(height: 10),
                    Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: HeyLaneColors.hairline,
                        borderRadius: BorderRadius.circular(99),
                      ),
                    ),
                    // Sheet Header
                    Padding(
                      padding: const EdgeInsets.fromLTRB(20, 14, 16, 12),
                      child: Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              color: HeyLaneColors.emerald.withValues(
                                alpha: 0.12,
                              ),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: const Icon(
                              Icons.shopping_bag_rounded,
                              color: HeyLaneColors.emerald,
                              size: 22,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Your Table Cart',
                                  style: HeyLaneType.title3(
                                    color: HeyLaneColors.ink,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  '$_displayTable · $_displayBusinessName',
                                  style: HeyLaneType.caption(
                                    color: HeyLaneColors.ink3,
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                            ),
                          ),
                          IconButton(
                            onPressed: () => Navigator.of(sheetCtx).pop(),
                            icon: const Icon(
                              Icons.close_rounded,
                              color: HeyLaneColors.ink3,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Divider(height: 1, color: HeyLaneColors.hairline),

                    // Scrollable Cart Items + Customer Details + Notes
                    Flexible(
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.fromLTRB(20, 14, 20, 16),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Items list
                            ...currentItems.map((ci) {
                              final id = ci['id'] as String;
                              final qty = ci['quantity'] as int;
                              final isVeg = ci['isVeg'] != false;
                              return Container(
                                margin: const EdgeInsets.only(bottom: 10),
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: HeyLaneColors.hairline,
                                  ),
                                ),
                                child: Row(
                                  children: [
                                    _VegIndicator(isVeg: isVeg),
                                    const SizedBox(width: 10),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            ci['name'] as String,
                                            style:
                                                HeyLaneType.body(
                                                  color: HeyLaneColors.ink,
                                                ).copyWith(
                                                  fontWeight: FontWeight.w700,
                                                ),
                                          ),
                                          const SizedBox(height: 2),
                                          Text(
                                            '₹${(ci['price'] as double).toStringAsFixed(0)} each',
                                            style: HeyLaneType.caption(
                                              color: HeyLaneColors.ink3,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    _QuantityStepper(
                                      qty: qty,
                                      onAdd: () {
                                        _incrementItem(id);
                                        setModalState(() {});
                                      },
                                      onRemove: () {
                                        _decrementItem(id);
                                        setModalState(() {});
                                      },
                                    ),
                                    const SizedBox(width: 10),
                                    SizedBox(
                                      width: 58,
                                      child: Text(
                                        '₹${(ci['lineTotal'] as double).toStringAsFixed(0)}',
                                        textAlign: TextAlign.right,
                                        style: HeyLaneType.body(
                                          color: HeyLaneColors.ink,
                                        ).copyWith(fontWeight: FontWeight.w800),
                                      ),
                                    ),
                                  ],
                                ),
                              );
                            }),

                            const SizedBox(height: 10),
                            Text(
                              'Guest Details (shown to café staff)',
                              style: HeyLaneType.label(
                                color: HeyLaneColors.ink2,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Row(
                              children: [
                                Expanded(
                                  child: _CompactTextField(
                                    controller: nameController,
                                    hint: 'Your Name',
                                    icon: Icons.person_outline_rounded,
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: _CompactTextField(
                                    controller: phoneController,
                                    hint: 'Phone Number',
                                    icon: Icons.phone_outlined,
                                    keyboardType: TextInputType.phone,
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            _CompactTextField(
                              controller: noteController,
                              hint:
                                  'Cooking instructions (e.g. less sugar, extra hot)',
                              icon: Icons.edit_note_rounded,
                            ),
                            const SizedBox(height: 18),
                            CouponCodeField(
                              businessId: _activeBusinessId,
                              cartData: {
                                'businessId': _activeBusinessId,
                                'branchId':
                                    _activeBranchId ?? _menuData['branchId'],
                                'items': currentItems
                                    .map(
                                      (item) => {
                                        'variantId': item['variantId'],
                                        'quantity': item['quantity'],
                                      },
                                    )
                                    .toList(),
                              },
                              subtotal: subtotal,
                              enabled: !isSubmitting,
                              onApplied: (quote) {
                                if (sheetCtx.mounted)
                                  setModalState(() => appliedCoupon = quote);
                              },
                              onValidating: (value) {
                                if (sheetCtx.mounted)
                                  setModalState(
                                    () => isValidatingCoupon = value,
                                  );
                              },
                            ),
                          ],
                        ),
                      ),
                    ),

                    // Footer: Totals + Place Order button
                    Container(
                      padding: const EdgeInsets.fromLTRB(20, 14, 20, 22),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.06),
                            blurRadius: 12,
                            offset: const Offset(0, -4),
                          ),
                        ],
                      ),
                      child: SafeArea(
                        top: false,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(
                                  'Items Total',
                                  style: HeyLaneType.body(
                                    color: HeyLaneColors.ink3,
                                  ),
                                ),
                                Text(
                                  '₹${subtotal.toStringAsFixed(2)}',
                                  style: HeyLaneType.title3(
                                    color: HeyLaneColors.ink,
                                  ),
                                ),
                              ],
                            ),
                            if (validCoupon != null) ...[
                              const SizedBox(height: 6),
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  Text('Promo code ${validCoupon['code']}'),
                                  Text(
                                    '- Rs. ${couponDiscount.toStringAsFixed(2)}',
                                  ),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Row(
                                mainAxisAlignment:
                                    MainAxisAlignment.spaceBetween,
                                children: [
                                  const Text('Estimated total'),
                                  Text(
                                    'Rs. ${estimatedTotal.toStringAsFixed(2)}',
                                  ),
                                ],
                              ),
                            ],
                            const SizedBox(height: 4),
                            Text(
                              'Order will be sent directly to the kitchen for $_displayTable.',
                              style: HeyLaneType.caption(
                                color: HeyLaneColors.ink3,
                              ),
                            ),
                            if (submitError != null) ...[
                              const SizedBox(height: 8),
                              Text(
                                submitError!,
                                style: HeyLaneType.caption(
                                  color: Colors.red.shade700,
                                ).copyWith(fontWeight: FontWeight.w600),
                              ),
                            ],
                            const SizedBox(height: 12),
                            SizedBox(
                              height: 52,
                              child: ElevatedButton(
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: HeyLaneColors.emerald,
                                  foregroundColor: Colors.white,
                                  disabledBackgroundColor: HeyLaneColors.ink4,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  elevation: 0,
                                ),
                                onPressed: isSubmitting || isValidatingCoupon
                                    ? null
                                    : () async {
                                        final branchId =
                                            _activeBranchId ??
                                            _menuData['branchId']?.toString();
                                        if (branchId == null ||
                                            branchId.isEmpty) {
                                          setModalState(
                                            () => submitError =
                                                'Branch information is missing. Please reload the menu.',
                                          );
                                          return;
                                        }
                                        setModalState(() {
                                          isSubmitting = true;
                                          submitError = null;
                                        });
                                        try {
                                          final api = ref.read(
                                            diningApiProvider,
                                          );
                                          final payload = <String, dynamic>{
                                            'businessId': _activeBusinessId,
                                            if (validCoupon != null)
                                              'couponCode': validCoupon['code'],
                                            'branchId': branchId,
                                            if (_activeTableId != null &&
                                                _activeTableId!.isNotEmpty)
                                              'tableId': _activeTableId,
                                            'table': _activeTableCode,
                                            if (nameController.text
                                                .trim()
                                                .isNotEmpty)
                                              'customerName': nameController
                                                  .text
                                                  .trim(),
                                            if (phoneController.text
                                                .trim()
                                                .isNotEmpty)
                                              'customerPhone': phoneController
                                                  .text
                                                  .trim(),
                                            if (noteController.text
                                                .trim()
                                                .isNotEmpty)
                                              'notes': noteController.text
                                                  .trim(),
                                            'items': currentItems
                                                .map(
                                                  (i) => {
                                                    'variantId': i['variantId'],
                                                    'quantity': i['quantity'],
                                                    if (noteController.text
                                                        .trim()
                                                        .isNotEmpty)
                                                      'note': noteController
                                                          .text
                                                          .trim(),
                                                  },
                                                )
                                                .toList(),
                                          };

                                          final fingerprint = jsonEncode(
                                            payload,
                                          );
                                          if (submissionKey == null ||
                                              submissionFingerprint !=
                                                  fingerprint) {
                                            submissionKey = const Uuid().v4();
                                            submissionFingerprint = fingerprint;
                                          }
                                          final res = await api.dio
                                              .post<Map<String, dynamic>>(
                                                '/customer/dining/orders',
                                                data: payload,
                                                options: Options(
                                                  headers: {
                                                    'idempotency-key':
                                                        submissionKey,
                                                  },
                                                ),
                                              );
                                          if (mounted) {
                                            ref.invalidate(home_activity.customerBookingsProvider);
                                            ref.invalidate(home_activity.customerOffersProvider);
                                          }
                                          final placed =
                                              res.data ?? <String, dynamic>{};
                                          ref.invalidate(
                                            dashboardResourceProvider,
                                          );
                                          ref.invalidate(
                                            couponsControllerProvider,
                                          );

                                          if (mounted) {
                                            setState(() {
                                              _cart.clear();
                                              _lastPlacedOrder = placed;
                                            });
                                          }
                                          if (sheetCtx.mounted) {
                                            Navigator.of(sheetCtx).pop();
                                          }
                                          if (mounted) {
                                            _showOrderConfirmationDialog(
                                              placed,
                                            );
                                          }
                                        } on DioException catch (e) {
                                          final msg = e.response?.data is Map
                                              ? (e
                                                        .response
                                                        ?.data['error']?['message'] ??
                                                    e
                                                        .response
                                                        ?.data['message'] ??
                                                    'Could not place order')
                                              : 'Could not place order. Please sign in and try again.';
                                          setModalState(() {
                                            isSubmitting = false;
                                            submitError = msg.toString();
                                          });
                                        } catch (e) {
                                          setModalState(() {
                                            isSubmitting = false;
                                            submitError =
                                                'Could not place order. Please try again.';
                                          });
                                        }
                                      },
                                child: isSubmitting
                                    ? const SizedBox(
                                        width: 22,
                                        height: 22,
                                        child: CircularProgressIndicator(
                                          strokeWidth: 2.5,
                                          color: Colors.white,
                                        ),
                                      )
                                    : Row(
                                        mainAxisAlignment:
                                            MainAxisAlignment.center,
                                        children: [
                                          const Icon(
                                            Icons.restaurant_menu_rounded,
                                            size: 19,
                                          ),
                                          const SizedBox(width: 8),
                                          Text(
                                            'Place Order · ₹${estimatedTotal.toStringAsFixed(0)}',
                                            style:
                                                HeyLaneType.label(
                                                  color: Colors.white,
                                                ).copyWith(
                                                  fontSize: 15,
                                                  fontWeight: FontWeight.w800,
                                                ),
                                          ),
                                        ],
                                      ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  void _showOrderConfirmationDialog(Map<String, dynamic> order) {
    final orderNo =
        order['orderNumber']?.toString() ??
        order['id']?.toString().substring(0, 8).toUpperCase() ??
        'CONFIRMED';
    final tableName = order['tableNumber']?.toString().isNotEmpty == true
        ? order['tableNumber'].toString()
        : _displayTable;
    final total = (order['grandTotal'] as num?)?.toDouble();

    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        contentPadding: const EdgeInsets.fromLTRB(24, 24, 24, 16),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                color: HeyLaneColors.emerald.withValues(alpha: 0.14),
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.check_circle_rounded,
                color: HeyLaneColors.emerald,
                size: 40,
              ),
            ),
            const SizedBox(height: 14),
            Text(
              'Order Sent to Kitchen!',
              style: HeyLaneType.title2(color: HeyLaneColors.ink),
            ),
            const SizedBox(height: 6),
            Text(
              'Your order for $tableName has been received by $_displayBusinessName.',
              textAlign: TextAlign.center,
              style: HeyLaneType.body(color: HeyLaneColors.ink3),
            ),
            const SizedBox(height: 16),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: HeyLaneColors.paper,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: HeyLaneColors.hairline),
              ),
              child: Column(
                children: [
                  _ConfirmRow(label: 'Order Ref', value: '#$orderNo'),
                  const SizedBox(height: 6),
                  _ConfirmRow(label: 'Table', value: tableName),
                  if (total != null) ...[
                    const SizedBox(height: 6),
                    _ConfirmRow(
                      label: 'Total',
                      value: '₹${total.toStringAsFixed(2)}',
                    ),
                  ],
                  const SizedBox(height: 6),
                  const _ConfirmRow(
                    label: 'Status',
                    value: 'Preparing in Kitchen',
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),
            SizedBox(
              width: double.infinity,
              height: 46,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: HeyLaneColors.emerald,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(999),
                  ),
                  elevation: 0,
                ),
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text(
                  'Order More Items',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final categories = _categories;
    final grouped = _groupedByCategory;
    final totalCart = _totalCartCount;

    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        backgroundColor: HeyLaneColors.night,
        foregroundColor: Colors.white,
        elevation: 0,
        titleSpacing: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              _displayBusinessName,
              style: HeyLaneType.title3(
                color: Colors.white,
              ).copyWith(fontWeight: FontWeight.w800),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
            const SizedBox(height: 2),
            Row(
              children: [
                Container(
                  width: 7,
                  height: 7,
                  decoration: const BoxDecoration(
                    color: Color(0xFF34D399),
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 6),
                Text(
                  '$_displayTable · Dine-In Menu',
                  style: HeyLaneType.caption(
                    color: Colors.white70,
                  ).copyWith(fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ],
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: TextButton.icon(
              onPressed: _rescanTable,
              style: TextButton.styleFrom(
                backgroundColor: Colors.white.withValues(alpha: 0.14),
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 6,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
              icon: const Icon(Icons.qr_code_scanner_rounded, size: 16),
              label: const Text(
                'Table',
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          // Active Order Banner if customer already placed an order
          if (_lastPlacedOrder != null)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              color: HeyLaneColors.emerald.withValues(alpha: 0.12),
              child: Row(
                children: [
                  const Icon(
                    Icons.check_circle_rounded,
                    color: HeyLaneColors.emerald,
                    size: 18,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Order #${_lastPlacedOrder!['orderNumber'] ?? ''} sent to kitchen for $_displayTable',
                      style: HeyLaneType.caption(
                        color: HeyLaneColors.emerald,
                      ).copyWith(fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            ),

          // Search + Veg Filter Bar
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
            child: Row(
              children: [
                Expanded(
                  child: Container(
                    height: 42,
                    decoration: BoxDecoration(
                      color: HeyLaneColors.paper,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: HeyLaneColors.hairline),
                    ),
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.search_rounded,
                          size: 18,
                          color: HeyLaneColors.ink3,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: TextField(
                            controller: _searchController,
                            onChanged: (v) => setState(() => _searchQuery = v),
                            style: HeyLaneType.body(color: HeyLaneColors.ink),
                            decoration: const InputDecoration(
                              hintText: 'Search dishes, coffee, snacks...',
                              hintStyle: TextStyle(
                                color: HeyLaneColors.ink4,
                                fontSize: 13.5,
                              ),
                              border: InputBorder.none,
                              isDense: true,
                            ),
                          ),
                        ),
                        if (_searchQuery.isNotEmpty)
                          GestureDetector(
                            onTap: () {
                              _searchController.clear();
                              setState(() => _searchQuery = '');
                            },
                            child: const Icon(
                              Icons.close_rounded,
                              size: 16,
                              color: HeyLaneColors.ink3,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                GestureDetector(
                  onTap: () => setState(() => _vegOnly = !_vegOnly),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 180),
                    height: 42,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    decoration: BoxDecoration(
                      color: _vegOnly
                          ? const Color(0xFFECFDF5)
                          : HeyLaneColors.paper,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: _vegOnly
                            ? HeyLaneColors.emerald
                            : HeyLaneColors.hairline,
                      ),
                    ),
                    child: Row(
                      children: [
                        const _VegIndicator(isVeg: true),
                        const SizedBox(width: 6),
                        Text(
                          'Veg',
                          style: HeyLaneType.caption(
                            color: _vegOnly
                                ? HeyLaneColors.emerald
                                : HeyLaneColors.ink2,
                          ).copyWith(fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Category Tabs Strip
          if (!_loading && _items.isNotEmpty)
            Container(
              height: 48,
              color: Colors.white,
              child: ListView.separated(
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 10),
                scrollDirection: Axis.horizontal,
                itemCount: categories.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (context, idx) {
                  final cat = categories[idx];
                  final selected = _selectedCategory == cat;
                  final count = cat == 'All'
                      ? _items.length
                      : _items
                            .where(
                              (i) =>
                                  ((i['category']?.toString().trim() ?? '')
                                          .isNotEmpty
                                      ? i['category'].toString().trim()
                                      : 'Menu') ==
                                  cat,
                            )
                            .length;
                  return GestureDetector(
                    onTap: () => setState(() => _selectedCategory = cat),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 180),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 6,
                      ),
                      decoration: BoxDecoration(
                        color: selected
                            ? HeyLaneColors.night
                            : HeyLaneColors.paper,
                        borderRadius: BorderRadius.circular(999),
                        border: Border.all(
                          color: selected
                              ? HeyLaneColors.night
                              : HeyLaneColors.hairline,
                        ),
                      ),
                      child: Row(
                        children: [
                          Text(
                            cat,
                            style: HeyLaneType.caption(
                              color: selected
                                  ? Colors.white
                                  : HeyLaneColors.ink2,
                            ).copyWith(fontWeight: FontWeight.w700),
                          ),
                          const SizedBox(width: 5),
                          Text(
                            '$count',
                            style: HeyLaneType.caption(
                              color: selected
                                  ? Colors.white70
                                  : HeyLaneColors.ink3,
                            ).copyWith(fontSize: 11),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),

          const Divider(height: 1, color: HeyLaneColors.hairline),

          // Main Category-Wise Menu List
          Expanded(
            child: _loading
                ? const Center(
                    child: CircularProgressIndicator(
                      color: HeyLaneColors.emerald,
                    ),
                  )
                : _error != null
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.wifi_off_rounded,
                            size: 42,
                            color: HeyLaneColors.ink3,
                          ),
                          const SizedBox(height: 12),
                          Text(
                            _error!,
                            textAlign: TextAlign.center,
                            style: HeyLaneType.body(color: HeyLaneColors.ink2),
                          ),
                          const SizedBox(height: 16),
                          ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: HeyLaneColors.emerald,
                              foregroundColor: Colors.white,
                            ),
                            onPressed: _loadMenu,
                            child: const Text('Retry'),
                          ),
                        ],
                      ),
                    ),
                  )
                : grouped.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.restaurant_menu_rounded,
                            size: 44,
                            color: HeyLaneColors.ink3,
                          ),
                          const SizedBox(height: 12),
                          Text(
                            'No menu items found',
                            style: HeyLaneType.title3(color: HeyLaneColors.ink),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            _searchQuery.isNotEmpty || _vegOnly
                                ? 'Try clearing your search or filters.'
                                : 'This café has not published any dine-in menu items yet.',
                            textAlign: TextAlign.center,
                            style: HeyLaneType.body(color: HeyLaneColors.ink3),
                          ),
                        ],
                      ),
                    ),
                  )
                : RefreshIndicator(
                    color: HeyLaneColors.emerald,
                    onRefresh: _loadMenu,
                    child: ListView(
                      padding: EdgeInsets.fromLTRB(
                        16,
                        14,
                        16,
                        totalCart > 0 ? 104 : 28,
                      ),
                      children: grouped.entries.map((entry) {
                        final catName = entry.key;
                        final catItems = entry.value;
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Padding(
                              padding: const EdgeInsets.only(
                                top: 6,
                                bottom: 10,
                              ),
                              child: Row(
                                children: [
                                  Text(
                                    catName,
                                    style: HeyLaneType.title2(
                                      color: HeyLaneColors.ink,
                                    ).copyWith(fontWeight: FontWeight.w800),
                                  ),
                                  const SizedBox(width: 8),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 2,
                                    ),
                                    decoration: BoxDecoration(
                                      color: HeyLaneColors.emerald.withValues(
                                        alpha: 0.12,
                                      ),
                                      borderRadius: BorderRadius.circular(999),
                                    ),
                                    child: Text(
                                      '${catItems.length}',
                                      style: HeyLaneType.caption(
                                        color: HeyLaneColors.emerald,
                                      ).copyWith(fontWeight: FontWeight.w800),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            ...catItems.map((item) => _buildMenuItemCard(item)),
                            const SizedBox(height: 10),
                          ],
                        );
                      }).toList(),
                    ),
                  ),
          ),
        ],
      ),

      // Floating Sticky Cart Bar
      bottomNavigationBar: totalCart > 0
          ? SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                child: GestureDetector(
                  onTap: _openCartSheet,
                  child: Container(
                    height: 58,
                    padding: const EdgeInsets.symmetric(horizontal: 18),
                    decoration: BoxDecoration(
                      color: HeyLaneColors.emerald,
                      borderRadius: BorderRadius.circular(18),
                      boxShadow: [
                        BoxShadow(
                          color: HeyLaneColors.emerald.withValues(alpha: 0.35),
                          blurRadius: 16,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 5,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.2),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            '$totalCart ${totalCart == 1 ? 'ITEM' : 'ITEMS'}',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            '₹${_cartSubtotal.toStringAsFixed(0)}',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 17,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ),
                        const Text(
                          'View Cart & Order',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(width: 6),
                        const Icon(
                          Icons.arrow_forward_rounded,
                          color: Colors.white,
                          size: 18,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            )
          : null,
    );
  }

  void _openProductDetail(Map<String, dynamic> item) {
    final prodId = item['itemId']?.toString() ?? item['id']?.toString() ?? '';
    final variantId =
        item['variantId']?.toString() ?? item['id']?.toString() ?? '';
    if (prodId.isEmpty) return;
    Navigator.of(context, rootNavigator: true).push(
      MaterialPageRoute<void>(
        builder: (_) => ProductSwitchDetailScreen(
          initialProductId: prodId,
          initialFallbackProduct: SwitchProduct.fromJson({
            ...item,
            'id': prodId,
            'businessId': _activeBusinessId,
            'businessName': _displayBusinessName,
          }),
          onAddToCart: (addedProdId, _) {
            final match = _items.firstWhere(
              (it) =>
                  it['itemId']?.toString() == addedProdId ||
                  it['id']?.toString() == addedProdId,
              orElse: () => {'id': variantId},
            );
            final targetCartId = match['id']?.toString() ?? variantId;
            if (targetCartId.isNotEmpty) {
              _incrementItem(targetCartId);
            }
          },
        ),
      ),
    );
  }

  Widget _buildMenuItemCard(Map<String, dynamic> item) {
    final id = item['id']?.toString() ?? '';
    final name = item['name']?.toString() ?? 'Item';
    final description = item['description']?.toString().trim() ?? '';
    final price = (item['price'] as num?)?.toDouble() ?? 0.0;
    final isVeg = item['isVeg'] != false;
    final isAvailable = item['isAvailable'] != false;
    final isSwitchEligible = item['isSwitchEligible'] == true;
    final imageUrl = item['imageUrl']?.toString().trim() ?? '';
    final qty = _cart[id] ?? 0;

    return GestureDetector(
      onTap: () => _openProductDetail(item),
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: qty > 0
                ? HeyLaneColors.emerald.withValues(alpha: 0.5)
                : HeyLaneColors.hairline,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.03),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Left: Veg indicator, Name, Description, Price
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      _VegIndicator(isVeg: isVeg),
                      if (isSwitchEligible) ...[
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFECFDF5),
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(color: const Color(0xFFA7F3D0)),
                          ),
                          child: const Text(
                            'Switch ✨',
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              color: HeyLaneColors.emerald,
                            ),
                          ),
                        ),
                      ],
                      if (!isAvailable) ...[
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 6,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.red.shade50,
                            borderRadius: BorderRadius.circular(6),
                          ),
                          child: Text(
                            'Unavailable',
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                              color: Colors.red.shade700,
                            ),
                          ),
                        ),
                      ],
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    name,
                    style: HeyLaneType.title3(
                      color: HeyLaneColors.ink,
                    ).copyWith(fontWeight: FontWeight.w800),
                  ),
                  if (description.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      description,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                    ),
                  ],
                  const SizedBox(height: 8),
                  Text(
                    '₹${price.toStringAsFixed(0)}',
                    style: HeyLaneType.title3(
                      color: HeyLaneColors.emerald,
                    ).copyWith(fontWeight: FontWeight.w800),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),

            // Right: Item Photo + ADD / Stepper
            Column(
              children: [
                if (imageUrl.isNotEmpty) ...[
                  HeyLaneNetworkImage(
                    url: imageUrl,
                    width: 88,
                    height: 76,
                    borderRadius: BorderRadius.circular(14),
                    fallbackIcon: HeyLaneIconName.catCafe,
                  ),
                  const SizedBox(height: 8),
                ],
                if (!isAvailable)
                  Container(
                    width: 88,
                    height: 34,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: HeyLaneColors.paper2,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      'Sold Out',
                      style: HeyLaneType.caption(color: HeyLaneColors.ink3),
                    ),
                  )
                else if (qty == 0)
                  GestureDetector(
                    onTap: () => _incrementItem(id),
                    child: Container(
                      width: 88,
                      height: 36,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: const Color(0xFFECFDF5),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: HeyLaneColors.emerald),
                      ),
                      child: const Text(
                        'ADD +',
                        style: TextStyle(
                          color: HeyLaneColors.emerald,
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  )
                else
                  _QuantityStepper(
                    qty: qty,
                    onAdd: () => _incrementItem(id),
                    onRemove: () => _decrementItem(id),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _VegIndicator extends StatelessWidget {
  final bool isVeg;
  const _VegIndicator({required this.isVeg});

  @override
  Widget build(BuildContext context) {
    final color = isVeg ? const Color(0xFF15803D) : const Color(0xFFB91C1C);
    return Container(
      width: 16,
      height: 16,
      decoration: BoxDecoration(
        border: Border.all(color: color, width: 1.5),
        borderRadius: BorderRadius.circular(4),
      ),
      child: Center(
        child: Container(
          width: 7,
          height: 7,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
      ),
    );
  }
}

class _QuantityStepper extends StatelessWidget {
  final int qty;
  final VoidCallback onAdd;
  final VoidCallback onRemove;

  const _QuantityStepper({
    required this.qty,
    required this.onAdd,
    required this.onRemove,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 36,
      decoration: BoxDecoration(
        color: HeyLaneColors.emerald,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          GestureDetector(
            onTap: onRemove,
            behavior: HitTestBehavior.opaque,
            child: const Padding(
              padding: EdgeInsets.symmetric(horizontal: 9, vertical: 6),
              child: Icon(Icons.remove_rounded, color: Colors.white, size: 16),
            ),
          ),
          Text(
            '$qty',
            style: const TextStyle(
              color: Colors.white,
              fontSize: 13,
              fontWeight: FontWeight.w800,
            ),
          ),
          GestureDetector(
            onTap: onAdd,
            behavior: HitTestBehavior.opaque,
            child: const Padding(
              padding: EdgeInsets.symmetric(horizontal: 9, vertical: 6),
              child: Icon(Icons.add_rounded, color: Colors.white, size: 16),
            ),
          ),
        ],
      ),
    );
  }
}

class _CompactTextField extends StatelessWidget {
  final TextEditingController controller;
  final String hint;
  final IconData icon;
  final TextInputType? keyboardType;

  const _CompactTextField({
    required this.controller,
    required this.hint,
    required this.icon,
    this.keyboardType,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 44,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: HeyLaneRadius.borderM,
        border: Border.all(color: HeyLaneColors.hairline),
      ),
      padding: const EdgeInsets.symmetric(horizontal: 10),
      child: Row(
        children: [
          Icon(icon, size: 17, color: HeyLaneColors.ink3),
          const SizedBox(width: 8),
          Expanded(
            child: TextField(
              controller: controller,
              keyboardType: keyboardType,
              style: HeyLaneType.caption(
                color: HeyLaneColors.ink,
              ).copyWith(fontSize: 13),
              decoration: InputDecoration(
                hintText: hint,
                hintStyle: const TextStyle(
                  color: HeyLaneColors.ink4,
                  fontSize: 12.5,
                ),
                border: InputBorder.none,
                isDense: true,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ConfirmRow extends StatelessWidget {
  final String label;
  final String value;
  const _ConfirmRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: HeyLaneType.caption(color: HeyLaneColors.ink3)),
        Text(
          value,
          style: HeyLaneType.caption(
            color: HeyLaneColors.ink,
          ).copyWith(fontWeight: FontWeight.w800),
        ),
      ],
    );
  }
}
