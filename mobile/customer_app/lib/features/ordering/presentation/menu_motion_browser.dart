import 'dart:async';
import 'package:scanloyal_customer/features/ordering/presentation/menu_card_expansion.dart';
import 'package:scanloyal_customer/features/ordering/presentation/five_item_menu_rail.dart';
import 'package:flutter/material.dart';
import 'package:flutter/gestures.dart' show PointerScrollEvent;
import 'package:flutter/rendering.dart' show ScrollDirection;
import 'package:scanloyal_customer/widgets/heylane_image.dart';

const _blue = Color(0xFF164DE3);

/// Table menu presentation: a horizontal product deck with independently
/// scrolling cards, a synchronized thumbnail rail, and a collapsible grid.
/// All product content and cart actions are supplied by the live menu screen.
class MenuMotionBrowser extends StatefulWidget {
  const MenuMotionBrowser({
    required this.items,
    required this.quantities,
    required this.onAdd,
    required this.onRemove,
    required this.onDetails,
    required this.onRefresh,
    super.key,
  });
  final List<Map<String, dynamic>> items;
  final Map<String, int> quantities;
  final ValueChanged<String> onAdd;
  final ValueChanged<String> onRemove;
  final ValueChanged<Map<String, dynamic>> onDetails;
  final Future<void> Function() onRefresh;
  @override
  State<MenuMotionBrowser> createState() => _MenuMotionBrowserState();
}

class _MenuMotionBrowserState extends State<MenuMotionBrowser> {
  final _deck = PageController(viewportFraction: .92);
  final _search = TextEditingController();
  bool _grid = true;
  bool _vegOnly = false;
  String _query = '';
  String _category = 'All';
  int _active = 0;
  bool _openingDetails = false;
  final _storyKeys = <String, GlobalKey>{};
  final _storyScrollVersions = <String, int>{};

  Future<void> _expandItem(
    Map<String, dynamic> item,
    double scrollOffset,
  ) async {
    if (_openingDetails || !mounted) return;
    _openingDetails = true;
    final box = _storyKeys[_id(item)]?.currentContext?.findRenderObject();
    final source = box is RenderBox
        ? box.localToGlobal(Offset.zero) & box.size
        : null;
    await Navigator.of(context, rootNavigator: true).push(
      PageRouteBuilder<void>(
        opaque: false,
        transitionDuration: const Duration(milliseconds: 440),
        reverseTransitionDuration: const Duration(milliseconds: 380),
        pageBuilder: (_, animation, secondary) => PopScope<void>(
          onPopInvokedWithResult: (didPop, result) {
            if (!didPop || !mounted) return;
            // Reset before the reverse transition reveals the compact card.
            // A fresh storage key prevents its previous mid-details offset
            // from replacing the photo at the top.
            setState(
              () => _storyScrollVersions[_id(item)] =
                  (_storyScrollVersions[_id(item)] ?? 0) + 1,
            );
          },
          child: _ExpandedDishPage(
            items: _filtered,
            initialItem: item,
            initialOffset: scrollOffset,
            onSelectCompact: (selected) {
              final index = _filtered.indexWhere(
                (dish) => _id(dish) == _id(selected),
              );
              if (index < 0 || !mounted) return;
              setState(
                () => _storyScrollVersions[_id(selected)] =
                    (_storyScrollVersions[_id(selected)] ?? 0) + 1,
              );
              _select(index);
            },
            quantityBuilder: (dish, refresh, compact) =>
                _quantity(dish, compact: compact, onChanged: refresh),
          ),
        ),
        transitionsBuilder: (context, animation, secondary, child) =>
            MenuCardExpansion(
              source: source,
              progress:
                  (animation.status == AnimationStatus.reverse
                          ? Curves.easeInOutCubic
                          : Curves.easeOutCubic)
                      .transform(animation.value),
              child: child,
            ),
      ),
    );
    _openingDetails = false;
  }

  String _id(Map<String, dynamic> item) => item['id']?.toString() ?? '';
  List<Map<String, dynamic>> get _filtered => widget.items.where((item) {
    final category = item['category']?.toString() ?? 'Menu';
    return (_category == 'All' || category == _category) &&
        (!_vegOnly || item['isVeg'] == true) &&
        '${item['name'] ?? ''} ${item['description'] ?? ''} $category'
            .toLowerCase()
            .contains(_query.toLowerCase());
  }).toList();

