import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/widgets/money_text.dart';

class RateOptionTile extends StatelessWidget {
  const RateOptionTile({
    super.key,
    required this.planName,
    required this.description,
    required this.price,
    this.isSelected = false,
    this.onSelect,
    this.freeCancellation = true,
  });

  final String planName;
  final String description;
  final num price;
  final bool isSelected;
  final VoidCallback? onSelect;
  final bool freeCancellation;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onSelect,
      child: Container(
        decoration: BoxDecoration(
          color: isSelected ? AppColors.primaryContainer.withValues(alpha: 0.2) : AppColors.surface,
          borderRadius: AppRadius.cardBorder,
          border: Border.all(
            color: isSelected ? AppColors.primary : AppColors.divider,
            width: isSelected ? 2 : 1,
          ),
        ),
        padding: AppSpacing.card,
        child: Row(
          children: [
            Icon(
              isSelected ? Icons.radio_button_checked : Icons.radio_button_off,
              color: isSelected ? AppColors.primary : AppColors.textMuted,
              size: 22,
            ),
            const SizedBox(width: AppSpacing.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    planName,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    description,
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppColors.textMuted,
                    ),
                  ),
                  if (freeCancellation) ...[
                    const SizedBox(height: 4),
                    const Row(
                      children: [
                        Icon(Icons.check_circle_outline_rounded, size: 12, color: AppColors.success),
                        SizedBox(width: 4),
                        Text(
                          'Free Cancellation available',
                          style: TextStyle(
                            fontSize: 11,
                            color: AppColors.success,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
            MoneyText(
              amount: price,
              fontSize: 15,
              color: AppColors.primary,
            ),
          ],
        ),
      ),
    );
  }
}
