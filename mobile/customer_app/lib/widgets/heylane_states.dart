import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';

/// SkeletonLoader: Shimmer rectangles matching layout for loads >1s.
class HeyLaneSkeletonLoader extends StatefulWidget {
  final double width;
  final double height;
  final BorderRadius borderRadius;

  const HeyLaneSkeletonLoader({
    super.key,
    required this.width,
    required this.height,
    this.borderRadius = HeyLaneRadius.borderM,
  });

  @override
  State<HeyLaneSkeletonLoader> createState() => _HeyLaneSkeletonLoaderState();
}

class _HeyLaneSkeletonLoaderState extends State<HeyLaneSkeletonLoader>
    with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _animation;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..repeat(reverse: true);

    _animation = Tween<double>(begin: 0.35, end: 0.85).animate(
      CurvedAnimation(parent: _controller, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _animation,
      builder: (context, child) {
        return Container(
          width: widget.width,
          height: widget.height,
          decoration: BoxDecoration(
            color: context.heyLane.segment.withValues(alpha: _animation.value),
            borderRadius: widget.borderRadius,
          ),
        );
      },
    );
  }
}

/// EmptyState: Icon + Heading + Body + single primary button.
/// Rule: No colourful cartoon illustrations.
class HeyLaneEmptyState extends StatelessWidget {
  final HeyLaneIconName icon;
  final String heading;
  final String body;
  final String? buttonLabel;
  final VoidCallback? onButtonPressed;

  const HeyLaneEmptyState({
    super.key,
    required this.icon,
    required this.heading,
    required this.body,
    this.buttonLabel,
    this.onButtonPressed,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: HeyLaneSpacing.screenMargin * 1.5),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                color: context.heyLane.surface,
                shape: BoxShape.circle,
                border: Border.fromBorderSide(
                  BorderSide(color: context.heyLane.border),
                ),
              ),
              child: Center(
                child: HeyLaneIcon(icon, size: 32, color: context.heyLane.muted),
              ),
            ),
            const SizedBox(height: HeyLaneSpacing.s4),
            Text(
              context.tr(heading),
              textAlign: TextAlign.center,
              style: HeyLaneType.title2(color: context.heyLane.text),
            ),
            const SizedBox(height: HeyLaneSpacing.s2),
            Text(
              context.tr(body),
              textAlign: TextAlign.center,
              style: HeyLaneType.body(color: context.heyLane.muted),
            ),
            if (buttonLabel != null && onButtonPressed != null) ...[
              const SizedBox(height: HeyLaneSpacing.s6),
              HeyLaneButton.primary(
                label: buttonLabel!,
                onPressed: onButtonPressed,
                fullWidth: false,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// ErrorState: Explain what happened, offer retry. Never blame the user.
class HeyLaneErrorState extends StatelessWidget {
  final String message;
  final VoidCallback onRetry;

  const HeyLaneErrorState({
    super.key,
    required this.message,
    required this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(HeyLaneSpacing.screenMargin),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: HeyLaneColors.goldTint,
                shape: BoxShape.circle,
              ),
              child: const Center(
                child: HeyLaneIcon(HeyLaneIconName.uiInfo, size: 28, color: HeyLaneColors.goldInk),
              ),
            ),
            const SizedBox(height: HeyLaneSpacing.s4),
            Text(
              context.tr('Could not load updates'),
              style: HeyLaneType.title2(color: context.heyLane.text),
            ),
            const SizedBox(height: HeyLaneSpacing.s2),
            Text(
              message,
              textAlign: TextAlign.center,
              style: HeyLaneType.body(color: context.heyLane.muted),
            ),
            const SizedBox(height: HeyLaneSpacing.s6),
            HeyLaneButton.secondary(
              label: context.tr('Try again'),
              onPressed: onRetry,
              fullWidth: false,
            ),
          ],
        ),
      ),
    );
  }
}

/// OfflineBanner: Top banner indicating offline mode. Cached content stays readable below.
class HeyLaneOfflineBanner extends StatelessWidget {
  final VoidCallback? onRetry;

  const HeyLaneOfflineBanner({
    super.key,
    this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
      decoration: const BoxDecoration(
        color: HeyLaneColors.goldTint,
        border: Border(bottom: BorderSide(color: HeyLaneColors.gold)),
      ),
      child: Row(
        children: [
          const HeyLaneIcon(HeyLaneIconName.uiInfo, size: 18, color: HeyLaneColors.goldInk),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              context.tr('Offline — Showing cached neighborhood pass and places'),
              style: HeyLaneType.caption(color: HeyLaneColors.goldInk).copyWith(fontWeight: FontWeight.w600),
            ),
          ),
          if (onRetry != null)
            GestureDetector(
              onTap: onRetry,
              child: Text(
                context.tr('Retry'),
                style: HeyLaneType.caption(color: HeyLaneColors.goldInk).copyWith(
                  fontWeight: FontWeight.w700,
                  decoration: TextDecoration.underline,
                ),
              ),
            ),
        ],
      ),
    );
  }
}