  Future<void> _select(int index) async {
    if (_grid) {
      setState(() {
        _active = index;
        _grid = false;
      });
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _deck.positions.length == 1) _deck.jumpToPage(index);
      });
    } else if (_deck.positions.length == 1) {
      await _deck.animateToPage(
        index,
        duration: const Duration(milliseconds: 380),
        curve: Curves.easeInOutCubic,
      );
    }
  }

  void _changed(int index) {
    setState(() => _active = index);
  }

  void _filter(VoidCallback change) {
    setState(() {
      change();
      _active = 0;
    });
    if (_deck.hasClients) _deck.jumpToPage(0);
  }

  @override
  void dispose() {
    _deck.dispose();
    _search.dispose();
    super.dispose();
  }

  Widget _quantity(
    Map<String, dynamic> item, {
    bool compact = false,
    VoidCallback? onChanged,
  }) {
    final id = _id(item);
    final qty = widget.quantities[id] ?? 0;
    void add() {
      widget.onAdd(id);
      onChanged?.call();
    }

    void remove() {
      widget.onRemove(id);
      onChanged?.call();
    }

    if (item['isAvailable'] == false || id.isEmpty) {
      return const Text('Unavailable', style: TextStyle(color: Colors.grey));
    }
    if (compact) {
      return Material(
        color: const Color(0xFFF3F6FF),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(8),
          side: const BorderSide(color: Color(0xFFA8BCEC)),
        ),
        child: qty == 0
            ? IconButton(
                tooltip: 'Add ${item['name']}',
                visualDensity: VisualDensity.compact,
                constraints: const BoxConstraints(minWidth: 36, minHeight: 36),
                onPressed: add,
                icon: const Icon(Icons.add, color: _blue, size: 22),
              )
            : Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  IconButton(
                    tooltip: 'Remove one ${item['name']}',
                    visualDensity: VisualDensity.compact,
                    onPressed: remove,
                    icon: const Icon(Icons.remove, size: 16, color: _blue),
                  ),
                  Text(
                    '$qty',
                    style: const TextStyle(
                      color: _blue,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  IconButton(
                    tooltip: 'Add ${item['name']}',
                    visualDensity: VisualDensity.compact,
                    onPressed: add,
                    icon: const Icon(Icons.add, size: 16, color: _blue),
                  ),
                ],
              ),
      );
    }
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 180),
      child: qty == 0
          ? FilledButton(
              key: const ValueKey('add'),
              style: FilledButton.styleFrom(
                backgroundColor: _blue,
                foregroundColor: Colors.white,
                minimumSize: Size(compact ? 76 : 104, 38),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(9),
                ),
              ),
              onPressed: add,
              child: const Text('ADD +'),
            )
          : Container(
              key: const ValueKey('quantity'),
              decoration: BoxDecoration(
                color: _blue,
                borderRadius: BorderRadius.circular(9),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  IconButton(
                    tooltip: 'Remove one',
                    visualDensity: VisualDensity.compact,
                    onPressed: remove,
                    icon: const Icon(
                      Icons.remove,
                      color: Colors.white,
                      size: 18,
                    ),
                  ),
                  Text(
                    '$qty',
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  IconButton(
                    tooltip: 'Add one',
                    visualDensity: VisualDensity.compact,
                    onPressed: add,
                    icon: const Icon(Icons.add, color: Colors.white, size: 18),
                  ),
                ],
              ),
            ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final items = _filtered;
    final categories = <String>{
      'All',
      ...widget.items.map((i) => i['category']?.toString() ?? 'Menu'),
    };
    return PopScope(
      canPop: _grid,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop && !_grid) setState(() => _grid = true);
      },
      child: Stack(
        fit: StackFit.expand,
        children: [
          ColoredBox(
            color: Colors.white,
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(14, 10, 14, 6),
                  child: Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _search,
                          onChanged: (v) => _filter(() => _query = v),
                          decoration: InputDecoration(
                            hintText: 'Search dishes, coffee...',
                            prefixIcon: const Icon(Icons.search, size: 20),
                            isDense: true,
                            filled: true,
                            fillColor: const Color(0xFFF5F6F8),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(12),
                              borderSide: BorderSide.none,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      FilterChip(
                        label: const Text('Veg'),
                        selected: _vegOnly,
                        onSelected: (value) => _filter(() => _vegOnly = value),
                      ),
                    ],
                  ),
                ),
                SizedBox(
                  height: 44,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    children: categories
                        .map(
                          (category) => Padding(
                            padding: const EdgeInsets.only(right: 8),
                            child: ChoiceChip(
                              label: Text(category),
                              selected: category == _category,
                              onSelected: (_) =>
                                  _filter(() => _category = category),
                            ),
                          ),
                        )
                        .toList(),
                  ),
                ),
                Expanded(
                  child: items.isEmpty
                      ? Center(
                          child: Text(
                            widget.items.isEmpty
                                ? 'No menu items published yet.'
                                : 'No dishes match your filters.',
                          ),
                        )
                      : RefreshIndicator(
                          onRefresh: widget.onRefresh,
                          child: ListView.builder(
                            key: const PageStorageKey('menu-grid'),
                            physics: const AlwaysScrollableScrollPhysics(),
                            padding: const EdgeInsets.all(12),
                            itemCount: (items.length + 1) ~/ 2,
                            itemBuilder: (_, row) => Padding(
                              padding: const EdgeInsets.only(bottom: 20),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Expanded(
                                    child: _gridTile(items[row * 2], row * 2),
                                  ),
                                  const SizedBox(width: 14),
                                  Expanded(
                                    child: row * 2 + 1 < items.length
                                        ? _gridTile(
                                            items[row * 2 + 1],
                                            row * 2 + 1,
                                          )
                                        : const SizedBox.shrink(),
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
          Positioned.fill(
            child: IgnorePointer(
              ignoring: _grid,
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 320),
                switchInCurve: Curves.easeOutCubic,
                switchOutCurve: Curves.easeInCubic,
                transitionBuilder: (child, animation) => FadeTransition(
                  opacity: animation,
                  child: ScaleTransition(
                    scale: Tween<double>(begin: .94, end: 1).animate(animation),
                    child: child,
                  ),
                ),
                child: _grid || items.isEmpty
                    ? const SizedBox.shrink(key: ValueKey('closed'))
                    : BlockSemantics(
                        child: ColoredBox(
                          key: const ValueKey('viewer'),
                          // An opaque stage keeps the menu grid from showing
                          // through behind the selected card and thumbnail arc.
                          color: const Color(0xFF53605C),
                          child: Column(
                            children: [
                              SizedBox(
                                height: 28,
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 20,
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          '${_active + 1} / ${items.length}',
                                          style: const TextStyle(
                                            color: Colors.white70,
                                            fontSize: 11,
                                          ),
                                        ),
                                      ),
                                      TextButton(
                                        onPressed: () =>
                                            setState(() => _grid = true),
                                        style: TextButton.styleFrom(
                                          foregroundColor: Colors.white,
                                          padding: EdgeInsets.zero,
                                        ),
                                        child: const Text(
                                          'All dishes',
                                          style: TextStyle(fontSize: 12),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                              Expanded(
                                child: PageView.builder(
                                  controller: _deck,
                                  itemCount: items.length,
                                  onPageChanged: _changed,
                                  itemBuilder: (_, index) => AnimatedBuilder(
                                    animation: _deck,
                                    builder: (_, child) {
                                      final page =
                                          _deck.positions.length == 1 &&
                                              _deck.position.haveDimensions
                                          ? _deck.page ?? _active.toDouble()
                                          : _active.toDouble();
                                      final distance = (page - index)
                                          .abs()
                                          .clamp(0.0, 1.0);
                                      return Transform.scale(
                                        scale: 1 - .035 * distance,
                                        child: Padding(
                                          padding: const EdgeInsets.fromLTRB(
                                            3,
                                            0,
                                            3,
                                            8,
                                          ),
                                          child: child,
                                        ),
                                      );
                                    },
                                    child: _DishStory(
                                      key: _storyKeys.putIfAbsent(
                                        _id(items[index]),
                                        () => GlobalKey(),
                                      ),
                                      onExpand: (offset) =>
                                          _expandItem(items[index], offset),
                                      scrollVersion:
                                          _storyScrollVersions[_id(
                                            items[index],
                                          )] ??
                                          0,
                                      item: items[index],
                                      onCollapse: () =>
                                          setState(() => _grid = true),
                                      onDetails: () =>
                                          widget.onDetails(items[index]),
                                      quantity: _quantity(items[index]),
                                    ),
                                  ),
                                ),
                              ),
                              SafeArea(
                                top: false,
                                child: FiveItemMenuRail(
                                  items: items,
                                  selectedIndex: _active,
                                  onSelected: _select,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _gridTile(Map<String, dynamic> item, int index) => _MenuProductCard(
    item: item,
    onTap: () {
      FocusScope.of(context).unfocus();
      _select(index);
    },
    quantity: _quantity(item, compact: true),
  );
}

class _MenuProductCard extends StatelessWidget {
  const _MenuProductCard({
    required this.item,
    required this.onTap,
    required this.quantity,
    super.key,
  });
  final Map<String, dynamic> item;
  final VoidCallback onTap;
  final Widget quantity;

  @override
  Widget build(BuildContext context) {
    final tags = _tags(item);
    return Material(
      color: Colors.white,
      child: InkWell(
        onTap: onTap,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AspectRatio(
              aspectRatio: 1,
              child: Stack(
                clipBehavior: Clip.none,
                children: [
                  Positioned.fill(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(9),
                      child: ColoredBox(
                        color: const Color(0xFFF5F7FB),
                        child: _MenuPhoto(
                          url: item['imageUrl']?.toString() ?? '',
                          fit: BoxFit.contain,
                        ),
                      ),
                    ),
                  ),
                  Positioned(bottom: -8, right: 0, child: quantity),
                  if (item['isSwitchEligible'] == true)
                    Positioned(
                      top: 0,
                      left: 0,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 6,
                          vertical: 3,
                        ),
                        decoration: const BoxDecoration(
                          color: Color(0xFF102245),
                          borderRadius: BorderRadius.only(
                            topLeft: Radius.circular(9),
                            bottomRight: Radius.circular(7),
                          ),
                        ),
                        child: const Text(
                          'SWITCH',
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 14),
            Text(
              item['name']?.toString() ?? '',
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w700,
                letterSpacing: -0.2,
                height: 1.3,
                color: Color(0xFF293347),
              ),
            ),
            if (item['rating'] is num)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text(
                  '\u2605 ${item['rating']}',
                  style: const TextStyle(
                    fontSize: 10,
                    color: Color(0xFF168475),
                  ),
                ),
              ),
            const SizedBox(height: 7),
            _MenuItemFacts(item: item),
            if (item['description']?.toString().trim().isNotEmpty ?? false) ...[
              const SizedBox(height: 5),
              Text(
                item['description'].toString(),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 12,
                  height: 1.4,
                  color: Color(0xFF697181),
                ),
              ),
            ],
            if (item['itemType']?.toString().isNotEmpty ?? false)
              Text(
                item['itemType'].toString(),
                style: const TextStyle(fontSize: 10, color: Color(0xFF697181)),
              ),
            if (_strings(item['ingredients']).isNotEmpty)
              _compactInfo('Ingredients', _strings(item['ingredients'])),
            if (_strings(item['customizations']).isNotEmpty)
              _compactInfo('Options', _strings(item['customizations'])),
            if (tags.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 5),
                child: Wrap(
                  spacing: 4,
                  runSpacing: 4,
                  children: tags
                      .map(
                        (tag) => Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 4,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEBF0FF),
                            borderRadius: BorderRadius.circular(4),
                          ),
                          child: Text(
                            tag,
                            style: const TextStyle(
                              fontSize: 9,
                              color: Color(0xFF244476),
                            ),
                          ),
                        ),
                      )
                      .toList(),
                ),
              ),
            const SizedBox(height: 5),
          ],
        ),
      ),
    );
  }
}

double? _amount(dynamic value) {
  final number = value is num
      ? value.toDouble()
      : double.tryParse(value?.toString() ?? '');
  return number != null && number.isFinite && number >= 0 ? number : null;
}

class _MenuItemFacts extends StatelessWidget {
  const _MenuItemFacts({required this.item});
  final Map<String, dynamic> item;

  @override
  Widget build(BuildContext context) {
    final charged = _amount(item['price']);
    final original = [
      _amount(item['sellingPrice']),
      _amount(item['originalPrice']),
      _amount(item['mrp']),
    ].whereType<double>().where((price) => price > 0).firstOrNull;
    final savedDiscount = _amount(item['discountedPrice']);
    final displayedPrice = savedDiscount ?? charged;
    final discounted =
        original != null && displayedPrice != null && original > displayedPrice;
    final serving = [item['servingSize'], item['unit']]
        .whereType<String>()
        .map((s) => s.trim())
        .where((s) => s.isNotEmpty)
        .firstOrNull;
    final preference = item['foodPreference']?.toString().trim();
    final food = preference?.isNotEmpty == true
        ? preference!
        : item['isVeg'] == true
        ? 'Vegetarian'
        : item['isVeg'] == false
        ? 'Non-vegetarian'
        : 'Not provided';
    Widget row(
      String label,
      String value, {
      bool strike = false,
      bool emphasize = false,
    }) => Padding(
      padding: const EdgeInsets.only(bottom: 7),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: const TextStyle(
              fontSize: 11,
              height: 1.3,
              fontWeight: FontWeight.w500,
              color: Color(0xFF687285),
            ),
          ),
          const SizedBox(height: 1),
          Text(
            value,
            softWrap: true,
            style: TextStyle(
              fontSize: emphasize ? 18 : 13,
              height: 1.3,
              fontWeight: emphasize ? FontWeight.w800 : FontWeight.w600,
              color: emphasize ? _blue : const Color(0xFF293347),
              decoration: strike ? TextDecoration.lineThrough : null,
            ),
          ),
        ],
      ),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        row(
          'Original Price',
          original == null ? 'Not provided' : _money(original),
          strike: discounted,
        ),
        row(
          discounted ? 'Discount Price' : 'Price',
          displayedPrice == null ? 'Not provided' : _money(displayedPrice),
          emphasize: true,
        ),
        if (discounted)
          Padding(
            padding: const EdgeInsets.only(bottom: 7),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
              decoration: BoxDecoration(
                color: const Color(0xFFE5F5EC),
                borderRadius: BorderRadius.circular(5),
              ),
              child: Text(
                '${((original - displayedPrice) / original * 100).round()}% OFF',
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  color: Color(0xFF168475),
                ),
              ),
            ),
          ),
        if (charged != null &&
            displayedPrice != null &&
            (charged - displayedPrice).abs() > .005)
          row('Payable Price', _money(charged)),
        row('Serving Size', serving ?? 'Not provided'),
        row('Food Preference', food),
        if (_unitRate(item).isNotEmpty)
          Text(
            _unitRate(item),
            style: const TextStyle(fontSize: 10, color: Color(0xFF858994)),
          ),
      ],
    );
  }
}

