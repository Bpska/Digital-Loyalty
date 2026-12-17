import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/switch_compare/domain/switch_models.dart';
import 'package:scanloyal_customer/features/switch_compare/presentation/product_switch_widgets.dart';
import 'package:scanloyal_customer/features/switch_compare/presentation/switch_providers.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

/// Paginated "Explore all Switch items" grid filtered by category (or "all").
class SwitchCategoryItemsScreen extends ConsumerStatefulWidget {
  final String categoryId;
  final String categoryTitle;
  final void Function(String itemId, String? variantId)? onAddToCart;

  const SwitchCategoryItemsScreen({
    super.key,
    required this.categoryId,
    required this.categoryTitle,
    this.onAddToCart,
  });

  @override
  ConsumerState<SwitchCategoryItemsScreen> createState() => _SwitchCategoryItemsScreenState();
}

class _SwitchCategoryItemsScreenState extends ConsumerState<SwitchCategoryItemsScreen> {
  int _page = 1;

  @override
  Widget build(BuildContext context) {
    final effectiveCat = widget.categoryId.trim().isEmpty ? 'all' : widget.categoryId.trim();
    final pageAsync = ref.watch(categorySwitchItemsProvider((categoryId: effectiveCat, page: _page)));

    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: HeyLaneColors.night,
        foregroundColor: Colors.white,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Explore Switch Items', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17)),
            Text(
              widget.categoryTitle,
              style: const TextStyle(color: Colors.white70, fontSize: 12),
            ),
          ],
        ),
      ),
      body: pageAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: HeyLaneColors.emerald)),
        error: (_, __) => Center(
          child: ElevatedButton(
            onPressed: () => ref.invalidate(categorySwitchItemsProvider((categoryId: effectiveCat, page: _page))),
            child: const Text('Retry'),
          ),
        ),
        data: (data) {
          if (data.items.isEmpty) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.auto_awesome_rounded, size: 42, color: context.heyLane.muted),
                    const SizedBox(height: 12),
                    Text('No approved Switch items yet', style: HeyLaneType.title3(color: context.heyLane.text)),
                    const SizedBox(height: 6),
                    Text(
                      'Check back soon for curated Switch comparisons in ${widget.categoryTitle}.',
                      textAlign: TextAlign.center,
                      style: HeyLaneType.body(color: context.heyLane.muted),
                    ),
                  ],
                ),
              ),
            );
          }

          return Column(
            children: [
              Expanded(
                child: GridView.builder(
                  padding: const EdgeInsets.all(16),
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    mainAxisSpacing: 12,
                    crossAxisSpacing: 12,
                    childAspectRatio: 0.76,
                  ),
                  itemCount: data.items.length,
                  itemBuilder: (ctx, idx) {
                    final item = data.items[idx];
                    return GestureDetector(
                      onTap: () {
                        Navigator.of(context).push(
                          MaterialPageRoute<void>(
                            builder: (_) => ProductSwitchDetailScreen(
                              initialProductId: item.id,
                              initialFallbackProduct: SwitchProduct(
                                id: item.id,
                                businessId: item.businessId,
                                businessName: item.businessName,
                                categoryId: item.categoryId,
                                categoryName: item.categoryName,
                                name: item.name,
                                description: '',
                                thumbUrl: item.thumbUrl,
                                galleryImages: item.thumbUrl.isNotEmpty ? [item.thumbUrl] : const [],
                                price: item.price,
                                mrp: item.mrp,
                                unit: item.unit,
                              ),
                              onAddToCart: widget.onAddToCart,
                            ),
                          ),
                        );
                      },
                      child: Container(
                        decoration: BoxDecoration(
                          color: context.heyLane.surface,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(color: context.heyLane.border),
                        ),
                        clipBehavior: Clip.antiAlias,
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: SizedBox(
                                width: double.infinity,
                                child: HeyLaneNetworkImage(
                                  url: item.thumbUrl,
                                  fit: BoxFit.cover,
                                  fallbackIcon: HeyLaneIconName.catCafe,
                                ),
                              ),
                            ),
                            Padding(
                              padding: const EdgeInsets.all(10),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (item.switchHeadline.isNotEmpty)
                                    Text(
                                      item.switchHeadline,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(
                                        color: context.heyLane.accent,
                                        fontSize: 10,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                  const SizedBox(height: 2),
                                  Text(
                                    item.name,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: HeyLaneType.label(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w800),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    item.businessName,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: HeyLaneType.caption(color: context.heyLane.muted),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    '₹${item.price.toStringAsFixed(0)} / ${item.unit}',
                                    style: HeyLaneType.caption(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.w800),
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
              if (data.totalPages > 1)
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      OutlinedButton(
                        onPressed: _page > 1 ? () => setState(() => _page -= 1) : null,
                        child: const Text('Previous'),
                      ),
                      Text('Page $_page of ${data.totalPages}', style: HeyLaneType.caption(color: context.heyLane.muted)),
                      OutlinedButton(
                        onPressed: _page < data.totalPages ? () => setState(() => _page += 1) : null,
                        child: const Text('Next'),
                      ),
                    ],
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}
