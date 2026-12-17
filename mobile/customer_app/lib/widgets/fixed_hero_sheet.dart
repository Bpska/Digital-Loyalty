import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/widgets/scroll_title_reveal.dart';

/// The hero frame stays in place while a rounded content sheet scrolls over it.
/// Its child remains live, so a photo carousel continues animating behind it.
class FixedHeroSheet extends StatefulWidget {
  const FixedHeroSheet({
    required this.hero,
    required this.child,
    required this.heroHeight,
    this.bottomPadding = 0,
    this.titleReveal,
    super.key,
  });

  final Widget hero;
  final Widget child;
  final double heroHeight;
  final double bottomPadding;

  final ScrollTitleReveal? titleReveal;

  @override
  State<FixedHeroSheet> createState() => _FixedHeroSheetState();
}

class _FixedHeroSheetState extends State<FixedHeroSheet> {
  final _scroll = ScrollController();
  @override
  void initState() {
    super.initState();
    _scroll.addListener(_updateTitle);
  }

  void _updateTitle() => widget.titleReveal?.updateScroll(_scroll.offset);
  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    widget.titleReveal?.heroHeight = widget.heroHeight;
    Widget sheet = _buildSheet();
    if (widget.titleReveal != null) {
      sheet = TitleCutoutSheet(reveal: widget.titleReveal!, child: sheet);
    }
    return Stack(
      key: widget.titleReveal?.frameKey,
      children: [
        Positioned(
          top: 0,
          left: 0,
          right: 0,
          height: widget.heroHeight,
          child: widget.hero,
        ),
        SingleChildScrollView(
          controller: _scroll,
          hitTestBehavior: HitTestBehavior.translucent,
          physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics(),
          ),
          child: Column(
            children: [
              SizedBox(height: widget.heroHeight - 24),
              sheet,
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildSheet() => Container(
    width: double.infinity,
    padding: EdgeInsets.only(top: 16, bottom: widget.bottomPadding),
    decoration: BoxDecoration(
      color: context.heyLane.adaptive(const Color(0xFFFBF6F1), HeyLaneAppearance.darkBackground),
      borderRadius: const BorderRadius.vertical(top: Radius.circular(30)),
      boxShadow: const [
        BoxShadow(
          color: Color(0x24000000),
          blurRadius: 24,
          offset: Offset(0, -6),
        ),
      ],
    ),
    child: Column(
      children: [
        Container(
          width: 38,
          height: 4,
          decoration: BoxDecoration(
            color: context.heyLane.adaptive(const Color(0xFFD4DCD5), HeyLaneAppearance.darkOutline),
            borderRadius: BorderRadius.circular(8),
          ),
        ),
        const SizedBox(height: 16),
        widget.child,
      ],
    ),
  );
}