String _money(double value) =>
    '₹${value.toStringAsFixed(value == value.roundToDouble() ? 0 : 2)}';
List<String> _tags(Map<String, dynamic> item) {
  final raw = item['dietaryTags'] ?? item['tags'];
  return raw is List
      ? raw.whereType<String>().where((s) => s.trim().isNotEmpty).toList()
      : [];
}

String _price(Map<String, dynamic> item) {
  final value = _amount(item['price']);
  return value == null ? 'Not provided' : _money(value);
}

List<String> _strings(dynamic value) => value is List
    ? value.whereType<String>().where((s) => s.trim().isNotEmpty).toList()
    : [];

Widget _compactInfo(String label, List<String> values) => Padding(
  padding: const EdgeInsets.only(top: 5),
  child: Text(
    '$label: ${values.join(', ')}',
    style: const TextStyle(fontSize: 10, height: 1.4, color: Color(0xFF697181)),
  ),
);

String _unitRate(Map<String, dynamic> item) {
  final serving =
      (item['servingSize'] ?? item['unit'])?.toString().trim() ?? '';
  final match = RegExp(
    r'^(\d+(?:\.\d+)?)\s*(g|kg|ml|l)$',
    caseSensitive: false,
  ).firstMatch(serving);
  final price = _amount(item['price']);
  if (match == null || price == null) return '';
  final amount = double.tryParse(match[1]!) ?? 0;
  if (amount <= 0) return '';
  final unit = match[2]!.toLowerCase();
  final baseAmount = amount * (unit == 'kg' || unit == 'l' ? 1000 : 1);
  return '${_money(price.toDouble() / baseAmount * 100)}/100 ${unit == 'ml' || unit == 'l' ? 'ml' : 'g'}';
}

