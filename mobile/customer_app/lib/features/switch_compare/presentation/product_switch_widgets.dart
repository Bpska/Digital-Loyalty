import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/features/ordering/presentation/menu_nutrition_section.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/switch_compare/domain/switch_models.dart';
import 'package:scanloyal_customer/features/switch_compare/presentation/switch_analytics.dart';
import 'package:scanloyal_customer/features/switch_compare/presentation/switch_category_items_screen.dart';
import 'package:scanloyal_customer/features/switch_compare/presentation/switch_providers.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

/// Two-column Switch comparison card rendered as slide 0 of ProductHeroCarousel.
class SwitchCompareCard extends StatelessWidget {
  final SwitchProduct product;
  final SwitchStory story;

  const SwitchCompareCard({
    super.key,
    required this.product,
    required this.story,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.all(14),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: context.heyLane.border),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Headline
          Column(
            children: [
              Text(
                'SWITCH STORY',
                style: TextStyle(
                  color: context.heyLane.accent,
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.4,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                story.headline.isNotEmpty ? story.headline : 'TO A BETTER ALTERNATIVE',
                textAlign: TextAlign.center,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: HeyLaneType.title3(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w900),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Generic Before Swatch -> Arrow -> Real Product Photo
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 68,
                height: 68,
                decoration: BoxDecoration(
                  color: const Color(0xFFE5E7EB),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFD1D5DB)),
                ),
                child: const Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      'BEFORE',
                      style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: Color(0xFF4B5563)),
                    ),
                    SizedBox(height: 2),
                    Text(
                      'Regular',
                      style: TextStyle(fontSize: 9.5, color: Color(0xFF6B7280)),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 14),
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: HeyLaneColors.emerald.withValues(alpha: 0.12),
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.arrow_forward_rounded, size: 18, color: HeyLaneColors.emerald),
              ),
              const SizedBox(width: 14),
              Container(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: HeyLaneColors.emerald.withValues(alpha: 0.45), width: 2),
                ),
                child: HeyLaneNetworkImage(
                  url: product.thumbUrl,
                  width: 68,
                  height: 68,
                  borderRadius: BorderRadius.circular(12),
                  fallbackIcon: HeyLaneIconName.catCafe,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Two Bullet Columns: Cons vs Pros with Accessibility Semantics
          Expanded(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(
                  child: Semantics(
                    container: true,
                    label: 'What it has today: ${story.cons.join(', ')}',
                    child: Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF3F4F6),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFE5E7EB)),
                      ),
                      child: SingleChildScrollView(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'WHAT IT HAS TODAY',
                              style: TextStyle(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w800,
                                color: Color(0xFF4B5563),
                                letterSpacing: 0.6,
                              ),
                            ),
                            const SizedBox(height: 6),
                            ...story.cons.map(
                              (c) => Padding(
                                padding: const EdgeInsets.only(bottom: 4),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    const Text('✕ ', style: TextStyle(color: Color(0xFFDC2626), fontSize: 11, fontWeight: FontWeight.w800)),
                                    Expanded(
                                      child: Text(
                                        c,
                                        style: const TextStyle(fontSize: 11.5, color: Color(0xFF1F2937), height: 1.25),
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
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Semantics(
                    container: true,
                    label: 'Why switch: ${story.pros.join(', ')}',
                    child: Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: const Color(0xFFECFDF5),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFA7F3D0)),
                      ),
                      child: SingleChildScrollView(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'WHY SWITCH',
                              style: TextStyle(
                                fontSize: 9.5,
                                fontWeight: FontWeight.w800,
                                color: context.heyLane.accent,
                                letterSpacing: 0.6,
                              ),
                            ),
                            const SizedBox(height: 6),
                            ...story.pros.map(
                              (p) => Padding(
                                padding: const EdgeInsets.only(bottom: 4),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text('✓ ', style: TextStyle(color: context.heyLane.accent, fontSize: 11, fontWeight: FontWeight.w800)),
                                    Expanded(
                                      child: Text(
                                        p,
                                        style: const TextStyle(fontSize: 11.5, color: Color(0xFF064E3B), fontWeight: FontWeight.w600, height: 1.25),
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
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Hero carousel: slide 0 is SwitchCompareCard when switchStory != null, followed by gallery images.
class ProductHeroCarousel extends StatefulWidget {
  final SwitchProduct product;
  final SwitchStory? switchStory;

  const ProductHeroCarousel({
    super.key,
    required this.product,
    this.switchStory,
  });

  @override
  State<ProductHeroCarousel> createState() => _ProductHeroCarouselState();
}

class _ProductHeroCarouselState extends State<ProductHeroCarousel> {
  final PageController _controller = PageController();
  int _index = 0;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final gallery = widget.product.galleryImages.isNotEmpty
        ? widget.product.galleryImages
        : (widget.product.thumbUrl.isNotEmpty ? [widget.product.thumbUrl] : <String>['']);
    final hasStory = widget.switchStory != null;
    final totalSlides = (hasStory ? 1 : 0) + gallery.length;

    return SizedBox(
      height: 340,
      child: Stack(
        children: [
          PageView.builder(
            controller: _controller,
            itemCount: totalSlides,
            onPageChanged: (i) => setState(() => _index = i),
            itemBuilder: (ctx, i) {
              if (hasStory && i == 0) {
                return SwitchCompareCard(product: widget.product, story: widget.switchStory!);
              }
              final imgIdx = hasStory ? i - 1 : i;
              final imgUrl = gallery[imgIdx];
              return Padding(
                padding: const EdgeInsets.all(14),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(22),
                  child: HeyLaneNetworkImage(
                    url: imgUrl,
                    fit: BoxFit.cover,
                    fallbackIcon: HeyLaneIconName.catCafe,
                  ),
                ),
              );
            },
          ),
          if (totalSlides > 1)
            Positioned(
              left: 0,
              right: 0,
              bottom: 22,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(
                  totalSlides,
                  (i) => AnimatedContainer(
                    duration: const Duration(milliseconds: 180),
                    margin: const EdgeInsets.symmetric(horizontal: 3),
                    width: _index == i ? 18 : 7,
                    height: 7,
                    decoration: BoxDecoration(
                      color: _index == i ? HeyLaneColors.emerald : context.heyLane.subtle.withValues(alpha: 0.4),
                      borderRadius: BorderRadius.circular(99),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// Ribbon banner placed beneath the carousel to browse all Switch items in this category.
class SwitchRibbonBanner extends StatelessWidget {
  final String categoryName;
  final VoidCallback onExploreAll;

  const SwitchRibbonBanner({
    super.key,
    required this.categoryName,
    required this.onExploreAll,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: InkWell(
        onTap: onExploreAll,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
          decoration: BoxDecoration(
            color: const Color(0xFFECFDF5),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0xFFA7F3D0)),
          ),
          child: Row(
            children: [
              const Icon(Icons.auto_awesome_rounded, size: 18, color: HeyLaneColors.emerald),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Explore all Switch items in $categoryName',
                  style: HeyLaneType.caption(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.w800),
                ),
              ),
              const Icon(Icons.arrow_forward_ios_rounded, size: 14, color: HeyLaneColors.emerald),
            ],
          ),
        ),
      ),
    );
  }
}

/// Persistent bottom thumbnail dock (Stories-style tray). Hidden completely when alternatives is empty.
class ProductSwitchDock extends StatelessWidget {
  final List<SwitchAlternative> alternatives;
  final String activeProductId;
  final ValueChanged<SwitchAlternative> onSelect;

  const ProductSwitchDock({
    super.key,
    required this.alternatives,
    required this.activeProductId,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    if (alternatives.isEmpty) {
      return const SizedBox.shrink();
    }

    return Container(
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        border: Border(top: BorderSide(color: context.heyLane.border)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 10,
            offset: const Offset(0, -3),
          ),
        ],
      ),
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Switch between ${alternatives.length} ${alternatives.length == 1 ? 'alternative' : 'alternatives'}',
            style: HeyLaneType.caption(color: context.heyLane.muted).copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          SizedBox(
            height: 76,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: alternatives.length,
              separatorBuilder: (_, __) => const SizedBox(width: 10),
              itemBuilder: (ctx, idx) {
                final alt = alternatives[idx];
                final isSelected = alt.id == activeProductId;
                return Semantics(
                  button: true,
                  excludeSemantics: true,
                  label: 'Alternative product: ${alt.name}, price ₹${alt.price.toStringAsFixed(0)}',
                  child: GestureDetector(
                    onTap: () => onSelect(alt),
                    child: AnimatedScale(
                      scale: isSelected ? 1.06 : 0.96,
                      duration: const Duration(milliseconds: 200),
                      curve: Curves.easeOutBack,
                      child: Column(
                        children: [
                          AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            padding: const EdgeInsets.all(2.5),
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(15),
                              border: Border.all(
                                color: isSelected ? HeyLaneColors.emerald : context.heyLane.border,
                                width: isSelected ? 2.5 : 1,
                              ),
                              boxShadow: isSelected
                                  ? [
                                      BoxShadow(
                                        color: HeyLaneColors.emerald.withValues(alpha: 0.28),
                                        blurRadius: 8,
                                        offset: const Offset(0, 2),
                                      ),
                                    ]
                                  : null,
                            ),
                            child: HeyLaneNetworkImage(
                              url: alt.thumbUrl,
                              width: 48,
                              height: 48,
                              borderRadius: BorderRadius.circular(11),
                              fallbackIcon: HeyLaneIconName.catCafe,
                            ),
                          ),
                          const SizedBox(height: 4),
                          SizedBox(
                            width: 58,
                            child: Text(
                              alt.name,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                                color: isSelected ? context.heyLane.accent : context.heyLane.secondaryText,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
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

/// Full Product Detail screen integrating ProductHeroCarousel, SwitchRibbonBanner, and ProductSwitchDock.
class ProductSwitchDetailScreen extends ConsumerStatefulWidget {
  final String initialProductId;
  final SwitchProduct? initialFallbackProduct;
  final void Function(String productId, String? variantId)? onAddToCart;

  const ProductSwitchDetailScreen({
    super.key,
    required this.initialProductId,
    this.initialFallbackProduct,
    this.onAddToCart,
  });

  @override
  ConsumerState<ProductSwitchDetailScreen> createState() => _ProductSwitchDetailScreenState();
}

class _ProductSwitchDetailScreenState extends ConsumerState<ProductSwitchDetailScreen> {
  late String _activeProductId;
  SwitchProduct? _activeFallback;
  String? _lastLoggedCardProductId;

  @override
  void initState() {
    super.initState();
    _activeProductId = widget.initialProductId;
    _activeFallback = widget.initialFallbackProduct;
  }

  @override
  Widget build(BuildContext context) {
    final switchAsync = ref.watch(
      productSwitchProvider((productId: _activeProductId, fallback: _activeFallback)),
    );

    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: context.heyLane.background,
        foregroundColor: context.heyLane.text,
        elevation: 0,
        title: Text(
          switchAsync.asData?.value.product.name ?? _activeFallback?.name ?? 'Product Details',
          style: HeyLaneType.title3(color: context.heyLane.text).copyWith(fontWeight: FontWeight.w800),
        ),
      ),
      body: switchAsync.when(
        loading: () => _buildLoadingSkeleton(),
        error: (_, __) => _buildErrorState(),
        data: (data) {
          if (data.switchStory != null && _lastLoggedCardProductId != data.product.id) {
            _lastLoggedCardProductId = data.product.id;
            WidgetsBinding.instance.addPostFrameCallback((_) {
              SwitchAnalytics.trackCardViewed(
                productId: data.product.id,
                businessId: data.product.businessId,
              );
            });
          }

          return Column(
            children: [
              Expanded(
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 280),
                  switchInCurve: Curves.easeOutCubic,
                  switchOutCurve: Curves.easeInCubic,
                  transitionBuilder: (child, animation) {
                    return FadeTransition(
                      opacity: animation,
                      child: SlideTransition(
                        position: Tween<Offset>(
                          begin: const Offset(0.06, 0),
                          end: Offset.zero,
                        ).animate(animation),
                        child: child,
                      ),
                    );
                  },
                  child: SingleChildScrollView(
                    key: ValueKey(data.product.id),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        ProductHeroCarousel(
                          key: ValueKey('carousel_${data.product.id}'),
                          product: data.product,
                          switchStory: data.switchStory,
                        ),
                      if (data.switchStory != null) ...[
                        SwitchRibbonBanner(
                          categoryName: data.product.categoryName,
                          onExploreAll: () {
                            Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => SwitchCategoryItemsScreen(
                                  categoryId: data.product.categoryId ?? 'all',
                                  categoryTitle: data.product.categoryName,
                                  onAddToCart: widget.onAddToCart,
                                ),
                              ),
                            );
                          },
                        ),
                        const SizedBox(height: 16),
                      ],
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 18),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            if (data.product.businessName.isNotEmpty)
                              Text(
                                data.product.businessName,
                                style: HeyLaneType.caption(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.w700),
                              ),
                            const SizedBox(height: 4),
                            Text(
                              data.product.name,
                              style: HeyLaneType.title1(color: context.heyLane.text),
                            ),
                            const SizedBox(height: 6),
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.baseline,
                              textBaseline: TextBaseline.alphabetic,
                              children: [
                                Text(
                                  '₹${data.product.price.toStringAsFixed(0)}',
                                  style: HeyLaneType.title1(color: context.heyLane.accent).copyWith(fontWeight: FontWeight.w900),
                                ),
                                if (data.product.mrp > data.product.price) ...[
                                  const SizedBox(width: 8),
                                  Text(
                                    '₹${data.product.mrp.toStringAsFixed(0)}',
                                    style: HeyLaneType.body(color: context.heyLane.muted).copyWith(
                                      decoration: TextDecoration.lineThrough,
                                    ),
                                  ),
                                ],
                                const SizedBox(width: 6),
                                Text(
                                  '/ ${data.product.unit}',
                                  style: HeyLaneType.caption(color: context.heyLane.muted),
                                ),
                              ],
                            ),
                            if (data.product.description.isNotEmpty) ...[
                              const SizedBox(height: 12),
                              Text(
                                data.product.description,
                                style: HeyLaneType.body(color: context.heyLane.secondaryText),
                              ),
                            ],
                            MenuNutritionSection(nutrition: data.product.nutrition, servingSize: data.product.servingSize),
                            const SizedBox(height: 24),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                ),
              ),

              // Bottom Switch Dock (only shown when alternatives is non-empty)
              ProductSwitchDock(
                alternatives: data.alternatives,
                activeProductId: data.product.id,
                onSelect: (alt) {
                  SwitchAnalytics.trackDockItemTapped(
                    productId: data.product.id,
                    businessId: data.product.businessId,
                    alternativeProductId: alt.id,
                  );
                  setState(() {
                    _activeProductId = alt.id;
                    _activeFallback = SwitchProduct(
                      id: alt.id,
                      businessId: data.product.businessId,
                      businessName: data.product.businessName,
                      categoryId: data.product.categoryId,
                      categoryName: data.product.categoryName,
                      name: alt.name,
                      description: '',
                      thumbUrl: alt.thumbUrl,
                      galleryImages: alt.thumbUrl.isNotEmpty ? [alt.thumbUrl] : const [],
                      price: alt.price,
                      mrp: alt.mrp,
                      unit: alt.unit,
                    );
                  });
                },
              ),

              // Add to Cart Action Bar
              SafeArea(
                top: false,
                child: Container(
                  color: context.heyLane.surface,
                  padding: const EdgeInsets.fromLTRB(18, 10, 18, 14),
                  child: SizedBox(
                    width: double.infinity,
                    height: 50,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: HeyLaneColors.emerald,
                        foregroundColor: Colors.white,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                      ),
                      onPressed: () {
                        SwitchAnalytics.trackAddToCart(
                          productId: data.product.id,
                          businessId: data.product.businessId,
                        );
                        widget.onAddToCart?.call(data.product.id, null);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            backgroundColor: HeyLaneColors.emerald,
                            content: Text('Added ${data.product.name} to cart'),
                          ),
                        );
                        if (widget.onAddToCart != null) {
                          Navigator.of(context).pop();
                        }
                      },
                      child: Text(
                        'Add to Cart · ₹${data.product.price.toStringAsFixed(0)}',
                        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildLoadingSkeleton() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            height: 310,
            decoration: BoxDecoration(
              color: context.heyLane.surfaceMuted,
              borderRadius: BorderRadius.circular(22),
            ),
          ),
          const SizedBox(height: 16),
          Container(
            height: 24,
            width: 220,
            decoration: BoxDecoration(
              color: context.heyLane.surfaceMuted,
              borderRadius: BorderRadius.circular(8),
            ),
          ),
          const SizedBox(height: 10),
          Container(
            height: 18,
            width: 120,
            decoration: BoxDecoration(
              color: context.heyLane.surfaceMuted,
              borderRadius: BorderRadius.circular(8),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildErrorState() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.error_outline_rounded, size: 40, color: context.heyLane.muted),
            const SizedBox(height: 10),
            Text('Could not load product comparison', style: HeyLaneType.title3(color: context.heyLane.text)),
            const SizedBox(height: 12),
            ElevatedButton(
              onPressed: () => ref.invalidate(
                productSwitchProvider((productId: _activeProductId, fallback: _activeFallback)),
              ),
              child: const Text('Try Again'),
            ),
          ],
        ),
      ),
    );
  }
}
