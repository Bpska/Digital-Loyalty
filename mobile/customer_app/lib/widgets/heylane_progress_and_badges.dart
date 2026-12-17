import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';

/// ProgressBar: 6–8 tall on track #EDEBE4. Emerald fill on light, gold on dark.
class HeyLaneProgressBar extends StatelessWidget {
  final double value; // 0.0 to 1.0
  final bool onDark;
  final double height;

  const HeyLaneProgressBar({
    super.key,
    required this.value,
    this.onDark = false,
    this.height = 7.0,
  });

  @override
  Widget build(BuildContext context) {
    final trackColor = onDark ? const Color(0x2912332A) : context.heyLane.track;
    final fillColor = onDark ? HeyLaneColors.gold : HeyLaneColors.emerald;

    return Container(
      height: height,
      decoration: BoxDecoration(
        color: trackColor,
        borderRadius: HeyLaneRadius.borderFull,
      ),
      child: FractionallySizedBox(
        alignment: Alignment.centerLeft,
        widthFactor: value.clamp(0.0, 1.0),
        child: Container(
          decoration: BoxDecoration(
            color: fillColor,
            borderRadius: HeyLaneRadius.borderFull,
          ),
        ),
      ),
    );
  }
}

/// CountBadge: Red #C8352E, unread only.
class HeyLaneCountBadge extends StatelessWidget {
  final int count;

  const HeyLaneCountBadge({
    super.key,
    required this.count,
  });

  @override
  Widget build(BuildContext context) {
    if (count <= 0) return const SizedBox.shrink();

    return Container(
      height: 16,
      constraints: const BoxConstraints(minWidth: 16),
      padding: const EdgeInsets.symmetric(horizontal: 4),
      decoration: BoxDecoration(
        color: HeyLaneColors.badge, // #C8352E
        borderRadius: HeyLaneRadius.borderFull,
      ),
      alignment: Alignment.center,
      child: Text(
        count > 99 ? '99+' : count.toString(),
        style: const TextStyle(
          fontFamily: 'Geist',
          fontSize: 10,
          fontWeight: FontWeight.w700,
          color: HeyLaneColors.white,
        ),
      ),
    );
  }
}

/// SoonBadge: Gold pill, "SOON". Rides only.
class HeyLaneSoonBadge extends StatelessWidget {
  const HeyLaneSoonBadge({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: HeyLaneColors.goldTint,
        borderRadius: HeyLaneRadius.borderFull,
        border: Border.all(color: HeyLaneColors.gold),
      ),
      child:  Text(
        context.tr('SOON'),
        style: TextStyle(
          fontFamily: 'Geist',
          fontSize: 10,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.5,
          color: HeyLaneColors.goldInk,
        ),
      ),
    );
  }
}

/// SampleBadge: Small neutral pill, "Sample". On any example data.
class HeyLaneSampleBadge extends StatelessWidget {
  const HeyLaneSampleBadge({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: context.heyLane.segment,
        borderRadius: HeyLaneRadius.borderXs,
      ),
      child:  Text(
        context.tr('Sample'),
        style: TextStyle(
          fontFamily: 'Geist',
          fontSize: 10,
          fontWeight: FontWeight.w500,
          color: context.heyLane.subtle,
        ),
      ),
    );
  }
}
