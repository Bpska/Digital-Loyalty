import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'dart:async';
import 'dart:convert';
import 'dart:ui' show ImageFilter;
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:scanloyal_customer/features/ordering/presentation/menu_motion_browser.dart';
import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/coupon_code_field.dart';
import 'package:scanloyal_customer/features/ordering/presentation/dining_addition_checkout.dart';
import 'package:scanloyal_customer/features/ordering/presentation/dining_order_details_screen.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/coupons/presentation/coupons_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_qr_scanner_dialog.dart';
import 'package:scanloyal_customer/features/switch_compare/domain/switch_models.dart';
import 'package:scanloyal_customer/features/switch_compare/presentation/product_switch_widgets.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';

/// Café menu and checkout. Ordering requires a resolved dining table.
class TableMenuOrderingScreen extends ConsumerStatefulWidget {
  final String businessId;
  final String? branchId;
  final String businessName;
  final String tableCode;
  final String? tableId;
  final String? additionOrderId;

  const TableMenuOrderingScreen({
    super.key,
    required this.businessId,
    this.branchId,
    required this.businessName,
    this.tableCode = '',
    this.tableId,
    this.additionOrderId,
  });

  static Future<void> open(
    BuildContext context,
    WidgetRef ref, {
    String? businessId,
    String? branchId,
    String? businessName,
    bool order = true,
  }) async {
    final table = order
        ? await scanDiningTable(
            context,
            ref.read(diningApiProvider).dio,
            businessId: businessId,
            branchId: branchId,
          )
        : null;
    if (!context.mounted || (order && table == null)) return;
    await Navigator.of(context, rootNavigator: true).push<void>(
      MaterialPageRoute(
        builder: (_) => TableMenuOrderingScreen(
          businessId: table?['businessId'] ?? businessId!,
          branchId: table?['branchId'] ?? branchId,
          businessName: table?['businessName'] ?? businessName ?? 'Café',
          tableCode: table?['tableCode'] ?? '',
          tableId: table?['tableId'],
        ),
      ),
    );
  }

  @override
  ConsumerState<TableMenuOrderingScreen> createState() =>
      _TableMenuOrderingScreenState();
}

