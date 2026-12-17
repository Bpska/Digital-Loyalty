import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

/// Five visible slots, with the selected dish centered at the top of an arc.
class FiveItemMenuRail extends StatefulWidget {
  const FiveItemMenuRail({
    required this.items,
    required this.selectedIndex,
    required this.onSelected,
    super.key,
  });
  final List<Map<String, dynamic>> items;
  final int selectedIndex;
  final Future<void> Function(int index) onSelected;
  @override
  State<FiveItemMenuRail> createState() => _FiveItemMenuRailState();
}

class _FiveItemMenuRailState extends State<FiveItemMenuRail> {
  late final _pages = PageController(
    initialPage: widget.selectedIndex,
    viewportFraction: .2,
  );
  bool _syncing = false;
  bool _selecting = false;
  int _revision = 0;

  @override
  void didUpdateWidget(covariant FiveItemMenuRail oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.selectedIndex != widget.selectedIndex && !_selecting) {
      _sync(widget.selectedIndex);
    }
  }

  Future<void> _sync(int index) async {
    if (!_pages.hasClients || (_pages.page! - index).abs() < .001) return;
    final revision = ++_revision;
    _syncing = true;
    await _pages.animateToPage(
      index,
      duration: const Duration(milliseconds: 320),
      curve: Curves.easeOutCubic,
    );
    if (mounted && revision == _revision) _syncing = false;
  }

  Future<void> _select(int index) async {
    if (_selecting) return;
    _selecting = true;
    await widget.onSelected(index);
    if (!mounted) return;
    _selecting = false;
    // The parent may have scheduled its selected-index rebuild in the callback.
    // Read that updated value after layout, rather than returning to the old one.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _sync(widget.selectedIndex);
    });
  }

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 108,
    child: LayoutBuilder(
      builder: (context, constraints) =>
          NotificationListener<ScrollEndNotification>(
            onNotification: (notification) {
              if (notification.depth == 0 &&
                  !_syncing &&
                  !_selecting &&
                  _pages.hasClients) {
                final index = _pages.page!.round().clamp(
                  0,
                  widget.items.length - 1,
                );
                if (index != widget.selectedIndex) _select(index);
              }
              return false;
            },
            child: PageView.builder(
              key: const ValueKey('five-item-menu-rail'),
              controller: _pages,
              itemCount: widget.items.length,
              itemBuilder: (_, index) => AnimatedBuilder(
                animation: _pages,
                builder: (_, child) {
                  final page =
                      _pages.hasClients && _pages.position.haveDimensions
                      ? _pages.page ?? widget.selectedIndex.toDouble()
                      : widget.selectedIndex.toDouble();
                  final distance = (index - page).abs().clamp(0.0, 2.0);
                  final selected = distance < .5;
                  final slot = constraints.maxWidth / 5;
                  final diameter =
                      ((slot - 8).clamp(32.0, 64.0) -
                              16 * distance.clamp(0.0, 1.0))
                          .clamp(24.0, 64.0);
                  return Padding(
                    padding: EdgeInsets.only(top: 4 + distance * 16),
                    child: Align(
                      alignment: Alignment.topCenter,
                      child: Semantics(
                        label: 'Select ${widget.items[index]['name']}',
                        selected: selected,
                        button: true,
                        child: GestureDetector(
                          onTap: () => _select(index),
                          child: Container(
                            key: ValueKey(
                              'menu-thumb-${widget.items[index]['id']}',
                            ),
                            width: diameter,
                            height: diameter,
                            padding: const EdgeInsets.all(3),
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: selected ? Colors.white : Colors.white24,
                              border: Border.all(
                                color: selected
                                    ? Colors.white
                                    : Colors.transparent,
                                width: 2,
                              ),
                              boxShadow: selected
                                  ? const [
                                      BoxShadow(
                                        color: Colors.black26,
                                        blurRadius: 10,
                                        offset: Offset(0, 3),
                                      ),
                                    ]
                                  : [],
                            ),
                            child: ClipOval(
                              child:
                                  (widget.items[index]['imageUrl']
                                          ?.toString()
                                          .trim()
                                          .isNotEmpty ??
                                      false)
                                  ? HeyLaneNetworkImage(
                                      url: widget.items[index]['imageUrl']
                                          .toString(),
                                    )
                                  : const ColoredBox(color: Color(0xFFF1F2F5)),
                            ),
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
    ),
  );
}
