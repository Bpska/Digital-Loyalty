import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/custom_theme_extension.dart';

class StampGrid extends StatelessWidget {
  const StampGrid({
    super.key,
    required this.totalStamps,
    required this.earnedStamps,
    this.rewardDescription = 'Free Coffee on 8th visit',
    this.columns = 4,
  });

  final int totalStamps;
  final int earnedStamps;
  final String rewardDescription;
  final int columns;

  @override
  Widget build(BuildContext context) {
    final customColors = context.customColors;

    return Container(
      padding: AppSpacing.card,
      decoration: BoxDecoration(
        color: customColors.loyaltyContainer.withValues(alpha: 0.3),
        borderRadius: AppRadius.cardBorder,
        border: Border.all(
          color: customColors.loyalty.withValues(alpha: 0.3),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Stamp Card ($earnedStamps / $totalStamps)',
                style: const TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 14,
                  color: AppColors.textPrimary,
                ),
              ),
              Text(
                '${totalStamps - earnedStamps} to unlock',
                style: TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 12,
                  color: customColors.onLoyaltyContainer,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: totalStamps,
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: columns,
              crossAxisSpacing: AppSpacing.sm,
              mainAxisSpacing: AppSpacing.sm,
              childAspectRatio: 1.0,
            ),
            itemBuilder: (context, index) {
              final isEarned = index < earnedStamps;
              final isLast = index == totalStamps - 1;

              return Container(
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: isEarned
                      ? customColors.loyalty
                      : AppColors.surface,
                  border: Border.all(
                    color: isEarned
                        ? customColors.loyalty
                        : customColors.stampBorder,
                    width: 1.5,
                  ),
                ),
                child: Center(
                  child: isEarned
                      ? const Icon(
                          Icons.verified_rounded,
                          color: Colors.white,
                          size: 24,
                        )
                      : isLast
                          ? Icon(
                              Icons.card_giftcard_rounded,
                              color: customColors.loyalty,
                              size: 22,
                            )
                          : Text(
                              '${index + 1}',
                              style: const TextStyle(
                                color: AppColors.textMuted,
                                fontWeight: FontWeight.w600,
                                fontSize: 13,
                              ),
                            ),
                ),
              );
            },
          ),
          if (rewardDescription.isNotEmpty) ...[
            const SizedBox(height: AppSpacing.md),
            Row(
              children: [
                Icon(
                  Icons.card_giftcard_rounded,
                  size: 16,
                  color: customColors.loyalty,
                ),
                const SizedBox(width: AppSpacing.xs),
                Expanded(
                  child: Text(
                    rewardDescription,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textPrimary,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
