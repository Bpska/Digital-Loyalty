import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';
import 'package:scanloyal_customer/core/theme/custom_theme_extension.dart';

class PointsBadge extends StatelessWidget {
  const PointsBadge({
    super.key,
    required this.points,
    this.iconSize = 14,
    this.fontSize = 11,
    this.showIcon = true,
  });

  final int points;
  final double iconSize;
  final double fontSize;
  final bool showIcon;

  @override
  Widget build(BuildContext context) {
    final customColors = context.customColors;

    return Container(
      padding: AppSpacing.badge,
      decoration: BoxDecoration(
        color: customColors.loyaltyContainer,
        borderRadius: AppRadius.pillBorder,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (showIcon) ...[
            Icon(
              Icons.monetization_on_rounded,
              size: iconSize,
              color: customColors.loyalty,
            ),
            const SizedBox(width: 3),
          ],
          Text(
            '$points PTS',
            style: AppTypography.monoNumeric(
              fontSize: fontSize,
              fontWeight: FontWeight.w700,
              color: customColors.onLoyaltyContainer,
            ),
          ),
        ],
      ),
    );
  }
}
