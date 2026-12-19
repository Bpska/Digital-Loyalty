import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/features/chat/chat_providers.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

/// Full product inventory screen for Grocery / Kirana stores with search and category chips.
class GroceryProductsScreen extends StatefulWidget {
  final String businessId;
  final String businessName;
  final List<Map<String, dynamic>> initialProducts;

  const GroceryProductsScreen({
    super.key,
    required this.businessId,
    required this.businessName,
    this.initialProducts = const [],
  });

  @override
  State<GroceryProductsScreen> createState() => _GroceryProductsScreenState();
}

class _GroceryProductsScreenState extends State<GroceryProductsScreen> {
  final TextEditingController _searchCtrl = TextEditingController();
  late List<Map<String, dynamic>> _products;
  bool _loading = false;
  String _query = '';
  String _selectedCategory = 'All';

  @override
  void initState() {
    super.initState();
    _products = List<Map<String, dynamic>>.from(widget.initialProducts);
    if (_products.isEmpty) {
      _loadProducts();
    }
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadProducts() async {
    if (widget.businessId.isEmpty) return;
    setState(() => _loading = true);
    try {
      final res = await LaneChatApiClient.request(
        'GET',
        '/customer/kirana/products',
        queryParameters: {'businessId': widget.businessId},
      );
      if (mounted && res.data is List) {
        setState(() {
          _products = (res.data as List)
              .whereType<Map>()
              .map((e) => Map<String, dynamic>.from(e))
              .toList();
          _loading = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final categories = <String>{'All'};
    for (final p in _products) {
      final cat = (p['category'] ?? '').toString().trim();
      if (cat.isNotEmpty) categories.add(cat);
    }

    final filtered = _products.where((p) {
      if (_selectedCategory != 'All') {
        final cat = (p['category'] ?? '').toString().trim();
        if (cat != _selectedCategory) return false;
      }
      if (_query.isNotEmpty) {
        final text =
            '${p['name'] ?? ''} ${p['brand'] ?? ''} ${p['category'] ?? ''}'
                .toLowerCase();
        if (!text.contains(_query)) return false;
      }
      return true;
    }).toList();

    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: context.heyLane.background,
        elevation: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              context.tr('All Products'),
              style: HeyLaneType.title2(color: context.heyLane.text),
            ),
            Text(
              widget.businessName,
              style: HeyLaneType.caption(color: context.heyLane.muted),
            ),
          ],
        ),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(
              HeyLaneSpacing.screenMargin,
              8,
              HeyLaneSpacing.screenMargin,
              10,
            ),
            child: TextField(
              controller: _searchCtrl,
              onChanged: (v) => setState(() => _query = v.trim().toLowerCase()),
              decoration: InputDecoration(
                hintText: context.tr('Search groceries, staples, snacks...'),
                prefixIcon: Icon(
                  Icons.search_rounded,
                  color: context.heyLane.muted,
                ),
                suffixIcon: _query.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.close_rounded, size: 18),
                        onPressed: () {
                          _searchCtrl.clear();
                          setState(() => _query = '');
                        },
                      )
                    : null,
                filled: true,
                fillColor: context.heyLane.surface,
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 12,
                ),
                border: OutlineInputBorder(
                  borderRadius: HeyLaneRadius.borderM,
                  borderSide: BorderSide(color: context.heyLane.border),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: HeyLaneRadius.borderM,
                  borderSide: BorderSide(color: context.heyLane.border),
                ),
              ),
            ),
          ),
          if (categories.length > 1)
            SizedBox(
              height: 40,
              child: ListView.separated(
                padding: const EdgeInsets.symmetric(
                  horizontal: HeyLaneSpacing.screenMargin,
                ),
                scrollDirection: Axis.horizontal,
                itemCount: categories.length,
                separatorBuilder: (_, _) => const SizedBox(width: 8),
                itemBuilder: (_, idx) {
                  final cat = categories.elementAt(idx);
                  final selected = _selectedCategory == cat;
                  return ChoiceChip(
                    label: Text(cat == 'All' ? context.tr('All') : cat),
                    selected: selected,
                    onSelected: (_) => setState(() => _selectedCategory = cat),
                  );
                },
              ),
            ),
          const SizedBox(height: 8),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : filtered.isEmpty
                ? Center(
                    child: Text(
                      context.tr('No matching products found'),
                      style: HeyLaneType.body(color: context.heyLane.muted),
                    ),
                  )
                : ResponsiveContent(
                    child: LayoutBuilder(
                      builder: (context, constraints) {
                        final scaler = MediaQuery.textScalerOf(context);
                        final columns = ResponsiveLayout.columns(
                          constraints.deflate(
                            const EdgeInsets.symmetric(horizontal: 20),
                          ),
                          minItemWidth: scaler.scale(14) > 21 ? 175 : 126,
                          gap: 12,
                          maxColumns: 4,
                        );
                        return GridView.builder(
                          padding: const EdgeInsets.fromLTRB(
                            HeyLaneSpacing.screenMargin,
                            8,
                            HeyLaneSpacing.screenMargin,
                            32,
                          ),
                          gridDelegate:
                              SliverGridDelegateWithFixedCrossAxisCount(
                                crossAxisCount: columns,
                                mainAxisSpacing: 12,
                                crossAxisSpacing: 12,
                                mainAxisExtent: 108 + scaler.scale(92),
                              ),
                          itemCount: filtered.length,
                          itemBuilder: (_, idx) =>
                              GroceryProductCard(product: filtered[idx]),
                        );
                      },
                    ),
                  ),
          ),
        ],
      ),
    );
  }
}

