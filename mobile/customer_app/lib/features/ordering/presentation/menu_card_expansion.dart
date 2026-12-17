import 'package:scanloyal_customer/core/theme/flutter_material.dart';

/// Changes only the card's clip and transform during a transition. The detail
/// page keeps its full-screen layout, avoiding text reflow on every frame.
class MenuCardExpansion extends StatelessWidget {
  const MenuCardExpansion({
    required this.progress,
    required this.source,
    required this.child,
    super.key,
  });
  final double progress;
  final Rect? source;
  final Widget child;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (_, constraints) {
      final full = Offset.zero & constraints.biggest;
      final amount = progress.clamp(0.0, 1.0);
      final rect = Rect.lerp(source ?? full.deflate(24), full, amount)!;
      // Card container appears smoothly right away without ghosted double-exposure,
      // while the full-screen details cross-fade cleanly across the glide.
      final shellFade = Curves.easeOut.transform((amount * 3.5).clamp(0.0, 1.0));
      final contentFade = Curves.easeOutCubic.transform(
        ((amount - 0.06) * 1.45).clamp(0.0, 1.0),
      );
      final radius = 22 * (1 - amount);
      return Stack(
        children: [
          Positioned.fill(
            child: ColoredBox(
              color: Colors.black.withValues(alpha: .46 * amount),
            ),
          ),
          Positioned.fromRect(
            rect: rect,
            child: Opacity(
              opacity: shellFade,
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: const Color(0xFFF8F9FC),
                  borderRadius: BorderRadius.circular(radius),
                  boxShadow: amount > 0 && amount < 1
                      ? [
                          BoxShadow(
                            color: Colors.black.withValues(
                              alpha: .26 * (1 - amount),
                            ),
                            blurRadius: 32 * (1 - amount),
                            spreadRadius: 2 * (1 - amount),
                            offset: Offset(0, 12 * (1 - amount)),
                          ),
                        ]
                      : const [],
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(radius),
                  child: OverflowBox(
                    alignment: Alignment.topLeft,
                    minWidth: full.width,
                    maxWidth: full.width,
                    minHeight: full.height,
                    maxHeight: full.height,
                    child: Transform.scale(
                      scale: rect.width / full.width,
                      alignment: Alignment.topLeft,
                      child: Opacity(
                        opacity: contentFade,
                        child: RepaintBoundary(child: child),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      );
    },
  );
}
