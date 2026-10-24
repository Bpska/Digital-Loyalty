import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/widgets/app_scaffold.dart';
import 'package:scanloyal_customer/features/ordering/domain/ordering_models.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_controller.dart';
import 'package:uuid/uuid.dart';

enum _SubmissionState { idle, submitting, pendingConfirmation, success, failed }

final class CartItemData {
  final String id;
  final String name;
  final String options;
  final int unitPrice;
  int quantity;

  CartItemData({
    required this.id,
    required this.name,
    required this.options,
    required this.unitPrice,
    required this.quantity,
  });

  int get totalPrice => unitPrice * quantity;
}

final class OrderCartScreen extends ConsumerStatefulWidget {
  final String tableId;

  const OrderCartScreen({
    super.key,
    this.tableId = 'T4',
  });

  @override
  ConsumerState<OrderCartScreen> createState() => _OrderCartScreenState();
}

final class _OrderCartScreenState extends ConsumerState<OrderCartScreen> {
  final TextEditingController _cookingInstructionsController =
      TextEditingController();
  bool _couponApplied = true;
  _SubmissionState _submissionState = _SubmissionState.idle;
  String? _submissionMessage;
  static const _pendingOrderKey = 'pending_order_operation.v1';
  static const _secureStorage = FlutterSecureStorage();

  final List<CartItemData> _items = [
    CartItemData(
      id: 'masala-chai',
      name: 'Masala Chai',
      options: 'Standard sweetness, hot',
      unitPrice: 30,
      quantity: 2,
    ),
    CartItemData(
      id: 'veg-sandwich',
      name: 'Veg Grilled Sandwich',
      options: 'Extra cheese (+₹20) · Cut into 4',
      unitPrice: 110,
      quantity: 1,
    ),
    CartItemData(
      id: 'cold-coffee',
      name: 'Cold Coffee',
      options: 'Less sugar',
      unitPrice: 120,
      quantity: 1,
    ),
  ];

  @override
  void dispose() {
    _cookingInstructionsController.dispose();
    super.dispose();
  }

  int get _itemTotal =>
      _items.fold(0, (sum, item) => sum + item.totalPrice);

  int get _totalCount =>
      _items.fold(0, (sum, item) => sum + item.quantity);

  int get _couponDiscount => _couponApplied ? 20 : 0;
  double get _gst => 13.50;
  double get _dineInDiscount => 13.50;
  int get _grandTotal =>
      (_itemTotal - _couponDiscount + _gst - _dineInDiscount).round();

  void _increment(CartItemData item) {
    setState(() => item.quantity++);
  }

  void _decrement(CartItemData item) {
    setState(() {
      if (item.quantity > 1) {
        item.quantity--;
      } else {
        _items.remove(item);
      }
    });
  }