List<Widget> _ownerInfo(Map<String, dynamic> item) {
  final rows = <String, String>{
    'Item type': item['itemType']?.toString() ?? '',
    'Brand': item['brand']?.toString() ?? '',
    'Ingredients': _strings(item['ingredients']).join(', '),
    'Customizations': _strings(item['customizations']).join(', '),
    'Available for': _strings(item['availableChannels']).join(', '),
  };
  return rows.entries
      .where((entry) => entry.value.trim().isNotEmpty)
      .map(
        (entry) => Padding(
          padding: const EdgeInsets.only(top: 14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                entry.key,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF293347),
                ),
              ),
              const SizedBox(height: 4),
              Text(
                entry.value,
                style: const TextStyle(
                  fontSize: 12,
                  height: 1.5,
                  color: Color(0xFF697181),
                ),
              ),
            ],
          ),
        ),
      )
      .toList();
}

class _MenuPhoto extends StatelessWidget {
  const _MenuPhoto({required this.url, this.fit = BoxFit.cover});
  final String url;
  final BoxFit fit;
  @override
  Widget build(BuildContext context) => url.trim().isEmpty
      ? const ColoredBox(color: Color(0xFFF1F2F5))
      : HeyLaneNetworkImage(url: url, fit: fit);
}

class _DishStory extends StatelessWidget {
  const _DishStory({
    required this.item,
    required this.onCollapse,
    required this.onExpand,
    required this.scrollVersion,
    required this.onDetails,
    required this.quantity,
    super.key,
  });
  final Map<String, dynamic> item;
  final VoidCallback onCollapse;
  final ValueChanged<double> onExpand;
  final int scrollVersion;
  final VoidCallback onDetails;
  final Widget quantity;