/// Reusable grocery product card with price, unit/packSize, image/fallback, and stock badge.
class GroceryProductCard extends StatelessWidget {
  final Map<String, dynamic> product;

  const GroceryProductCard({super.key, required this.product});

  @override
  Widget build(BuildContext context) {
    final name = (product['name'] ?? '').toString().trim();
    final category = (product['category'] ?? '').toString().trim();
    final packSize = (product['packSize'] ?? product['unit'] ?? '')
        .toString()
        .trim();
    final sellingPrice =
        (product['sellingPrice'] as num?)?.toDouble() ??
        (product['mrp'] as num?)?.toDouble() ??
        0;
    final mrp = (product['mrp'] as num?)?.toDouble() ?? sellingPrice;
    final stockVal = product['stock'];
    final inStock =
        product['inStock'] == true ||
        (product['inStock'] == null &&
            (stockVal == null || ((stockVal as num?)?.toDouble() ?? 1) > 0));
    final imageUrl = (product['imageUrl'] ?? product['image'] ?? '')
        .toString()
        .trim();

    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: HeyLaneRadius.borderM,
        border: Border.all(color: context.heyLane.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: ClipRRect(
              borderRadius: HeyLaneRadius.borderS,
              child: imageUrl.isNotEmpty
                  ? HeyLaneNetworkImage(
                      url: imageUrl,
                      width: double.infinity,
                      fit: BoxFit.cover,
                    )
                  : Container(
                      width: double.infinity,
                      color: context.heyLane.surfaceMuted,
                      alignment: Alignment.center,
                      child: Icon(
                        Icons.shopping_bag_outlined,
                        size: 32,
                        color: context.heyLane.muted,
                      ),
                    ),
            ),
          ),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
            decoration: BoxDecoration(
              color: inStock
                  ? const Color(0xFFE6F4EA)
                  : const Color(0xFFFCE8E6),
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              inStock ? context.tr('In Stock') : context.tr('Out of Stock'),
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w700,
                color: inStock
                    ? const Color(0xFF137333)
                    : const Color(0xFFC5221F),
              ),
            ),
          ),
          const SizedBox(height: 6),
          Text(
            name,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: HeyLaneType.bodyS(
              color: context.heyLane.text,
            ).copyWith(fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 2),
          Text(
            packSize.isNotEmpty ? packSize : category,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: HeyLaneType.caption(color: context.heyLane.muted),
          ),
          const SizedBox(height: 4),
          Wrap(
            spacing: 6,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text(
                '₹${sellingPrice.toStringAsFixed(0)}',
                style: HeyLaneType.label(color: context.heyLane.text),
              ),
              if (mrp > sellingPrice) ...[
                Text(
                  '₹${mrp.toStringAsFixed(0)}',
                  style: HeyLaneType.caption(
                    color: context.heyLane.subtle,
                  ).copyWith(decoration: TextDecoration.lineThrough),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}
