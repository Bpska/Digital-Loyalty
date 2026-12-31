import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/features/ordering/domain/menu_nutrition.dart';
import 'package:scanloyal_customer/features/ordering/presentation/menu_nutrition_section.dart';
import 'dart:async';
import 'dart:ui' show ImageFilter;
import 'package:scanloyal_customer/features/ordering/presentation/menu_card_expansion.dart';
import 'package:scanloyal_customer/features/ordering/presentation/five_item_menu_rail.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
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

class _MenuMotionBrowserState extends State<MenuMotionBrowser>
    with SingleTickerProviderStateMixin {
  final _deck = PageController(viewportFraction: 1.0);
  final _search = TextEditingController();
  final _stackKey = GlobalKey();
  late final AnimationController _viewerController = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 440),
    reverseDuration: const Duration(milliseconds: 360),
  );
  bool _grid = true;
  String _dietFilter = 'ALL'; // 'ALL' | 'VEG' | 'NON_VEG'
  String _query = '';
  String _category = 'All';
  int _active = 0;
  bool _openingDetails = false;
  double _pullToGridProgress = 0;
  Rect? _activeTileRect;
  final _gridTileKeys = <String, GlobalKey>{};
  final _storyKeys = <String, GlobalKey>{};
  final _storyScrollVersions = <String, int>{};

  Rect? _captureGridTileRect(Map<String, dynamic> item) {
    final tileBox = _gridTileKeys[_id(item)]?.currentContext?.findRenderObject();
    final stackBox = _stackKey.currentContext?.findRenderObject();
    if (tileBox is RenderBox &&
        stackBox is RenderBox &&
        tileBox.hasSize &&
        stackBox.hasSize) {
      final topLeft = stackBox.globalToLocal(
        tileBox.localToGlobal(Offset.zero),
      );
      return topLeft & tileBox.size;
    }
    return null;
  }

  Future<void> _collapseToGrid() async {
    if (_grid) return;
    final items = _filtered;
    if (items.isNotEmpty) {
      final idx = _active.clamp(0, items.length - 1);
      _activeTileRect = _captureGridTileRect(items[idx]) ?? _activeTileRect;
    }
    final startValue = (1.0 - _pullToGridProgress).clamp(0.05, 1.0);
    setState(() {
      _grid = true;
      _pullToGridProgress = 0;
    });
    if (_viewerController.value > startValue) {
      _viewerController.value = startValue;
    }
    await _viewerController.reverse();
    if (mounted) {
      setState(() => _activeTileRect = null);
    }
  }

  void _updatePullToGrid(double pullPixels) {
    if (_grid) return;
    final next = (pullPixels / 210).clamp(0.0, 0.45);
    if ((next - _pullToGridProgress).abs() > 0.004) {
      setState(() => _pullToGridProgress = next);
    }
  }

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
        transitionDuration: const Duration(milliseconds: 680),
        reverseTransitionDuration: const Duration(milliseconds: 520),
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
            initialOffset: 0,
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
        transitionsBuilder: (context, animation, secondary, child) {
          final curve = animation.status == AnimationStatus.reverse
              ? Curves.easeInOutCubic
              : const Cubic(0.22, 0.68, 0.24, 1.0);
          return MenuCardExpansion(
            source: source,
            progress: curve.transform(animation.value),
            child: child,
          );
        },
      ),
    );
    _openingDetails = false;
  }

  String _id(Map<String, dynamic> item) => item['id']?.toString() ?? '';
  String _categoryOf(Map<String, dynamic> item) {
    final raw = (item['categoryName'] ?? item['category'] ?? '').toString().trim();
    return raw.isEmpty ? 'Menu' : raw;
  }

  List<Map<String, dynamic>> get _filtered => widget.items.where((item) {
    final category = _categoryOf(item);
    final matchesDiet = _dietFilter == 'ALL'
        ? true
        : (_dietFilter == 'VEG' ? item['isVeg'] == true : item['isVeg'] == false);
    return (_category == 'All' || category == _category) &&
        matchesDiet &&
        '${item['name'] ?? ''} ${item['description'] ?? ''} $category'
            .toLowerCase()
            .contains(_query.toLowerCase());
  }).toList();

  Future<void> _select(int index) async {
    final items = _filtered;
    if (_grid) {
      final targetRect = (index >= 0 && index < items.length)
          ? _captureGridTileRect(items[index])
          : null;
      _viewerController.value = 0;
      setState(() {
        _active = index;
        _activeTileRect = targetRect;
        _pullToGridProgress = 0;
        _grid = false;
      });
      await WidgetsBinding.instance.endOfFrame;
      if (!mounted) return;
      if (_deck.positions.length == 1) _deck.jumpToPage(index);
      await _viewerController.forward(from: 0);
    } else if (_deck.positions.length == 1) {
      await _deck.animateToPage(
        index,
        duration: const Duration(milliseconds: 460),
        curve: const Cubic(0.22, 1.0, 0.36, 1.0),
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
    _viewerController.dispose();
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

  Future<void> _showFilterSheet(Set<String> categories) async {
    final categoryCounts = <String, int>{'All': widget.items.length};
    for (final item in widget.items) {
      final cat = _categoryOf(item);
      categoryCounts[cat] = (categoryCounts[cat] ?? 0) + 1;
    }
    await showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      barrierColor: Colors.black.withValues(alpha: 0.14),
      sheetAnimationStyle: const AnimationStyle(
        duration: Duration(milliseconds: 380),
        reverseDuration: Duration(milliseconds: 280),
        curve: Curves.easeOutCubic,
        reverseCurve: Curves.easeInCubic,
      ),
      builder: (ctx) {
        final isDark = ctx.heyLane.isDark;
        final glassColors = isDark
            ? const [Color(0x3D182420), Color(0x260F1614)]
            : const [Color(0x40FFFFFF), Color(0x24FFFFFF)];
        final innerGlassFill = isDark
            ? Colors.white.withValues(alpha: 0.08)
            : Colors.white.withValues(alpha: 0.24);
        final glassBorder = isDark
            ? Colors.white.withValues(alpha: 0.34)
            : Colors.white.withValues(alpha: 0.68);
        return ClipRRect(
          borderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
            child: Container(
              decoration: BoxDecoration(
                borderRadius: const BorderRadius.vertical(
                  top: Radius.circular(32),
                ),
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: glassColors,
                ),
                border: Border(
                  top: BorderSide(color: glassBorder, width: 1.4),
                ),
              ),
              child: SafeArea(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Center(
                        child: Container(
                          width: 42,
                          height: 4.5,
                          margin: const EdgeInsets.only(bottom: 16),
                          decoration: BoxDecoration(
                            color: isDark
                                ? Colors.white.withValues(alpha: 0.35)
                                : Colors.black.withValues(alpha: 0.18),
                            borderRadius: BorderRadius.circular(999),
                          ),
                        ),
                      ),
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: HeyLaneColors.emerald.withValues(
                                alpha: 0.14,
                              ),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: const Icon(
                              Icons.menu_book_rounded,
                              size: 18,
                              color: HeyLaneColors.emerald,
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              'Menu & Filters',
                              style: HeyLaneType.title3(
                                color: ctx.heyLane.text,
                              ),
                            ),
                          ),
                          if (_category != 'All' || _dietFilter != 'ALL')
                            TextButton(
                              onPressed: () {
                                _filter(() {
                                  _category = 'All';
                                  _dietFilter = 'ALL';
                                });
                                Navigator.of(ctx).pop();
                              },
                              child: const Text('Reset'),
                            ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Text(
                        'Dietary',
                        style: HeyLaneType.label(color: ctx.heyLane.muted),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          for (final entry in const [
                            ('ALL', 'All'),
                            ('VEG', 'Veg'),
                            ('NON_VEG', 'Non-Veg'),
                          ]) ...[
                            Expanded(
                              child: Padding(
                                padding: EdgeInsets.only(
                                  right: entry.$1 == 'NON_VEG' ? 0 : 8,
                                ),
                                child: InkWell(
                                  borderRadius: BorderRadius.circular(999),
                                  onTap: () {
                                    _filter(() => _dietFilter = entry.$1);
                                    Navigator.of(ctx).pop();
                                  },
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      vertical: 10,
                                    ),
                                    alignment: Alignment.center,
                                    decoration: BoxDecoration(
                                      color: _dietFilter == entry.$1
                                          ? HeyLaneColors.emerald
                                          : innerGlassFill,
                                      borderRadius: BorderRadius.circular(999),
                                      border: Border.all(
                                        color: _dietFilter == entry.$1
                                            ? HeyLaneColors.emerald
                                            : glassBorder,
                                      ),
                                    ),
                                    child: Text(
                                      entry.$2,
                                      style: TextStyle(
                                        fontSize: 13.5,
                                        fontWeight: FontWeight.w700,
                                        color: _dietFilter == entry.$1
                                            ? Colors.white
                                            : ctx.heyLane.text,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                      const SizedBox(height: 18),
                      Text(
                        'Categories',
                        style: HeyLaneType.label(color: ctx.heyLane.muted),
                      ),
                      const SizedBox(height: 8),
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxHeight: 290),
                        child: Container(
                          decoration: BoxDecoration(
                            color: innerGlassFill,
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(color: glassBorder),
                          ),
                          child: ListView.separated(
                            shrinkWrap: true,
                            padding: const EdgeInsets.symmetric(vertical: 4),
                            itemCount: categories.length,
                            separatorBuilder: (_, __) => Divider(
                              height: 1,
                              indent: 14,
                              endIndent: 14,
                              color: glassBorder.withValues(alpha: 0.6),
                            ),
                            itemBuilder: (_, idx) {
                              final cat = categories.elementAt(idx);
                              final selected = cat == _category;
                              final count = categoryCounts[cat] ?? 0;
                              return InkWell(
                                borderRadius: BorderRadius.circular(14),
                                onTap: () {
                                  _filter(() => _category = cat);
                                  Navigator.of(ctx).pop();
                                },
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 14,
                                    vertical: 12,
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          cat,
                                          style: HeyLaneType.body(
                                            color: selected
                                                ? HeyLaneColors.emerald
                                                : ctx.heyLane.text,
                                          ).copyWith(
                                            fontWeight: selected
                                                ? FontWeight.w700
                                                : FontWeight.w500,
                                          ),
                                        ),
                                      ),
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 8,
                                          vertical: 3,
                                        ),
                                        decoration: BoxDecoration(
                                          color: selected
                                              ? HeyLaneColors.emerald
                                                    .withValues(alpha: 0.14)
                                              : ctx.heyLane.surface
                                                    .withValues(alpha: 0.7),
                                          borderRadius:
                                              BorderRadius.circular(999),
                                        ),
                                        child: Text(
                                          '$count',
                                          style: HeyLaneType.caption(
                                            color: selected
                                                ? HeyLaneColors.emerald
                                                : ctx.heyLane.muted,
                                          ).copyWith(
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ),
                                      if (selected) ...[
                                        const SizedBox(width: 8),
                                        const Icon(
                                          Icons.check_circle_rounded,
                                          size: 19,
                                          color: HeyLaneColors.emerald,
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final items = _filtered;
    final categories = <String>{
      'All',
      ...widget.items.map(_categoryOf),
    };
    final grouped = <String, List<MapEntry<int, Map<String, dynamic>>>>{};
    for (var i = 0; i < items.length; i++) {
      final cat = _categoryOf(items[i]);
      grouped.putIfAbsent(cat, () => []).add(MapEntry(i, items[i]));
    }
    final hasActiveFilter = _category != 'All' || _dietFilter != 'ALL';
    return PopScope(
      canPop: _grid,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop && !_grid) _collapseToGrid();
      },
      child: Stack(
        key: _stackKey,
        fit: StackFit.expand,
        children: [
          ColoredBox(
            color: context.heyLane.surface,
            child: Column(
              children: [
                _buildMenuFilters(),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                  child: Row(
                    children: [
                      for (final category in categories)
                        Padding(
                          padding: const EdgeInsetsDirectional.only(end: 8),
                          child: ChoiceChip(
                            label: Text(category),
                            labelStyle: HeyLaneType.bodyS(color: context.heyLane.text),
                            selected: category == _category,
                            onSelected: (_) => _filter(() => _category = category),
                          ),
                        ),
                    ],
                  ),
                ),
                Expanded(
                  child: items.isEmpty
                      ? Center(
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: Text(
                              widget.items.isEmpty
                                  ? 'No menu items published yet.'
                                  : 'No dishes match your filters.',
                              textAlign: TextAlign.center,
                              style: HeyLaneType.bodyL(color: context.heyLane.muted),
                            ),
                          ),
                        )
                      : _buildMenuGrid(grouped),
                ),
              ],
            ),
          ),
          if (_grid)
            Positioned(
              right: 16,
              bottom: 20,
              child: FloatingActionButton.extended(
                heroTag: 'menu-filter-fab',
                backgroundColor: hasActiveFilter ? HeyLaneColors.emerald : context.heyLane.text,
                foregroundColor: Colors.white,
                onPressed: () => _showFilterSheet(categories),
                icon: const Icon(Icons.menu_book_rounded, size: 20),
                label: Text(hasActiveFilter ? 'Menu ●' : 'Menu'),
              ),
            ),
          Positioned.fill(
            child: IgnorePointer(
              ignoring: _grid,
              child: AnimatedBuilder(
                animation: _viewerController,
                builder: (context, _) {
                  final raw = _grid
                      ? _viewerController.value
                      : (_viewerController.value * (1.0 - _pullToGridProgress))
                          .clamp(0.0, 1.0);
                  if ((_grid && _viewerController.isDismissed) ||
                      items.isEmpty) {
                    return const SizedBox.shrink(key: ValueKey('closed'));
                  }
                  final t = (_grid
                          ? Curves.easeInOutCubic.transform(raw)
                          : const Cubic(0.22, 1.0, 0.36, 1.0).transform(raw))
                      .clamp(0.0, 1.0);
                  final fade = (t * 1.35).clamp(0.0, 1.0);

                  return LayoutBuilder(
                    builder: (context, constraints) {
                      final full = Offset.zero & constraints.biggest;
                      final targetRect = _activeTileRect;
                      final targetCenterOffset = targetRect != null
                          ? targetRect.center - full.center
                          : const Offset(0, 72);
                      final minScale = targetRect != null && full.width > 0
                          ? (targetRect.width / full.width).clamp(0.42, 0.72)
                          : 0.72;
                      final scale = (minScale + (1.0 - minScale) * t).clamp(
                        0.35,
                        1.0,
                      );
                      final offset = Offset.lerp(
                        targetCenterOffset,
                        Offset.zero,
                        t,
                      )!;

                      return BlockSemantics(
                        blocking: !_grid,
                        child: Stack(
                          key: const ValueKey('viewer'),
                          fit: StackFit.expand,
                          children: [
                            // Frosted Liquid Glass backdrop behind the 100% card
                            BackdropFilter(
                              filter: ImageFilter.blur(
                                sigmaX: 16 * fade,
                                sigmaY: 16 * fade,
                              ),
                              child: ColoredBox(
                                color: const Color(
                                  0xFF0E1714,
                                ).withValues(alpha: 0.68 * fade),
                              ),
                            ),
                            Transform.translate(
                              offset: offset,
                              child: Transform.scale(
                                scale: scale,
                                child: Opacity(
                                  opacity: fade,
                                  child: ClipRRect(
                                    borderRadius: BorderRadius.circular(
                                      26 * (1 - t),
                                    ),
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
                                                  onPressed: _collapseToGrid,
                                                  style: TextButton.styleFrom(
                                                    foregroundColor: Colors.white,
                                                    padding: EdgeInsets.zero,
                                                  ),
                                                  child: const Text(
                                                    'All dishes',
                                                    style: TextStyle(
                                                      fontSize: 12,
                                                    ),
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ),
                                        Expanded(
                                          child: PageView.builder(
                                            controller: _deck,
                                            physics: const BouncingScrollPhysics(
                                              parent: PageScrollPhysics(),
                                            ),
                                            itemCount: items.length,
                                            onPageChanged: _changed,
                                            itemBuilder: (_, index) =>
                                                AnimatedBuilder(
                                                  animation: _deck,
                                                  builder: (_, child) {
                                                    final page =
                                                        _deck.positions.length ==
                                                                1 &&
                                                            _deck
                                                                .position
                                                                .haveDimensions
                                                        ? _deck.page ??
                                                              _active.toDouble()
                                                        : _active.toDouble();
                                                    final delta = page - index;
                                                    final distance = delta
                                                        .abs()
                                                        .clamp(0.0, 1.0);
                                                    final curved = Curves
                                                        .easeOutCubic
                                                        .transform(distance);
                                                    final scale = 1.0 -
                                                        (0.055 * curved);
                                                    final opacity = (1.0 -
                                                            (0.24 * curved))
                                                        .clamp(0.76, 1.0);
                                                    return Opacity(
                                                      opacity: opacity,
                                                      child: Transform.translate(
                                                        offset: Offset(
                                                          0,
                                                          10 * curved,
                                                        ),
                                                        child: Transform.scale(
                                                          scale: scale,
                                                          child: Padding(
                                                            padding:
                                                                const EdgeInsets.fromLTRB(
                                                                  10,
                                                                  4,
                                                                  10,
                                                                  8,
                                                                ),
                                                            child: child,
                                                          ),
                                                        ),
                                                      ),
                                                    );
                                                  },
                                                  child: _DishStory(
                                                    key: _storyKeys.putIfAbsent(
                                                      _id(items[index]),
                                                      () => GlobalKey(),
                                                    ),
                                                    onExpand: (offset) =>
                                                        _expandItem(
                                                          items[index],
                                                          offset,
                                                        ),
                                                    onPullToGrid:
                                                        _updatePullToGrid,
                                                    scrollVersion:
                                                        _storyScrollVersions[_id(
                                                          items[index],
                                                        )] ??
                                                        0,
                                                    item: items[index],
                                                    onCollapse: _collapseToGrid,
                                                    onDetails: () =>
                                                        widget.onDetails(
                                                          items[index],
                                                        ),
                                                    quantity: _quantity(
                                                      items[index],
                                                    ),
                                                  ),
                                                ),
                                          ),
                                        ),
                                        Transform.translate(
                                          offset: Offset(0, 32 * (1 - t)),
                                          child: SafeArea(
                                            top: false,
                                            child: FiveItemMenuRail(
                                              items: items,
                                              selectedIndex: _active,
                                              onSelected: _select,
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
                      );
                    },
                  );
                },
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _gridTile(
    Map<String, dynamic> item,
    int index, {
    required bool wideCard,
  }) => _MenuProductCard(
    wideCard: wideCard,
    key: _gridTileKeys.putIfAbsent(_id(item), () => GlobalKey()),
    item: item,
    onTap: () {
      FocusScope.of(context).unfocus();
      _select(index);
    },
    quantity: _quantity(item, compact: true),
  );

  Widget _buildMenuFilters() {
    final appearance = context.heyLane;
    final search = TextField(
      controller: _search,
      onChanged: (value) => _filter(() => _query = value),
      style: HeyLaneType.input(color: appearance.text),
      decoration: InputDecoration(
        hintText: 'Search the menu',
        hintStyle: HeyLaneType.body(color: appearance.muted),
        prefixIcon: const Icon(Icons.search_rounded),
        suffixIcon: _query.isEmpty
            ? null
            : IconButton(
                tooltip: 'Clear search',
                icon: const Icon(Icons.close_rounded),
                onPressed: () {
                  _search.clear();
                  _filter(() => _query = '');
                },
              ),
        filled: true,
        fillColor: appearance.surfaceMuted,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide.none,
        ),
      ),
    );
    final diet = Wrap(
      spacing: 8,
      runSpacing: 4,
      children: [_dietFilterChip(isVeg: true), _dietFilterChip(isVeg: false)],
    );
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 8, 14, 4),
      child: LayoutBuilder(
        builder: (context, constraints) {
          if (constraints.maxWidth <
              MediaQuery.textScalerOf(context).scale(345)) {
            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [search, const SizedBox(height: 4), diet],
            );
          }
          return Row(
            children: [
              Expanded(child: search),
              const SizedBox(width: 8),
              diet,
            ],
          );
        },
      ),
    );
  }

  Widget _buildMenuGrid(
    Map<String, List<MapEntry<int, Map<String, dynamic>>>> grouped,
  ) {
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 920),
        child: LayoutBuilder(
          builder: (context, constraints) {
            const gap = 14.0;
            final minCardWidth = MediaQuery.textScalerOf(context).scale(120);
            final maxColumns = constraints.maxWidth >= 660 ? 3 : 2;
            final columns =
                ((constraints.maxWidth - 24 + gap) / (minCardWidth + gap))
                    .floor()
                    .clamp(1, maxColumns);
            return RefreshIndicator(
              onRefresh: widget.onRefresh,
              child: CustomScrollView(
                key: const PageStorageKey('menu-grid'),
                physics: const AlwaysScrollableScrollPhysics(),
                slivers: [
                  for (final entry in grouped.entries) ...[
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                entry.key,
                                style: HeyLaneType.title3(
                                  color: context.heyLane.text,
                                ),
                              ),
                            ),
                            Text(
                              '${entry.value.length}',
                              style: HeyLaneType.bodyS(
                                color: context.heyLane.muted,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    SliverPadding(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      sliver: SliverList.builder(
                        itemCount:
                            (entry.value.length + columns - 1) ~/ columns,
                        itemBuilder: (context, row) => Padding(
                          padding: const EdgeInsets.only(bottom: 18),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              for (
                                var column = 0;
                                column < columns;
                                column++
                              ) ...[
                                if (column > 0) const SizedBox(width: gap),
                                Expanded(
                                  child:
                                      row * columns + column <
                                          entry.value.length
                                      ? _gridTile(
                                          entry
                                              .value[row * columns + column]
                                              .value,
                                          entry
                                              .value[row * columns + column]
                                              .key,
                                          wideCard: columns == 1,
                                        )
                                      : const SizedBox.shrink(),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                  const SliverToBoxAdapter(child: SizedBox(height: 72)),
                ],
              ),
            );
          },
        ),
      ),
    );
  }

  Widget _dietFilterChip({required bool isVeg}) {
    final target = isVeg ? 'VEG' : 'NON_VEG';
    final selected = _dietFilter == target;
    return FilterChip(
      showCheckmark: false,
      selected: selected,
      avatar: Icon(
        isVeg ? Icons.circle : Icons.change_history_rounded,
        size: 16,
        color: isVeg ? const Color(0xFF15803D) : const Color(0xFFB91C1C),
      ),
      label: Text(isVeg ? 'Veg' : 'Non-Veg'),
      labelStyle: HeyLaneType.bodyS(color: context.heyLane.text),
      onSelected: (_) => _filter(() => _dietFilter = selected ? 'ALL' : target),
    );
  }

}

class _MenuProductCard extends StatelessWidget {
  const _MenuProductCard({
    required this.item,
    required this.onTap,
    required this.quantity,
    this.wideCard = false,
    super.key,
  });
  final Map<String, dynamic> item;
  final VoidCallback onTap;
  final Widget quantity;
  final bool wideCard;

  @override
  Widget build(BuildContext context) {
    final isDark = context.heyLane.isDark;
    final category = (item['categoryName'] ?? item['category'] ?? '')
        .toString()
        .trim();
    return Container(
      decoration: BoxDecoration(
        color: context.heyLane.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isDark
              ? Colors.white.withValues(alpha: 0.08)
              : const Color(0xFFE5ECE8),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.22 : 0.05),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AspectRatio(
                aspectRatio: wideCard ? 1.55 : 1.08,
                child: Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Positioned.fill(
                      child: ColoredBox(
                        color: isDark
                            ? const Color(0xFF1A2421)
                            : const Color(0xFFF3F6F4),
                        child: _MenuPhoto(
                          url: item['imageUrl']?.toString() ?? '',
                          fit: BoxFit.cover,
                        ),
                      ),
                    ),
                    Positioned(
                      top: 8,
                      right: 8,
                      child: Container(
                        padding: const EdgeInsets.all(3),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.9),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: _FoodSymbol(item: item),
                      ),
                    ),
                    if (item['isSwitchEligible'] == true)
                      Positioned(
                        top: 8,
                        left: 8,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFF102245),
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: const Text(
                            'SWITCH',
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.3,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ),
                    Positioned(bottom: 8, right: 8, child: quantity),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item['name']?.toString() ?? '',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                        letterSpacing: -0.2,
                        height: 1.22,
                        color: context.heyLane.text,
                      ),
                    ),
                    if (category.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Text(
                        category,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w500,
                          color: context.heyLane.muted,
                        ),
                      ),
                    ],
                    const SizedBox(height: 6),
                    _CompactMenuPrice(item: item),
                  ],
                ),
              ),
            ],
          ),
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

class _FoodSymbol extends StatelessWidget {
  const _FoodSymbol({required this.item});
  final Map<String, dynamic> item;

  @override
  Widget build(BuildContext context) {
    final preference =
        item['foodPreference']?.toString().trim().toLowerCase() ?? '';
    final nonVeg = preference.contains('non') || preference.contains('egg');
    final veg =
        !nonVeg && (preference == 'vegetarian' || preference == 'vegan');
    final isVeg = veg
        ? true
        : nonVeg
        ? false
        : item['isVeg'] as bool?;
    if (isVeg == null) return const SizedBox.shrink();
    final color = isVeg ? const Color(0xFF007F5F) : const Color(0xFFB53832);
    final label = preference == 'vegan'
        ? 'Vegan'
        : preference.contains('egg')
        ? 'Contains egg'
        : isVeg
        ? 'Vegetarian'
        : 'Non-vegetarian';
    return Tooltip(
      message: label,
      child: Semantics(
        label: label,
        child: Container(
          width: 23,
          height: 23,
          decoration: BoxDecoration(
            color: context.heyLane.surface,
            borderRadius: BorderRadius.circular(4),
            border: Border.all(color: color, width: 1.5),
          ),
          child: Icon(
            isVeg ? Icons.circle : Icons.change_history_rounded,
            size: isVeg ? 11 : 16,
            color: color,
          ),
        ),
      ),
    );
  }
}

class _CompactMenuPrice extends StatelessWidget {
  const _CompactMenuPrice({required this.item});
  final Map<String, dynamic> item;

  @override
  Widget build(BuildContext context) {
    final charged = _amount(item['price']);
    final price = _amount(item['discountedPrice']) ?? charged;
    final original = [
      _amount(item['sellingPrice']),
      _amount(item['originalPrice']),
      _amount(item['mrp']),
    ].whereType<double>().where((value) => value > 0).firstOrNull;
    final discounted = original != null && price != null && original > price;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (discounted) ...[
          Text(
            '${((original - price) / original * 100).round()}% OFF',
            style: TextStyle(
              color: context.heyLane.accent,
              fontSize: 14,
              height: 1.3,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 3),
        ],
        Wrap(
          spacing: 5,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            if (discounted)
              Text(
                _money(original),
                style: TextStyle(
                  color: context.heyLane.muted,
                  fontSize: 14,
                  decoration: TextDecoration.lineThrough,
                ),
              ),
            Text(
              price == null ? 'Price unavailable' : _money(price),
              style: TextStyle(
                color: context.heyLane.text,
                fontSize: 18,
                height: 1.2,
                fontWeight: FontWeight.w800,
              ),
            ),
          ],
        ),
        if (charged != null && price != null && (charged - price).abs() > .005)
          Text(
            '${_money(charged)} payable',
            style: TextStyle(fontSize: 13, color: context.heyLane.muted),
          ),
      ],
    );
  }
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
    final unitRate = _unitRate(item);
    final isDark = context.heyLane.isDark;
    final boxBg = isDark
        ? Colors.white.withValues(alpha: 0.06)
        : const Color(0xFFF3F6FA);
    final boxBorder = isDark
        ? Colors.white.withValues(alpha: 0.12)
        : Colors.black.withValues(alpha: 0.06);
    final labelColor = isDark ? Colors.white60 : const Color(0xFF64748B);
    final valueColor = isDark ? Colors.white : const Color(0xFF0F172A);
    final offPct = discounted
        ? ((original - displayedPrice) / original * 100).round()
        : 0;

    Widget infoTile({
      required IconData icon,
      required Color iconColor,
      required String label,
      required String value,
    }) => Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: boxBg,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: boxBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, size: 16, color: iconColor),
              const SizedBox(width: 6),
              Flexible(
                child: Text(label, style: HeyLaneType.bodyS(color: labelColor)),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: HeyLaneType.bodyL(
              color: valueColor,
            ).copyWith(fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );

    final servingTile = infoTile(
      icon: Icons.scale_outlined,
      iconColor: _blue,
      label: 'Serving Size',
      value: serving ?? 'Standard',
    );
    final dietaryTile = infoTile(
      icon: item['isVeg'] == false
          ? Icons.change_history_rounded
          : Icons.circle,
      iconColor: item['isVeg'] == false
          ? const Color(0xFFB91C1C)
          : const Color(0xFF15803D),
      label: 'Dietary',
      value: food,
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            color: boxBg,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: boxBorder),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                discounted ? 'Discount Price' : 'Price',
                style: HeyLaneType.bodyS(color: labelColor),
              ),
              const SizedBox(height: 4),
              Wrap(
                spacing: 8,
                runSpacing: 4,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Text(
                    displayedPrice == null
                        ? 'Not provided'
                        : _money(displayedPrice),
                    style: HeyLaneType.title2(
                      color: context.heyLane.accent,
                    ).copyWith(fontWeight: FontWeight.w800),
                  ),
                  if (discounted) ...[
                    Text(
                      _money(original),
                      style: HeyLaneType.bodyS(
                        color: labelColor,
                      ).copyWith(decoration: TextDecoration.lineThrough),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: boxBorder,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        '$offPct% OFF',
                        style: HeyLaneType.bodyS(color: context.heyLane.accent),
                      ),
                    ),
                  ],
                ],
              ),
              if (unitRate.isNotEmpty) ...[
                const SizedBox(height: 2),
                Text(unitRate, style: HeyLaneType.bodyS(color: labelColor)),
              ],
            ],
          ),
        ),
        if (charged != null &&
            displayedPrice != null &&
            (charged - displayedPrice).abs() > .005) ...[
          const SizedBox(height: 8),
          Text(
            'Payable: ${_money(charged)}',
            style: HeyLaneType.body(color: valueColor),
          ),
        ],
        const SizedBox(height: 10),
        LayoutBuilder(
          builder: (context, constraints) {
            if (constraints.maxWidth <
                MediaQuery.textScalerOf(context).scale(235)) {
              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [servingTile, const SizedBox(height: 8), dietaryTile],
              );
            }
            return Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(child: servingTile),
                const SizedBox(width: 8),
                Expanded(child: dietaryTile),
              ],
            );
          },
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

List<Widget> _ownerInfo(BuildContext context, Map<String, dynamic> item) {
  final rows = <String, String>{
    'Item type': item['itemType']?.toString() ?? '',
    'Brand': item['brand']?.toString() ?? '',
    'Ingredients': _strings(item['ingredients']).join(', '),
    'Customizations': _strings(item['customizations']).join(', '),
    'Available for': _strings(item['availableChannels']).join(', '),
  };
  final info = rows.entries
      .where((entry) => entry.value.trim().isNotEmpty)
      .map(
        (entry) => Padding(
          padding: const EdgeInsets.only(top: 14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                entry.key,
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: context.heyLane.text,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                entry.value,
                style: TextStyle(
                  fontSize: 15,
                  height: 1.5,
                  color: context.heyLane.secondaryText,
                ),
              ),
            ],
          ),
        ),
      )
      .toList();
  return [
    ...info,
    MenuNutritionSection(
      nutrition: MenuNutrition.fromJson(item['nutrition']),
      servingSize: (item['servingSize'] ?? item['unit'] ?? '').toString(),
    ),
  ];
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

class _DishStory extends StatefulWidget {
  const _DishStory({
    required this.item,
    required this.onCollapse,
    required this.onExpand,
    required this.onPullToGrid,
    required this.scrollVersion,
    required this.onDetails,
    required this.quantity,
    super.key,
  });
  final Map<String, dynamic> item;
  final VoidCallback onCollapse;
  final ValueChanged<double> onExpand;
  final ValueChanged<double> onPullToGrid;
  final int scrollVersion;
  final VoidCallback onDetails;
  final Widget quantity;

  @override
  State<_DishStory> createState() => _DishStoryState();
}

class _DishStoryState extends State<_DishStory> {
  double _topPullDistance = 0;
  bool _collapsingToGrid = false;
  bool _expandTriggered = false;

  void _resetPull() {
    if (_topPullDistance != 0) {
      _topPullDistance = 0;
      widget.onPullToGrid(0);
    }
  }

  void _handleTopPull(double delta) {
    if (_collapsingToGrid || delta <= 0) return;
    _topPullDistance += delta;
    widget.onPullToGrid(_topPullDistance);
    if (_topPullDistance >= 54) {
      _collapsingToGrid = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) widget.onCollapse();
      });
    }
  }

  @override
  void didUpdateWidget(covariant _DishStory oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.scrollVersion != widget.scrollVersion) {
      _topPullDistance = 0;
      _collapsingToGrid = false;
      _expandTriggered = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    final description = item['description']?.toString().trim() ?? '';
    final images = <String>{
      if (item['imageUrl']?.toString().trim().isNotEmpty ?? false)
        item['imageUrl'].toString(),
      if (item['galleryImages'] is List)
        ...(item['galleryImages'] as List).whereType<String>().where(
          (s) => s.trim().isNotEmpty,
        ),
    }.toList();
    final isDark = context.heyLane.isDark;
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(28),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.36 : 0.16),
            blurRadius: 28,
            offset: const Offset(0, 12),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(28),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
          child: Container(
            decoration: BoxDecoration(
              color: isDark
                  ? const Color(0xD9182026)
                  : Colors.white.withValues(alpha: 0.88),
              borderRadius: BorderRadius.circular(28),
              border: Border.all(
                color: isDark
                    ? Colors.white.withValues(alpha: 0.18)
                    : Colors.white.withValues(alpha: 0.85),
                width: 1.2,
              ),
            ),
            child: Material(
              color: Colors.transparent,
              child: Column(
        children: [
          Expanded(
            child: Listener(
              onPointerSignal: (event) {
                if (event is PointerScrollEvent && event.scrollDelta.dy < 0) {
                  _handleTopPull(-event.scrollDelta.dy);
                }
              },
              child: NotificationListener<ScrollNotification>(
                onNotification: (notification) {
                  if (notification.depth != 0) return false;
                  if (notification is ScrollStartNotification) {
                    _topPullDistance = 0;
                    _collapsingToGrid = false;
                  } else if (notification is OverscrollNotification) {
                    if (notification.metrics.pixels <= 0.5 &&
                        notification.overscroll < 0 &&
                        notification.dragDetails != null) {
                      _handleTopPull(-notification.overscroll);
                    } else if (!_expandTriggered &&
                        notification.metrics.pixels >=
                            notification.metrics.maxScrollExtent - 0.5 &&
                        notification.overscroll > 18 &&
                        notification.dragDetails != null) {
                      // Even for compact dishes with little overflow below the fold,
                      // scrolling further down opens the full dish detail sheet smoothly.
                      _expandTriggered = true;
                      WidgetsBinding.instance.addPostFrameCallback((_) {
                        if (mounted) {
                          widget.onExpand(notification.metrics.pixels);
                        }
                      });
                    }
                  } else if (notification is ScrollUpdateNotification) {
                    final delta = notification.scrollDelta ?? 0;
                    if (_topPullDistance > 0 && delta > 0) {
                      _topPullDistance = (_topPullDistance - delta).clamp(
                        0.0,
                        200.0,
                      );
                      widget.onPullToGrid(_topPullDistance);
                    }
                    if (!_expandTriggered &&
                        notification.metrics.pixels > 24 &&
                        delta > 0 &&
                        (notification.dragDetails != null ||
                            (notification.context != null &&
                                Scrollable.maybeOf(
                                      notification.context!,
                                    )?.position.userScrollDirection !=
                                    ScrollDirection.idle))) {
                      _expandTriggered = true;
                      WidgetsBinding.instance.addPostFrameCallback((_) {
                        if (mounted) {
                          widget.onExpand(notification.metrics.pixels);
                        }
                      });
                    }
                  } else if (notification is ScrollEndNotification) {
                    _expandTriggered = false;
                    if (!_collapsingToGrid) _resetPull();
                  }
                  return false;
                },
                child: CustomScrollView(
                  key: PageStorageKey(
                    'dish-${item['id']}-${widget.scrollVersion}',
                  ),
                  physics: const ClampingScrollPhysics(
                    parent: AlwaysScrollableScrollPhysics(),
                  ),
                  slivers: [
                    SliverToBoxAdapter(
                      child: LayoutBuilder(
                        builder: (context, constraints) => SizedBox(
                          height: (constraints.maxWidth * .68).clamp(
                            160.0,
                            240.0,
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
                                  onPressed: widget.onCollapse,
                                  style: IconButton.styleFrom(
                                    backgroundColor: Colors.white.withValues(
                                      alpha: .9,
                                    ),
                                  ),
                                  icon: const Icon(Icons.keyboard_arrow_down),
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
                            color: context.heyLane.surface,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  item['name']?.toString() ?? '',
                                  style: const TextStyle(
                                    fontSize: 23,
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
                                              borderRadius:
                                                  BorderRadius.circular(5),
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
                                  const SizedBox(height: 14),
                                  Container(
                                    width: double.infinity,
                                    padding: const EdgeInsets.all(12),
                                    decoration: BoxDecoration(
                                      color: context.heyLane.isDark
                                          ? Colors.white.withValues(alpha: 0.06)
                                          : const Color(0xFFF3F6FA),
                                      borderRadius: BorderRadius.circular(14),
                                      border: Border.all(
                                        color: context.heyLane.isDark
                                            ? Colors.white.withValues(alpha: 0.12)
                                            : Colors.black.withValues(alpha: 0.06),
                                      ),
                                    ),
                                    child: Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          'About this dish',
                                          style: TextStyle(
                                            fontSize: 11.5,
                                            fontWeight: FontWeight.w700,
                                            color: context.heyLane.muted,
                                          ),
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          description,
                                          style: TextStyle(
                                            fontSize: 16,
                                            height: 1.5,
                                            color: context.heyLane.text,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                                ..._ownerInfo(context, item),
                                const SizedBox(height: 18),
                                OutlinedButton.icon(
                                  onPressed: widget.onDetails,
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
          ),
          Container(
            padding: const EdgeInsets.fromLTRB(16, 10, 12, 12),
            color: context.heyLane.surface,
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
                widget.quantity,
              ],
            ),
          ),
        ],
      ),
            ),
          ),
        ),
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
    setState(() => _pullDistance = (_pullDistance + distance).clamp(0.0, 120.0));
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
    if (notification is ScrollStartNotification && _pullDistance != 0) {
      setState(() => _pullDistance = 0);
    }
    if (notification is OverscrollNotification &&
        notification.dragDetails != null &&
        notification.overscroll < 0) {
      _pullToCollapse(-notification.overscroll);
    }
    if (notification is ScrollEndNotification && !_closing && _pullDistance != 0) {
      setState(() => _pullDistance = 0);
    }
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
    final pullProgress = (_pullDistance / 180).clamp(0.0, 0.25);
    return Scaffold(
      backgroundColor: const Color(0xFFF8F9FC),
      body: AnimatedContainer(
        duration: const Duration(milliseconds: 120),
        curve: Curves.easeOutCubic,
        transform: Matrix4.identity()
          ..translateByDouble(0.0, _pullDistance * 0.35, 0.0, 1.0)
          ..scaleByDouble(
            1.0 - pullProgress * 0.25,
            1.0 - pullProgress * 0.25,
            1.0,
            1.0,
          ),
        transformAlignment: Alignment.topCenter,
        child: Listener(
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
                        color: context.heyLane.surface,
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
                          fontSize: 16,
                          height: 1.6,
                          color: Color(0xFF596174),
                        ),
                      ),
                    ],
                    const SizedBox(height: 20),
                    Container(
                      padding: const EdgeInsets.fromLTRB(18, 4, 18, 18),
                      decoration: BoxDecoration(
                        color: context.heyLane.surface,
                        borderRadius: BorderRadius.circular(18),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: _ownerInfo(context, _item),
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
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Container(
          padding: const EdgeInsets.fromLTRB(20, 12, 16, 14),
          decoration: BoxDecoration(
            color: context.heyLane.surface,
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