class _TableMenuOrderingScreenState
    extends ConsumerState<TableMenuOrderingScreen> {
  CancelToken? _cancelToken;

  bool _loading = true;
  String? _error;
  Map<String, dynamic> _menuData = {};
  List<Map<String, dynamic>> _items = [];

  String get _activeBusinessId => widget.businessId;
  String? _activeBranchId;
  late String _activeTableCode;
  String? _activeTableId;

  // variantId / item id -> qty
  final Map<String, int> _cart = {};
  final _additionAttempt = DiningAdditionAttempt();
  Map<String, dynamic>? _lastPlacedOrder;

  @override
  void initState() {
    super.initState();
    _activeBranchId = widget.branchId;
    _activeTableCode = widget.tableCode;
    _activeTableId = widget.tableId;
    _loadMenu();
  }

  @override
  void dispose() {
    _cancelToken?.cancel();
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
      final token = _cancelToken;
      final res = await api.dio.get<Map<String, dynamic>>(
        '/customer/dining/businesses/$_activeBusinessId/menu',
        queryParameters: {
          if (_activeBranchId != null && _activeBranchId!.isNotEmpty)
            'branchId': _activeBranchId,
        },
        cancelToken: token,
      );
      if (!mounted || token != _cancelToken) return;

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
        _loading = false;
      });
    } on DioException catch (e) {
      if (!mounted || CancelToken.isCancel(e)) return;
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

  String get _displayTable => _tableLabel(_activeTableCode);

  String _tableLabel(String number) {
    final value = number.trim().replaceFirst(
      RegExp(r'^table(?:\s+no\.?)?\s+', caseSensitive: false),
      '',
    );
    return 'Table No. $value';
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

  Map<String, dynamic>? _findMenuItem(String id) {
    for (final entry in _items) {
      if (entry['id']?.toString() == id) return entry;
    }
    return null;
  }

  void _incrementItem(String id) {
    final nextQty = (_cart[id] ?? 0) + 1;
    setState(() {
      _cart[id] = nextQty;
    });
    final found = _findMenuItem(id);
    if (found != null) {
      final price = ((found['price'] as num?)?.toDouble() ?? 0.0);
      unawaited(ref.read(customerActivityTrackerProvider).trackCartAdd(
            cartKey: 'cafe:$_activeBusinessId:$_activeTableCode',
            cartItemKey: 'cafe:$_activeBusinessId:$id',
            businessId: _activeBusinessId,
            itemType: 'CAFE',
            itemId: id,
            itemName: found['name']?.toString() ?? 'Cafe Item',
            quantity: nextQty,
            amountPaise: (price * nextQty * 100).round(),
          ));
    }
  }

  void _decrementItem(String id) {
    final cur = _cart[id] ?? 0;
    setState(() {
      if (cur <= 1) {
        _cart.remove(id);
      } else {
        _cart[id] = cur - 1;
      }
    });
    if (cur <= 1) {
      final found = _findMenuItem(id);
      if (found != null) {
        final price = ((found['price'] as num?)?.toDouble() ?? 0.0);
        unawaited(ref.read(customerActivityTrackerProvider).trackCartRemove(
              cartKey: 'cafe:$_activeBusinessId:$_activeTableCode',
              cartItemKey: 'cafe:$_activeBusinessId:$id',
              businessId: _activeBusinessId,
              itemType: 'CAFE',
              itemId: id,
              itemName: found['name']?.toString() ?? 'Cafe Item',
              quantity: 1,
              amountPaise: (price * 100).round(),
            ));
      }
    }
  }

  Future<bool> _rescanTable() async {
    final result = await scanDiningTable(
      context,
      ref.read(diningApiProvider).dio,
      businessId: _activeBusinessId,
      branchId: _activeBranchId,
      initialTableCode: _activeTableCode,
    );
    if (result == null || !mounted) return false;
    setState(() {
      _activeTableCode = result['tableCode']!;
      _activeTableId = result['tableId']!;
      _activeBranchId = result['branchId']!;
    });
    return true;
  }

  Future<void> _openCartSheet() async {
    if (widget.additionOrderId != null) {
      final selected = <Map<String, dynamic>>[
        for (final item in _items)
          if ((_cart[item['id']?.toString()] ?? 0) > 0)
            {'variantId': item['variantId'] ?? item['id'], 'quantity': _cart[item['id']?.toString()]},
      ];
      if (selected.isEmpty) return;
      final updated = await showDiningAdditionCheckout(context,
        ref.read(diningApiProvider).dio, widget.additionOrderId!, selected, attempt: _additionAttempt);
      if (mounted && updated != null) Navigator.of(context).pop(updated);
      return;
    }
    if (_activeTableId == null && !await _rescanTable()) return;
    if (!mounted) return;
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

    final placedOrder = await showModalBottomSheet<Map<String, dynamic>>(
      context: context,
      useSafeArea: true,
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
                if (Navigator.of(sheetCtx).canPop()) {
                  Navigator.of(sheetCtx).pop();
                }
              });
            }

            final bottomInset = MediaQuery.of(ctx).viewInsets.bottom;

            return Padding(
              padding: EdgeInsets.only(bottom: bottomInset),
              child: Container(
                constraints: BoxConstraints(
                  maxHeight: MediaQuery.of(ctx).size.height * 0.86,
                ),
                decoration: BoxDecoration(
                  color: context.heyLane.background,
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
                        color: context.heyLane.border,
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
                                    color: context.heyLane.text,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  '$_displayTable · $_displayBusinessName',
                                  style: HeyLaneType.caption(
                                    color: context.heyLane.muted,
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                            ),
                          ),
                          IconButton(
                            onPressed: () => Navigator.of(sheetCtx).pop(),
                            icon: Icon(
                              Icons.close_rounded,
                              color: context.heyLane.muted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Divider(height: 1, color: context.heyLane.border),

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
                                  color: context.heyLane.surface,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(
                                    color: context.heyLane.border,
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
                                                  color: context.heyLane.text,
                                                ).copyWith(
                                                  fontWeight: FontWeight.w700,
                                                ),
                                          ),
                                          const SizedBox(height: 2),
                                          Text(
                                            '₹${(ci['price'] as double).toStringAsFixed(0)} each',
                                            style: HeyLaneType.caption(
                                              color: context.heyLane.muted,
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
                                        '₹${(ci['lineTotal'] as double).toStringAsFixed(2)}',
                                        textAlign: TextAlign.right,
                                        style: HeyLaneType.body(
                                          color: context.heyLane.text,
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
                                color: context.heyLane.secondaryText,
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
                                if (sheetCtx.mounted) {
                                  setModalState(() => appliedCoupon = quote);
                                }
                              },
                              onValidating: (value) {
                                if (sheetCtx.mounted) {
                                  setModalState(
                                    () => isValidatingCoupon = value,
                                  );
                                }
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
                        color: context.heyLane.surface,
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
                                    color: context.heyLane.muted,
                                  ),
                                ),
                                Text(
                                  '₹${subtotal.toStringAsFixed(2)}',
                                  style: HeyLaneType.title3(
                                    color: context.heyLane.text,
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
                                    '- ₹${couponDiscount.toStringAsFixed(2)}',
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
                                    '₹${estimatedTotal.toStringAsFixed(2)}',
                                  ),
                                ],
                              ),
                            ],
                            const SizedBox(height: 4),
                            Text(
                              'Order will be sent directly to the kitchen for $_displayTable.',
                              style: HeyLaneType.caption(
                                color: context.heyLane.muted,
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
                                  disabledBackgroundColor: context.heyLane.subtle,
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
                                          final tracker = ref.read(customerActivityTrackerProvider);
                                          final attemptId = submissionKey ?? const Uuid().v4();
                                          for (final item in currentItems) {
                                            final itemId = item['id']?.toString() ?? '';
                                            final qty = (item['quantity'] as num?)?.toInt() ?? 1;
                                            final price = (item['price'] as num?)?.toDouble() ?? 0.0;
                                            unawaited(tracker.trackCheckoutStarted(
                                              cartKey: 'cafe:$_activeBusinessId:$_activeTableCode',
                                              cartItemKey: 'cafe:$_activeBusinessId:$itemId',
                                              businessId: _activeBusinessId,
                                              itemType: 'CAFE',
                                              itemId: itemId,
                                              itemName: item['name']?.toString() ?? 'Cafe Item',
                                              quantity: qty,
                                              amountPaise: (price * qty * 100).round(),
                                              checkoutAttemptId: attemptId,
                                            ));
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
                                          final placed =
                                              res.data ?? <String, dynamic>{};
                                          for (final item in currentItems) {
                                            final itemId = item['id']?.toString() ?? '';
                                            final qty = (item['quantity'] as num?)?.toInt() ?? 1;
                                            final price = (item['price'] as num?)?.toDouble() ?? 0.0;
                                            unawaited(tracker.trackOrderCompleted(
                                              cartKey: 'cafe:$_activeBusinessId:$_activeTableCode',
                                              cartItemKey: 'cafe:$_activeBusinessId:$itemId',
                                              businessId: _activeBusinessId,
                                              itemType: 'CAFE',
                                              itemId: itemId,
                                              itemName: item['name']?.toString() ?? 'Cafe Item',
                                              quantity: qty,
                                              amountPaise: (price * qty * 100).round(),
                                              checkoutAttemptId: attemptId,
                                              orderOrBookingId: placed['id']?.toString(),
                                            ));
                                          }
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
                                            Navigator.of(sheetCtx).pop(placed);
                                          }
                                        } on DioException catch (e) {
                                          final tracker = ref.read(customerActivityTrackerProvider);
                                          for (final item in currentItems) {
                                            final itemId = item['id']?.toString() ?? '';
                                            final qty = (item['quantity'] as num?)?.toInt() ?? 1;
                                            final price = (item['price'] as num?)?.toDouble() ?? 0.0;
                                            unawaited(tracker.trackCheckoutFailure(
                                              cartKey: 'cafe:$_activeBusinessId:$_activeTableCode',
                                              cartItemKey: 'cafe:$_activeBusinessId:$itemId',
                                              businessId: _activeBusinessId,
                                              itemType: 'CAFE',
                                              itemId: itemId,
                                              itemName: item['name']?.toString() ?? 'Cafe Item',
                                              quantity: qty,
                                              amountPaise: (price * qty * 100).round(),
                                              checkoutAttemptId: submissionKey,
                                              reasonCode: 'CHECKOUT_ERROR',
                                              reasonLabel: 'Checkout error',
                                            ));
                                          }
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
    if (mounted && placedOrder != null) {
      _showOrderConfirmationDialog(placedOrder);
    }
  }

  void _showOrderConfirmationDialog(Map<String, dynamic> order) {
    final orderNo =
        order['orderNumber']?.toString() ??
        order['id']?.toString().substring(0, 8).toUpperCase() ??
        'CONFIRMED';
    final tableName = order['tableNumber']?.toString().isNotEmpty == true
        ? _tableLabel(order['tableNumber'].toString())
        : _displayTable;
    final total = (order['grandTotal'] as num?)?.toDouble();

    Navigator.of(context, rootNavigator: true).push<void>(
      DialogRoute<void>(
        context: context,
        builder: (ctx) => AlertDialog(
          backgroundColor: context.heyLane.surface,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(24),
          ),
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
                style: HeyLaneType.title2(color: context.heyLane.text),
              ),
              const SizedBox(height: 6),
              Text(
                'Your order for $tableName has been received by $_displayBusinessName.',
                textAlign: TextAlign.center,
                style: HeyLaneType.body(color: context.heyLane.muted),
              ),
              const SizedBox(height: 16),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: context.heyLane.background,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: context.heyLane.border),
                ),
                child: Column(
                  children: [
                    _ConfirmRow(label: 'Order Ref', value: '#$orderNo'),
                    const SizedBox(height: 6),
                    _ConfirmRow(label: 'Delivery to', value: tableName),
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
                  onPressed: () {
                    Navigator.of(ctx).pop();
                    final id = order['id']?.toString();
                    if (id != null && mounted) {
                      Navigator.of(context, rootNavigator: true).push(
                        MaterialPageRoute(builder: (_) => DiningOrderDetailsScreen(orderId: id, businessName: widget.businessName)));
                    }
                  },
                  child: const Text(
                    'View order',
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final totalCart = _totalCartCount;
    final scaler = MediaQuery.textScalerOf(context);
    final headerHeight = 10 + scaler.scale(54);
    final compactHeader = MediaQuery.sizeOf(context).width < scaler.scale(390);

    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: PreferredSize(
        preferredSize: Size.fromHeight(headerHeight + 18),
        child: SafeArea(
          bottom: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 6),
            child: Builder(
              builder: (context) {
                final isDark = context.heyLane.isDark;
                final fg = isDark ? Colors.white : HeyLaneColors.ink;
                final subFg = isDark ? Colors.white70 : HeyLaneColors.ink2;
                final glassColor = isDark
                    ? const Color(0xCC1C2228)
                    : Colors.white.withValues(alpha: 0.78);
                final glassBorder = isDark
                    ? Colors.white.withValues(alpha: 0.14)
                    : Colors.black.withValues(alpha: 0.08);
                final glassShadow = BoxShadow(
                  color: Colors.black.withValues(alpha: isDark ? 0.28 : 0.08),
                  blurRadius: 20,
                  offset: const Offset(0, 8),
                );

                return Row(
                  children: [
                    // Separate circular liquid-glass pill for Back arrow
                    ClipOval(
                      child: BackdropFilter(
                        filter: ImageFilter.blur(sigmaX: 22, sigmaY: 22),
                        child: Container(
                          width: 50,
                          height: 50,
                          decoration: BoxDecoration(
                            color: glassColor,
                            shape: BoxShape.circle,
                            border: Border.all(color: glassBorder, width: 1),
                            boxShadow: [glassShadow],
                          ),
                          child: IconButton(
                            onPressed: () => Navigator.of(context).maybePop(),
                            icon: Icon(Icons.arrow_back_rounded, color: fg, size: 22),
                            padding: EdgeInsets.zero,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    // Main liquid-glass pill for Business Name, Table & Change table
                    Expanded(
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(999),
                        child: BackdropFilter(
                          filter: ImageFilter.blur(sigmaX: 22, sigmaY: 22),
                          child: Container(
                            height: headerHeight,
                            padding: const EdgeInsets.fromLTRB(16, 0, 8, 0),
                            decoration: BoxDecoration(
                              color: glassColor,
                              borderRadius: BorderRadius.circular(999),
                              border: Border.all(color: glassBorder, width: 1),
                              boxShadow: [glassShadow],
                            ),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        _displayBusinessName,
                                        style: HeyLaneType.title3(
                                          color: fg,
                                        ).copyWith(fontWeight: FontWeight.w800, fontSize: 17),
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                      const SizedBox(height: 1),
                                      Row(
                                        children: [
                                          Container(
                                            width: 7,
                                            height: 7,
                                            decoration: const BoxDecoration(
                                              color: Color(0xFF10B981),
                                              shape: BoxShape.circle,
                                            ),
                                          ),
                                          const SizedBox(width: 6),
                                          Flexible(
                                            child: Text(
                                              _activeTableId == null ? 'Dine-In Menu' : _displayTable,
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: HeyLaneType.caption(
                                                color: subFg,
                                              ).copyWith(fontWeight: FontWeight.w600, fontSize: 13),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                                ),
                                if (_activeTableId != null && widget.additionOrderId == null && compactHeader)
                                  IconButton(
                                    tooltip: 'Change table',
                                    onPressed: _rescanTable,
                                    icon: Icon(Icons.table_restaurant_outlined, color: fg),
                                  )
                                else if (_activeTableId != null && widget.additionOrderId == null)
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(999),
                                    child: BackdropFilter(
                                      filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
                                      child: TextButton.icon(
                                        onPressed: _rescanTable,
                                        style: TextButton.styleFrom(
                                          backgroundColor: isDark
                                              ? Colors.white.withValues(alpha: 0.12)
                                              : Colors.black.withValues(alpha: 0.06),
                                          foregroundColor: fg,
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 12,
                                            vertical: 6,
                                          ),
                                          shape: RoundedRectangleBorder(
                                            borderRadius: BorderRadius.circular(999),
                                            side: BorderSide(
                                              color: isDark
                                                  ? Colors.white.withValues(alpha: 0.18)
                                                  : Colors.black.withValues(alpha: 0.08),
                                            ),
                                          ),
                                        ),
                                        icon: const Icon(Icons.table_restaurant_outlined, size: 15),
                                        label: const Text(
                                          'Change table',
                                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                                        ),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      ),
      body: _loading
          ? const Center(
              child: CircularProgressIndicator(color: HeyLaneColors.emerald),
            )
          : _error != null
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(_error!, textAlign: TextAlign.center),
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: _loadMenu,
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
            )
          : Column(
              children: [
                if (_lastPlacedOrder != null)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    color: context.heyLane.selection,
                    child: Text(
                      'Order #${_lastPlacedOrder!['orderNumber'] ?? ''} sent to kitchen for $_displayTable',
                    ),
                  ),
                Expanded(
                  child: MenuMotionBrowser(
                    items: _items,
                    quantities: _cart,
                    onAdd: _incrementItem,
                    onRemove: _decrementItem,
                    onDetails: _openProductDetail,
                    onRefresh: _loadMenu,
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
                    constraints: const BoxConstraints(minHeight: 62),
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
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
                        Expanded(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '₹${_cartSubtotal.toStringAsFixed(0)}',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 19,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                '$totalCart ${totalCart == 1 ? 'item' : 'items'}',
                                style: const TextStyle(color: Colors.white, fontSize: 14),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        const Flexible(
                          flex: 2,
                          child: Text(
                            'View Cart & Order',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                            ),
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
        color: context.heyLane.surface,
        borderRadius: HeyLaneRadius.borderM,
        border: Border.all(color: context.heyLane.border),
      ),
      padding: const EdgeInsets.symmetric(horizontal: 10),
      child: Row(
        children: [
          Icon(icon, size: 17, color: context.heyLane.muted),
          const SizedBox(width: 8),
          Expanded(
            child: TextField(
              controller: controller,
              keyboardType: keyboardType,
              style: HeyLaneType.caption(
                color: context.heyLane.text,
              ).copyWith(fontSize: 13),
              decoration: InputDecoration(
                hintText: hint,
                hintStyle: TextStyle(
                  color: context.heyLane.subtle,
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
        Text(label, style: HeyLaneType.caption(color: context.heyLane.muted)),
        Text(
          value,
          style: HeyLaneType.caption(
            color: context.heyLane.text,
          ).copyWith(fontWeight: FontWeight.w800),
        ),
      ],
    );
  }
}
