import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_shadows.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/widgets/points_badge.dart';

class RewardCard extends StatelessWidget {
  const RewardCard({
    super.key,
    required this.title,
    required this.merchantName,
    required this.pointsRequired,
    required this.userPoints,
    this.onUnlock,
  });

  final String title;
  final String merchantName;
  final int pointsRequired;
  final int userPoints;
  final VoidCallback? onUnlock;

  bool get canUnlock => userPoints >= pointsRequired;
  double get progress => (userPoints / pointsRequired).clamp(0.0, 1.0);

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: AppRadius.cardBorder,
        boxShadow: AppShadows.level1,
        border: Border.all(color: AppColors.divider),
      ),
      padding: AppSpacing.card,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      merchantName,
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppColors.textMuted,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      title,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
                        color: AppColors.textPrimary,
                      ),
                    ),
                  ],
                ),
              ),
              PointsBadge(points: pointsRequired),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
          ClipRRect(
            borderRadius: AppRadius.pillBorder,
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 6,
              backgroundColor: AppColors.surfaceContainer,
              valueColor: AlwaysStoppedAnimation<Color>(
                canUnlock ? AppColors.success : AppColors.loyalty,
              ),
            ),
          ),
          const SizedBox(height: 6),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                context.tr("{0} / {1} points", {'0': userPoints, '1': pointsRequired}),
                style: const TextStyle(fontSize: 11, color: AppColors.textMuted),
              ),
              Text(
                canUnlock
                    ? 'Ready to unlock!'
                    : '${pointsRequired - userPoints} more needed',
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: canUnlock ? AppColors.success : AppColors.loyalty,
                ),
              ),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          SizedBox(
            width: double.infinity,
            height: 38,
            child: FilledButton(
              onPressed: canUnlock ? onUnlock : null,
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.loyalty,
                disabledBackgroundColor: AppColors.surfaceContainer,
                padding: EdgeInsets.zero,
              ),
              child: Text(
                canUnlock ? 'Unlock Reward' : 'Keep Earning',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w700,
                  color: Colors.white,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