  @override
  Widget build(BuildContext context) {
    final description = item['description']?.toString().trim() ?? '';
    final images = <String>{
      if (item['imageUrl']?.toString().trim().isNotEmpty ?? false)
        item['imageUrl'].toString(),
      if (item['galleryImages'] is List)
        ...(item['galleryImages'] as List).whereType<String>().where(
          (s) => s.trim().isNotEmpty,
        ),
    }.toList();
    return Material(
      color: const Color(0xFFF8F9FD),
      borderRadius: BorderRadius.circular(22),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          Expanded(
            child: NotificationListener<ScrollUpdateNotification>(
              onNotification: (notification) {
                if (notification.depth == 0 &&
                    notification.metrics.pixels > 24 &&
                    (notification.scrollDelta ?? 0) > 0 &&
                    (notification.dragDetails != null ||
                        (notification.context != null &&
                            Scrollable.maybeOf(
                                  notification.context!,
                                )?.position.userScrollDirection !=
                                ScrollDirection.idle))) {
                  WidgetsBinding.instance.addPostFrameCallback(
                    (_) => onExpand(notification.metrics.pixels),
                  );
                }
                return false;
              },
              child: CustomScrollView(
                key: PageStorageKey('dish-${item['id']}-$scrollVersion'),
                slivers: [
                  SliverToBoxAdapter(
                    child: LayoutBuilder(
                      builder: (context, constraints) => SizedBox(
                        height: (constraints.maxWidth * .95).clamp(
                          180.0,
                          360.0,
                        ),
                        child: Stack(
                          children: [
                            Positioned.fill(
                              child: images.isEmpty
                                  ? const _MenuPhoto(url: '')
                                  : _DishGallery(images: images),
                            ),
                            Positioned(
                              top: 8,
                              left: 8,
                              child: IconButton.filledTonal(
                                tooltip: 'Show all dishes',
                                onPressed: onCollapse,
                                style: IconButton.styleFrom(
                                  backgroundColor: Colors.white.withValues(
                                    alpha: .9,
                                  ),
                                ),
                                icon: const Icon(Icons.keyboard_arrow_down),
                              ),
                            ),
                            Positioned(
                              top: 8,
                              right: 8,
                              child: IconButton.filledTonal(
                                tooltip: 'Dish details',
                                onPressed: onDetails,
                                style: IconButton.styleFrom(
                                  backgroundColor: Colors.white.withValues(
                                    alpha: .9,
                                  ),
                                ),
                                icon: const Icon(Icons.info_outline, size: 20),
                              ),
                            ),
                            if (images.length > 1)
                              Positioned(
                                right: 14,
                                bottom: 10,
                                child: Chip(
                                  label: Text('${images.length} photos'),
                                  visualDensity: VisualDensity.compact,
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  SliverPadding(
                    padding: const EdgeInsets.fromLTRB(12, 0, 12, 20),
                    sliver: SliverList.list(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 10,
                          ),
                          decoration: const BoxDecoration(
                            color: Color(0xFF102245),
                            borderRadius: BorderRadius.vertical(
                              top: Radius.circular(14),
                            ),
                          ),
                          child: Text(
                            item['category']?.toString() ?? 'Dine-in menu',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.all(14),
                          color: Colors.white,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                item['name']?.toString() ?? '',
                                style: const TextStyle(
                                  fontSize: 21,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF17223B),
                                ),
                              ),
                              const SizedBox(height: 10),
                              if (item['isVeg'] is bool ||
                                  (item['foodPreference']
                                          ?.toString()
                                          .isNotEmpty ??
                                      false))
                                Row(
                                  children: [
                                    Icon(
                                      Icons.circle,
                                      size: 10,
                                      color: item['isVeg'] == false
                                          ? Colors.brown
                                          : Colors.green,
                                    ),
                                    const SizedBox(width: 5),
                                    Text(
                                      item['isVeg'] == false
                                          ? (item['foodPreference']
                                                    ?.toString() ??
                                                'Non-vegetarian')
                                          : (item['foodPreference']
                                                    ?.toString() ??
                                                'Vegetarian'),
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: Color(0xFF5D6475),
                                      ),
                                    ),
                                  ],
                                ),
                              const SizedBox(height: 14),
                              if (_tags(item).isNotEmpty) ...[
                                Wrap(
                                  spacing: 5,
                                  runSpacing: 5,
                                  children: _tags(item)
                                      .map(
                                        (tag) => Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 7,
                                            vertical: 4,
                                          ),
                                          decoration: BoxDecoration(
                                            color: const Color(0xFFEBF0FF),
                                            borderRadius: BorderRadius.circular(
                                              5,
                                            ),
                                          ),
                                          child: Text(
                                            tag,
                                            style: const TextStyle(
                                              fontSize: 11,
                                              color: Color(0xFF244476),
                                            ),
                                          ),
                                        ),
                                      )
                                      .toList(),
                                ),
                                const SizedBox(height: 12),
                              ],
                              _MenuItemFacts(item: item),
                              if (description.isNotEmpty) ...[
                                const SizedBox(height: 18),
                                const Text(
                                  'Description',
                                  style: TextStyle(fontWeight: FontWeight.w700),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  description,
                                  style: const TextStyle(
                                    height: 1.55,
                                    color: Color(0xFF596174),
                                  ),
                                ),
                              ],
                              ..._ownerInfo(item),
                              const SizedBox(height: 18),
                              OutlinedButton.icon(
                                onPressed: onDetails,
                                icon: const Icon(
                                  Icons.restaurant_menu,
                                  size: 18,
                                ),
                                label: const Text('Explore dish details'),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          Container(
            padding: const EdgeInsets.fromLTRB(16, 10, 12, 12),
            color: Colors.white,
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    _price(item),
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 19,
                      color: _blue,
                    ),
                  ),
                ),
                quantity,
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ExpandedDishPage extends StatefulWidget {
  const _ExpandedDishPage({
    required this.items,
    required this.initialItem,
    required this.quantityBuilder,
    required this.initialOffset,
    required this.onSelectCompact,
  });
  final List<Map<String, dynamic>> items;
  final Map<String, dynamic> initialItem;
  final double initialOffset;
  final ValueChanged<Map<String, dynamic>> onSelectCompact;
  final Widget Function(
    Map<String, dynamic> item,
    VoidCallback refresh,
    bool compact,
  )
  quantityBuilder;
  @override
  State<_ExpandedDishPage> createState() => _ExpandedDishPageState();
}

class _ExpandedDishPageState extends State<_ExpandedDishPage> {
  late final Map<String, dynamic> _item = widget.initialItem;
  late final _scroll = ScrollController(
    initialScrollOffset: widget.initialOffset,
  );
  double _pullDistance = 0;
  bool _closing = false;

  void _pullToCollapse(double distance) {
    if (_closing ||
        !_scroll.hasClients ||
        _scroll.offset > .5 ||
        distance <= 0) {
      return;
    }
    _pullDistance += distance;
    if (_pullDistance >= 48) {
      _closing = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && ModalRoute.of(context)?.isCurrent == true) {
          Navigator.pop(context);
        }
      });
    }
  }

  bool _onDetailScroll(ScrollNotification notification) {
    if (notification.depth != 0) return false;
    if (notification is ScrollStartNotification) _pullDistance = 0;
    if (notification is OverscrollNotification &&
        notification.dragDetails != null &&
        notification.overscroll < 0) {
      _pullToCollapse(-notification.overscroll);
    }
    if (notification is ScrollEndNotification) _pullDistance = 0;
    return false;
  }

  void _refresh() {
    if (mounted) setState(() {});
  }

  void _select(Map<String, dynamic> item) {
    if (_closing) return;
    _closing = true;
    widget.onSelectCompact(item);
    Navigator.pop(context);
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final sameCategory = widget.items
        .where(
          (item) =>
              item['id'] != _item['id'] &&
              item['category'] == _item['category'],
        )
        .toList();
    final others = sameCategory.isNotEmpty
        ? sameCategory
        : widget.items.where((item) => item['id'] != _item['id']).toList();
    final description = _item['description']?.toString().trim() ?? '';
    return Scaffold(
      backgroundColor: const Color(0xFFF8F9FC),
      body: Listener(
        onPointerSignal: (event) {
          if (event is PointerScrollEvent && event.scrollDelta.dy < 0) {
            _pullToCollapse(-event.scrollDelta.dy);
          }
        },
        child: NotificationListener<ScrollNotification>(
          onNotification: _onDetailScroll,
          child: CustomScrollView(
            controller: _scroll,
            physics: const ClampingScrollPhysics(
              parent: AlwaysScrollableScrollPhysics(),
            ),
            slivers: [
              SliverAppBar(
                pinned: true,
                backgroundColor: Colors.white,
                foregroundColor: const Color(0xFF293347),
                elevation: 1,
                automaticallyImplyLeading: false,
                leading: IconButton(
                  tooltip: 'Close item details',
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.keyboard_arrow_down, size: 32),
                ),
                title: Text(
                  _item['name']?.toString() ?? 'Item details',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 280),
                  child: SizedBox(
                    key: ValueKey(_item['id']),
                    height: 260,
                    width: double.infinity,
                    child: _MenuPhoto(
                      url: _item['imageUrl']?.toString() ?? '',
                      fit: BoxFit.contain,
                    ),
                  ),
                ),
              ),
              SliverPadding(
                padding: const EdgeInsets.all(18),
                sliver: SliverList.list(
                  children: [
                    Text(
                      _item['name']?.toString() ?? '',
                      style: const TextStyle(
                        fontSize: 25,
                        height: 1.2,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFF17223B),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Container(
                      padding: const EdgeInsets.all(18),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(18),
                      ),
                      child: _MenuItemFacts(item: _item),
                    ),
                    if (description.isNotEmpty) ...[
                      const SizedBox(height: 20),
                      const Text(
                        'Description',
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        description,
                        style: const TextStyle(
                          fontSize: 14,
                          height: 1.6,
                          color: Color(0xFF596174),
                        ),
                      ),
                    ],
                    const SizedBox(height: 20),
                    Container(
                      padding: const EdgeInsets.fromLTRB(18, 4, 18, 18),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(18),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: _ownerInfo(_item),
                      ),
                    ),
                    if (_tags(_item).isNotEmpty) ...[
                      const SizedBox(height: 16),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: _tags(
                          _item,
                        ).map((tag) => Chip(label: Text(tag))).toList(),
                      ),
                    ],
                    if (others.isNotEmpty) ...[
                      const SizedBox(height: 28),
                      Text(
                        sameCategory.isNotEmpty
                            ? 'Similar dishes'
                            : 'More from this café',
                        style: const TextStyle(
                          fontSize: 21,
                          fontWeight: FontWeight.w800,
                          color: Color(0xFF17223B),
                        ),
                      ),
                      const SizedBox(height: 12),
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: others
                              .map(
                                (item) => Padding(
                                  padding: const EdgeInsets.only(right: 12),
                                  child: SizedBox(
                                    width: 180,
                                    child: ClipRRect(
                                      borderRadius: BorderRadius.circular(14),
                                      child: Padding(
                                        padding: const EdgeInsets.all(10),
                                        child: _MenuProductCard(
                                          key: ValueKey(
                                            'related-item-${item['id']}',
                                          ),
                                          item: item,
                                          onTap: () => _select(item),
                                          quantity: widget.quantityBuilder(
                                            item,
                                            _refresh,
                                            true,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              )
                              .toList(),
                        ),
                      ),
                    ],
                    const SizedBox(height: 24),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Container(
          padding: const EdgeInsets.fromLTRB(20, 12, 16, 14),
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(top: BorderSide(color: Color(0xFFE4E7EC))),
          ),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  _price(_item),
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                    color: _blue,
                  ),
                ),
              ),
              widget.quantityBuilder(_item, _refresh, false),
            ],
          ),
        ),
      ),
    );
  }
}

// Gallery motion does not compete with horizontal swipes of the product deck.
class _DishGallery extends StatefulWidget {
  const _DishGallery({required this.images});
  final List<String> images;
  @override
  State<_DishGallery> createState() => _DishGalleryState();
}

class _DishGalleryState extends State<_DishGallery> {
  Timer? _timer;
  int _index = 0;
  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 3), (_) {
      if (!mounted ||
          widget.images.length < 2 ||
          !TickerMode.valuesOf(context).enabled) {
        return;
      }
      setState(() => _index = (_index + 1) % widget.images.length);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedSwitcher(
    duration: const Duration(milliseconds: 400),
    transitionBuilder: (child, animation) => FadeTransition(
      opacity: animation,
      child: SlideTransition(
        position: Tween<Offset>(begin: const Offset(.08, 0), end: Offset.zero)
            .animate(
              CurvedAnimation(parent: animation, curve: Curves.easeOutCubic),
            ),
        child: child,
      ),
    ),
    child: SizedBox.expand(
      key: ValueKey(widget.images[_index % widget.images.length]),
      child: _MenuPhoto(
        url: widget.images[_index % widget.images.length],
        fit: BoxFit.contain,
      ),
    ),
  );
}
