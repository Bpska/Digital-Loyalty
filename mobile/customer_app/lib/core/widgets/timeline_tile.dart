import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';

class AppTimelineTile extends StatelessWidget {
  const AppTimelineTile({
    super.key,
    required this.title,
    this.subtitle,
    this.timestamp,
    required this.isFirst,
    required this.isLast,
    required this.isCompleted,
    required this.isActive,
  });

  final String title;
  final String? subtitle;
  final String? timestamp;
  final bool isFirst;
  final bool isLast;
  final bool isCompleted;
  final bool isActive;

  @override
  Widget build(BuildContext context) {
    final nodeColor = isCompleted
        ? AppColors.primary
        : isActive
            ? AppColors.loyalty
            : AppColors.divider;

    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Step Line and Node
          SizedBox(
            width: 32,
            child: Column(
              children: [
                if (!isFirst)
                  Container(
                    width: 2,
                    height: 12,
                    color: isCompleted ? AppColors.primary : AppColors.divider,
                  )
                else
                  const SizedBox(height: 12),
                Container(
                  width: 20,
                  height: 20,
                  decoration: BoxDecoration(
                    color: nodeColor,
                    shape: BoxShape.circle,
                  ),
                  child: Center(
                    child: isCompleted
                        ? const Icon(Icons.check, size: 12, color: Colors.white)
                        : isActive
                            ? Container(
                                width: 8,
                                height: 8,
                                decoration: const BoxDecoration(
                                  color: Colors.white,
                                  shape: BoxShape.circle,
                                ),
                              )
                            : null,
                  ),
                ),
                if (!isLast)
                  Expanded(
                    child: Container(
                      width: 2,
                      color: isCompleted ? AppColors.primary : AppColors.divider,
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(width: AppSpacing.sm),

          // Content
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(bottom: AppSpacing.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        title,
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: isActive || isCompleted ? FontWeight.w700 : FontWeight.w500,
                          color: isActive || isCompleted ? AppColors.textPrimary : AppColors.textMuted,
                        ),
                      ),
                      if (timestamp != null)
                        Text(
                          timestamp!,
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppColors.textMuted,
                          ),
                        ),
                    ],
                  ),
                  if (subtitle != null) ...[
                    const SizedBox(height: 2),
                    Text(
                      subtitle!,
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