  void _handlePlaceOrder() async {
    if (_submissionState == _SubmissionState.submitting || _items.isEmpty) return;
    setState(() {
      _submissionState = _SubmissionState.submitting;
      _submissionMessage = null;
    });
    final lines = _items.map((item) => OrderCartItem(
      menuItem: RestaurantMenuItem(
        id: item.id, name: item.name, description: item.options,
        price: item.unitPrice.toDouble(),
      ),
      quantity: item.quantity,
      instructions: item.options,
    )).toList(growable: false);
    try {
      final payloadFingerprint = jsonEncode({
        'table': widget.tableId,
        'instructions': _cookingInstructionsController.text.trim(),
        'items': lines.map((line) => line.toJson()).toList(),
      });
      final operationId = await _operationIdFor(payloadFingerprint);
      final order = await ref.read(orderingRepositoryProvider).placeOrder(
        tableNumber: widget.tableId,
        items: lines,
        instructions: _cookingInstructionsController.text.trim(),
        operationId: operationId,
      );
      if (!mounted) return;
      await _secureStorage.delete(key: _pendingOrderKey);
      if (!mounted) return;
      setState(() {
        _submissionState = _SubmissionState.success;
        _submissionMessage = 'Order ${order.orderNumber} confirmed.';
      });
      context.go('/order/tracking/${order.id}');
    } on DioException catch (error) {
      if (!mounted) return;
      final body = error.response?.data;
      final errorBody = body is Map<String, dynamic> ? body['error'] : null;
      final code = errorBody is Map<String, dynamic> ? errorBody['code']?.toString() : null;
      final pending = code == 'IDEMPOTENCY_KEY_IN_PROGRESS' || error.response == null || (error.response?.statusCode ?? 500) >= 500;
      if (!pending) await _secureStorage.delete(key: _pendingOrderKey);
      if (!mounted) return;
      setState(() {
        _submissionState = pending ? _SubmissionState.pendingConfirmation : _SubmissionState.failed;
        _submissionMessage = pending
            ? 'Confirmation was not received. Keep this cart open and retry to reconcile the same operation.'
            : 'The order was rejected. Your cart is unchanged.';
      });
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(_submissionMessage!),
        action: SnackBarAction(label: 'Retry', onPressed: _handlePlaceOrder),
        duration: const Duration(seconds: 8),
      ));
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _submissionState = _SubmissionState.failed;
        _submissionMessage = 'The order could not be placed. Your cart is unchanged.';
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(_submissionMessage!), duration: const Duration(seconds: 6)),
      );
    }
  }

  Future<String> _operationIdFor(String payload) async {
    final stored = await _secureStorage.read(key: _pendingOrderKey);
    if (stored != null) {
      final value = jsonDecode(stored) as Map<String, dynamic>;
      if (value['payload'] == payload && value['id'] is String) return value['id'] as String;
      throw StateError('Resolve the pending order before changing and submitting the cart.');
    }
    final id = const Uuid().v4();
    await _secureStorage.write(
      key: _pendingOrderKey,
      value: jsonEncode({'id': id, 'payload': payload, 'createdAt': DateTime.now().toUtc().toIso8601String()}),
    );
    return id;
  }

  @override
  Widget build(BuildContext context) {
    return AppScaffold(
      backgroundColor: AppColors.background,
      body: Stack(
        children: [
          CustomScrollView(
            slivers: [
              // 1. App Bar
              SliverAppBar(
                pinned: true,
                backgroundColor: AppColors.surface.withValues(alpha: 0.95),
                elevation: 1,
                leading: IconButton(
                  icon: const Icon(Icons.arrow_back_rounded),
                  color: AppColors.onSurface,
                  onPressed: () {
                    if (context.canPop()) {
                      context.pop();
                    } else {
                      context.go('/order/menu/${widget.tableId}');
                    }
                  },
                ),
                title: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Order Cart',
                      style: AppTypography.titleLarge.copyWith(
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 6,
                          height: 6,
                          decoration: const BoxDecoration(
                            shape: BoxShape.circle,
                            color: AppColors.primary,
                          ),
                        ),
                        const SizedBox(width: 4),
                        Text(
                          'Table ${widget.tableId}',
                          style: AppTypography.labelSmall.copyWith(
                            color: AppColors.onSurfaceVariant,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                actions: [
                  IconButton(
                    icon: const Icon(Icons.search_rounded),
                    color: AppColors.onSurfaceVariant,
                    onPressed: () {},
                  ),
                  IconButton(
                    icon: const Icon(Icons.info_outline_rounded),
                    color: AppColors.onSurfaceVariant,
                    onPressed: () {},
                  ),
                  Padding(
                    padding:
                        const EdgeInsets.only(right: AppSpacing.screenMargin),
                    child: Container(
                      width: 32,
                      height: 32,
                      decoration: const BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppColors.primary,
                      ),
                      child: const Icon(
                        Icons.person_rounded,
                        color: Colors.white,
                        size: 18,
                      ),
                    ),
                  ),
                ],
              ),

              // 2. Main Content
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(
                  AppSpacing.screenMargin,
                  AppSpacing.xs,
                  AppSpacing.screenMargin,
                  100, // Space for bottom action bar
                ),
                sliver: SliverList(
                  delegate: SliverChildListDelegate([
                    // Dine-in Delight Banner
                    _buildDineInBanner(),
                    const SizedBox(height: 12),

                    // Order Items Section
                    _buildItemsSection(),
                    const SizedBox(height: 12),

                    // Cooking Instructions
                    _buildCookingInstructions(),
                    const SizedBox(height: 12),

                    // Coupons & Perks
                    _buildCouponsSection(),
                    const SizedBox(height: 12),

                    // Loyalty Coin Accrual Banner
                    _buildLoyaltyCoinsBanner(),
                    const SizedBox(height: 12),

                    // Bill Summary Card
                    _buildBillSummary(),
                    const SizedBox(height: 12),

                    // Payment Terms Note
                    _buildPaymentTermsNote(),
                    const SizedBox(height: 16),
                  ]),
                ),
              ),
            ],
          ),

          // 3. Sticky Bottom Checkout Action Bar
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: _buildStickyCheckoutBar(),
          ),
        ],
      ),
    );
  }

  Widget _buildDineInBanner() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLow,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: AppColors.primaryContainer.withValues(alpha: 0.2),
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.table_restaurant_rounded,
              color: AppColors.primary,
              size: 24,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        'Dine-in at Table ${widget.tableId}',
                        style: AppTypography.titleMedium.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(
                        color: AppColors.primaryContainer.withValues(alpha: 0.15),
                        borderRadius: AppRadius.fullBorder,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            width: 6,
                            height: 6,
                            decoration: const BoxDecoration(
                              shape: BoxShape.circle,
                              color: AppColors.primary,
                            ),
                          ),
                          const SizedBox(width: 4),
                          Text(
                            'Live Session',
                            style: AppTypography.labelSmall.copyWith(
                              color: AppColors.primary,
                              fontSize: 10,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  'Order will be freshly prepared & served directly to your table.',
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildItemsSection() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Text(
                    'Your Items',
                    style: AppTypography.titleMedium.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: AppColors.surfaceContainerHigh,
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Text(
                      '$_totalCount items',
                      style: AppTypography.labelSmall.copyWith(
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
              ),
              Row(
                children: const [
                  Icon(Icons.schedule_rounded,
                      size: 14, color: AppColors.primary),
                  SizedBox(width: 4),
                  Text(
                    '~15 mins',
                    style: TextStyle(
                      color: AppColors.primary,
                      fontSize: 11,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 8),
          ..._items.map((item) {
            return Column(
              children: [
                const Divider(height: 16),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Veg mark
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Container(
                        width: 14,
                        height: 14,
                        padding: const EdgeInsets.all(2),
                        decoration: BoxDecoration(
                          border: Border.all(color: const Color(0xFF15803D)),
                          borderRadius: BorderRadius.circular(3),
                        ),
                        child: Container(
                          decoration: const BoxDecoration(
                            shape: BoxShape.circle,
                            color: Color(0xFF15803D),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            item.name,
                            style: AppTypography.titleSmall.copyWith(
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          Text(
                            item.options,
                            style: AppTypography.bodySmall.copyWith(
                              color: AppColors.onSurfaceVariant,
                              fontSize: 11,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              Text(
                                '₹${item.totalPrice}',
                                style: AppTypography.titleSmall.copyWith(
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              if (item.quantity > 1) ...[
                                const SizedBox(width: 4),
                                Text(
                                  '(₹${item.unitPrice} each)',
                                  style: AppTypography.bodySmall.copyWith(
                                    color: AppColors.onSurfaceVariant,
                                    fontSize: 11,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    // Stepper pill
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 4, vertical: 2),
                      decoration: BoxDecoration(
                        color: AppColors.surfaceContainerHigh,
                        borderRadius: AppRadius.fullBorder,
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          InkWell(
                            onTap: () => _decrement(item),
                            child: const Padding(
                              padding: EdgeInsets.symmetric(horizontal: 4),
                              child: Icon(Icons.remove_rounded,
                                  size: 16, color: AppColors.primary),
                            ),
                          ),
                          Padding(
                            padding:
                                const EdgeInsets.symmetric(horizontal: 6),
                            child: Text(
                              '${item.quantity}',
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 13,
                              ),
                            ),
                          ),
                          InkWell(
                            onTap: () => _increment(item),
                            child: const Padding(
                              padding: EdgeInsets.symmetric(horizontal: 4),
                              child: Icon(Icons.add_rounded,
                                  size: 16, color: AppColors.primary),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            );
          }),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            height: 40,
            child: OutlinedButton.icon(
              onPressed: () => context.go('/order/menu/${widget.tableId}'),
              icon: const Icon(Icons.add_circle_outline_rounded, size: 18),
              label: const Text('Add more items'),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.primary,
                side: const BorderSide(color: AppColors.outlineVariant),
                shape: const StadiumBorder(),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCookingInstructions() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: const [
              Icon(Icons.restaurant_menu_rounded,
                  size: 18, color: AppColors.primary),
              SizedBox(width: 6),
              Text(
                'Cooking Instructions',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 13,
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: AppColors.surfaceContainerLow,
              borderRadius: AppRadius.mdBorder,
            ),
            child: Row(
              children: [
                const Icon(Icons.notes_rounded,
                    size: 18, color: AppColors.onSurfaceVariant),
                const SizedBox(width: 8),
                Expanded(
                  child: TextField(
                    controller: _cookingInstructionsController,
                    decoration: const InputDecoration(
                      hintText: 'e.g. Keep sandwich crisper, spicy green chutney...',
                      hintStyle: TextStyle(
                        fontSize: 12,
                        color: AppColors.outline,
                      ),
                      border: InputBorder.none,
                      isDense: true,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCouponsSection() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    width: 32,
                    height: 32,
                    decoration: BoxDecoration(
                      color: AppColors.saffronLight,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.loyalty_rounded,
                        size: 18, color: AppColors.saffronDark),
                  ),
                  const SizedBox(width: 8),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Coupons & Perks',
                        style: AppTypography.titleSmall.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      Text(
                        '2 offers applicable',
                        style: AppTypography.bodySmall.copyWith(
                          color: AppColors.onSurfaceVariant,
                          fontSize: 11,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
              TextButton(
                onPressed: () {},
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: const [
                    Text(
                      'View all',
                      style: TextStyle(
                        color: AppColors.primary,
                        fontWeight: FontWeight.bold,
                        fontSize: 12,
                      ),
                    ),
                    Icon(Icons.chevron_right_rounded,
                        size: 16, color: AppColors.primary),
                  ],
                ),
              ),
            ],
          ),
          if (_couponApplied) ...[
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: AppColors.saffronLight.withValues(alpha: 0.6),
                borderRadius: AppRadius.mdBorder,
              ),
              child: Row(
                children: [
                  Container(
                    width: 24,
                    height: 24,
                    decoration: BoxDecoration(
                      color: AppColors.saffronDark,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.check_rounded,
                        size: 14, color: Colors.white),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Text(
                              'COFFEE20',
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 13,
                              ),
                            ),
                            const SizedBox(width: 6),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 6, vertical: 1),
                              decoration: BoxDecoration(
                                color: AppColors.saffronDark,
                                borderRadius: AppRadius.fullBorder,
                              ),
                              child: const Text(
                                'Applied',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 9,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const Text(
                          '₹20 off on your favourite brew',
                          style: TextStyle(
                            color: AppColors.saffronDark,
                            fontSize: 11,
                          ),
                        ),
                      ],
                    ),
                  ),
                  TextButton(
                    onPressed: () => setState(() => _couponApplied = false),
                    child: const Text(
                      'Remove',
                      style: TextStyle(
                        color: AppColors.error,
                        fontWeight: FontWeight.bold,
                        fontSize: 12,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildLoyaltyCoinsBanner() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.saffronLight.withValues(alpha: 0.5),
        borderRadius: AppRadius.cardBorder,
      ),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: AppColors.saffronDark,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.token_rounded,
                size: 20, color: Colors.white),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Text(
                      '+27 Coins',
                      style: TextStyle(
                        fontWeight: FontWeight.bold,
                        color: AppColors.saffronDark,
                        fontSize: 14,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 6, vertical: 1),
                      decoration: BoxDecoration(
                        color: AppColors.saffronDark,
                        borderRadius: AppRadius.fullBorder,
                      ),
                      child: const Text(
                        'BharatPerks',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 9,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  'You will earn 27 loyalty coins right after this order is settled!',
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.saffronDark,
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBillSummary() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLowest,
        borderRadius: AppRadius.cardBorder,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Bill Summary',
            style: AppTypography.titleMedium.copyWith(
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 8),
          _buildBillRow('Item Total', '₹${_itemTotal.toStringAsFixed(2)}'),
          if (_couponApplied)
            _buildBillRow(
              'Coupon Discount (COFFEE20)',
              '-₹${_couponDiscount.toStringAsFixed(2)}',
              isHighlight: true,
            ),
          _buildBillRow('Taxes & GST (5%)', '₹${_gst.toStringAsFixed(2)}'),
          _buildBillRow('Service & Restaurant Handling', 'Free', isFree: true),
          _buildBillRow(
            'Table ${widget.tableId} Dine-in Special',
            '-₹${_dineInDiscount.toStringAsFixed(2)}',
            isHighlight: true,
          ),
          const Divider(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'To Pay',
                    style: AppTypography.titleMedium.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  Text(
                    'Includes all taxes',
                    style: AppTypography.bodySmall.copyWith(
                      color: AppColors.onSurfaceVariant,
                      fontSize: 11,
                    ),
                  ),
                ],
              ),
              Row(
                crossAxisAlignment: CrossAxisAlignment.baseline,
                textBaseline: TextBaseline.alphabetic,
                children: [
                  Text(
                    '₹303.50',
                    style: AppTypography.bodySmall.copyWith(
                      color: AppColors.onSurfaceVariant,
                      decoration: TextDecoration.lineThrough,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(
                    '₹$_grandTotal',
                    style: AppTypography.headlineSmall.copyWith(
                      fontWeight: FontWeight.bold,
                      color: AppColors.primary,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildBillRow(String label, String value,
      {bool isHighlight = false, bool isFree = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2.5),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Flexible(
            child: Text(
              label,
              style: AppTypography.bodySmall.copyWith(
                color: isHighlight
                    ? AppColors.primary
                    : AppColors.onSurfaceVariant,
                fontWeight: isHighlight ? FontWeight.w600 : FontWeight.normal,
              ),
              overflow: TextOverflow.ellipsis,
            ),
          ),
          Text(
            value,
            style: AppTypography.bodySmall.copyWith(
              color: isHighlight
                  ? AppColors.primary
                  : isFree
                      ? AppColors.primary
                      : AppColors.onSurface,
              fontWeight: isHighlight || isFree
                  ? FontWeight.bold
                  : FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPaymentTermsNote() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.sm),
      decoration: BoxDecoration(
        color: AppColors.surfaceContainerLow,
        borderRadius: AppRadius.cardBorder,
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.storefront_rounded,
              size: 20, color: AppColors.primary),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Payment on your terms',
                  style: AppTypography.labelMedium.copyWith(
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'Pay at the counter after your meal or when served. UPI, Cash, Card, or BharatPerks coins are happily accepted.',
                  style: AppTypography.bodySmall.copyWith(
                    color: AppColors.onSurfaceVariant,
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStickyCheckoutBar() {
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
      decoration: BoxDecoration(
        color: AppColors.surface.withValues(alpha: 0.95),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.08),
            blurRadius: 10,
            offset: const Offset(0, -2),
          ),
        ],
      ),
      child: Row(
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'Total Amount',
                style: AppTypography.labelSmall.copyWith(
                  color: AppColors.onSurfaceVariant,
                ),
              ),
              Row(
                children: [
                  Text(
                    '₹$_grandTotal',
                    style: AppTypography.titleLarge.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 6, vertical: 1),
                    decoration: BoxDecoration(
                      color: AppColors.primaryContainer.withValues(alpha: 0.15),
                      borderRadius: AppRadius.fullBorder,
                    ),
                    child: Text(
                      'Saved ₹33.50',
                      style: AppTypography.labelSmall.copyWith(
                        color: AppColors.primary,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(width: 16),
          Expanded(
            child: SizedBox(
              height: 48,
              child: FilledButton(
                onPressed: _submissionState == _SubmissionState.submitting ? null : _handlePlaceOrder,
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.primary,
                  foregroundColor: Colors.white,
                  shape: const StadiumBorder(),
                ),
                child: _submissionState == _SubmissionState.submitting
                    ? const SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Row(
                            children: [
                              Text(
                                _submissionState == _SubmissionState.pendingConfirmation
                                    ? 'Check confirmation'
                                    : _submissionState == _SubmissionState.failed
                                        ? 'Retry order'
                                        : 'Place Order',
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 14,
                                ),
                              ),
                              const SizedBox(width: 4),
                              const Icon(Icons.arrow_forward_rounded, size: 16),
                            ],
                          ),
                          Text(
                            '₹$_grandTotal',
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 14,
                            ),
                          ),
                        ],
                      ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
