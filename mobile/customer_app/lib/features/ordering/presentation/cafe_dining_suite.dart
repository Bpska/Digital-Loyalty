import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'dart:async';
import 'package:dio/dio.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/features/ordering/presentation/table_menu_ordering_screen.dart';

/// CafeDiningSuite: Full interactive Cafe & Dining experience
/// - Table QR Scanner & Dine-in seat detection
/// - Opens the dedicated table menu and checkout after table selection
class CafeDiningSuite extends ConsumerStatefulWidget {
  final String businessId;
  final String? branchId;
  final String businessName;
  final String? branchName;
  final String? address;
  final String? phone;
  final Widget? reviewSection;

  const CafeDiningSuite({
    super.key,
    required this.businessId,
    this.branchId,
    required this.businessName,
    this.branchName,
    this.address,
    this.phone,
    this.reviewSection,
  });

  @override
  ConsumerState<CafeDiningSuite> createState() => _CafeDiningSuiteState();
}

class _CafeDiningSuiteState extends ConsumerState<CafeDiningSuite> {
  Future<Map<String, dynamic>>? _menuFuture;
  CancelToken? _cancelToken;

  @override
  void initState() {
    super.initState();
    _loadMenu();
  }

  @override
  void didUpdateWidget(covariant CafeDiningSuite oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.businessId != widget.businessId ||
        oldWidget.branchId != widget.branchId) {
      _loadMenu();
    }
  }

  @override
  void dispose() {
    _cancelToken?.cancel();
    super.dispose();
  }

  void _loadMenu() {
    _cancelToken?.cancel();
    _cancelToken = CancelToken();
    final api = ref.read(diningApiProvider);

    _menuFuture = api.dio
        .get<Map<String, dynamic>>(
          '/customer/dining/businesses/${widget.businessId}/menu',
          queryParameters: {
            if (widget.branchId != null) 'branchId': widget.branchId,
          },
          cancelToken: _cancelToken,
        )
        .then((res) => res.data ?? <String, dynamic>{});
  }

  void _openMenu({required bool order, String? branchId}) {
    TableMenuOrderingScreen.open(
      context,
      ref,
      businessId: widget.businessId,
      branchId: widget.branchId ?? branchId,
      businessName: widget.businessName,
      order: order,
    );
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Map<String, dynamic>>(
      future: _menuFuture,
      builder: (context, snapshot) {
        final data = snapshot.data ?? <String, dynamic>{};
        final items =
            ((data['items'] as List?)?.whereType<Map>() ?? const <Map>[])
                .toList();
        final branchId = data['branchId']?.toString();
        final recommendedItems = items.take(20).toList();
        final menuPreviewItems = items.take(5).toList();

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (snapshot.connectionState == ConnectionState.waiting)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 24),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (snapshot.hasError)
              const Text('Could not load the menu. Try opening it again.')
            else if (items.isEmpty)
              const Text('No menu items available yet.')
            else ...[
              // 1. Recommended Items (up to 20 side-scrolling photos)
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Recommended',
                    style: HeyLaneType.title2(color: context.heyLane.text),
                  ),
                  Text(
                    '${recommendedItems.length} items',
                    style: HeyLaneType.caption(color: context.heyLane.muted),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              SizedBox(
                height: 168,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  itemCount: recommendedItems.length,
                  itemBuilder: (context, idx) {
                    final item = recommendedItems[idx];
                    final imgUrl =
                        (item['imageUrl'] ?? item['image'] ?? item['photoUrl'] ?? '')
                            .toString()
                            .trim();
                    final name = item['name']?.toString() ?? '';
                    final price = item['price'];
                    return GestureDetector(
                      onTap: () => _openMenu(order: false, branchId: branchId),
                      child: Container(
                        width: 132,
                        margin: EdgeInsets.only(
                          right: idx == recommendedItems.length - 1 ? 0 : 12,
                        ),
                        decoration: BoxDecoration(
                          color: context.heyLane.surface,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: context.heyLane.border),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: imgUrl.isNotEmpty
                                  ? HeyLaneNetworkImage(
                                      url: imgUrl,
                                      width: double.infinity,
                                      fit: BoxFit.cover,
                                    )
                                  : Container(
                                      width: double.infinity,
                                      color: context.heyLane.surfaceMuted,
                                      alignment: Alignment.center,
                                      child: Icon(
                                        Icons.restaurant_menu_rounded,
                                        size: 26,
                                        color: context.heyLane.muted,
                                      ),
                                    ),
                            ),
                            Padding(
                              padding: const EdgeInsets.fromLTRB(9, 7, 9, 8),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: HeyLaneType.caption(color: context.heyLane.text)
                                        .copyWith(fontWeight: FontWeight.w700),
                                  ),
                                  if (price is num) ...[
                                    const SizedBox(height: 2),
                                    Text(
                                      '₹${price.toStringAsFixed(0)}',
                                      style: HeyLaneType.caption(color: HeyLaneColors.emerald)
                                          .copyWith(fontWeight: FontWeight.w700),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
              const SizedBox(height: 24),

              // 2. Menu (5 items side-by-side + 2 bottom buttons)
              Text('Menu', style: HeyLaneType.title2(color: context.heyLane.text)),
              const SizedBox(height: 12),
              SizedBox(
                height: 158,
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  itemCount: menuPreviewItems.length,
                  itemBuilder: (context, idx) {
                    final item = menuPreviewItems[idx];
                    final imgUrl =
                        (item['imageUrl'] ?? item['image'] ?? item['photoUrl'] ?? '')
                            .toString()
                            .trim();
                    final name = item['name']?.toString() ?? '';
                    final cat = item['categoryName']?.toString() ?? '';
                    final price = item['price'];
                    return GestureDetector(
                      onTap: () => _openMenu(order: false, branchId: branchId),
                      child: Container(
                        width: 146,
                        margin: EdgeInsets.only(
                          right: idx == menuPreviewItems.length - 1 ? 0 : 12,
                        ),
                        decoration: BoxDecoration(
                          color: context.heyLane.surface,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: context.heyLane.border),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: imgUrl.isNotEmpty
                                  ? HeyLaneNetworkImage(
                                      url: imgUrl,
                                      width: double.infinity,
                                      fit: BoxFit.cover,
                                    )
                                  : Container(
                                      width: double.infinity,
                                      color: context.heyLane.surfaceMuted,
                                      alignment: Alignment.center,
                                      child: Icon(
                                        Icons.restaurant_menu_rounded,
                                        size: 26,
                                        color: context.heyLane.muted,
                                      ),
                                    ),
                            ),
                            Padding(
                              padding: const EdgeInsets.fromLTRB(10, 7, 10, 9),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: HeyLaneType.label(color: context.heyLane.text),
                                  ),
                                  const SizedBox(height: 2),
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          cat,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: HeyLaneType.caption(color: context.heyLane.muted),
                                        ),
                                      ),
                                      if (price is num)
                                        Text(
                                          '₹${price.toStringAsFixed(0)}',
                                          style: HeyLaneType.label(color: HeyLaneColors.emerald),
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
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: SizedBox(
                      height: 50,
                      child: OutlinedButton(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: context.heyLane.text,
                          side: BorderSide(color: context.heyLane.border),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        onPressed: () => _openMenu(order: false, branchId: branchId),
                        child: const Text(
                          'View All Menu',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: SizedBox(
                      height: 50,
                      child: FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: HeyLaneColors.emerald,
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        onPressed: () => _openMenu(order: true, branchId: branchId),
                        child: const Text(
                          'Order',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
            const SizedBox(height: 24),
            if (widget.reviewSection != null) widget.reviewSection!,
            const SizedBox(height: 24),
          ],
        );
      },
    );
  }
}
