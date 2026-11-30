import 'package:flutter/material.dart';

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
      return Stack(
        children: [
          Positioned.fill(
            child: ColoredBox(
              color: Colors.black.withValues(alpha: .3 * amount),
            ),
          ),
          Positioned.fromRect(
            rect: rect,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(22 * (1 - amount)),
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
                    opacity: amount,
                    child: RepaintBoundary(child: child),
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
