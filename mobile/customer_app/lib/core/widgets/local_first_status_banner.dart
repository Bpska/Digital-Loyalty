import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/cache/local_first_resource.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/theme/app_typography.dart';

/// Reusable non-blocking status indicator for local-first screens.
/// Keeps fresh, refreshing, stale, offline, and empty states distinct.
class LocalFirstStatusBanner extends StatelessWidget {
  const LocalFirstStatusBanner({
    super.key,
    required this.status,
    this.lastUpdated,
    this.onRefresh,
    this.informationalNotice = 'Balances and availability are informational.',
  });

  final ResourceStatus status;
  final DateTime? lastUpdated;
  final VoidCallback? onRefresh;
  final String informationalNotice;

  @override
  Widget build(BuildContext context) {
    if (status == ResourceStatus.fresh || status == ResourceStatus.loading) {
      return const SizedBox.shrink();
    }

    Color bgColor;
    Color textColor;
    IconData icon;
    String label;

    switch (status) {
      case ResourceStatus.refreshing:
        bgColor = AppColors.primary.withValues(alpha: 0.08);
        textColor = AppColors.primary;
        icon = Icons.sync_rounded;
        label = 'Updating in background...';
        break;
      case ResourceStatus.offline:
        bgColor = const Color(0xFFFFF3CD);
        textColor = const Color(0xFF856404);
        icon = Icons.cloud_off_rounded;
        label = 'Offline mode • $informationalNotice';
        break;
      case ResourceStatus.stale:
        bgColor = AppColors.surfaceVariant.withValues(alpha: 0.6);
        textColor = AppColors.textSecondary;
        icon = Icons.history_rounded;
        final timeStr = _formatTime(lastUpdated);
        label = 'Cached ($timeStr) • Tap to refresh';
        break;
      case ResourceStatus.empty:
        return const SizedBox.shrink();
      case ResourceStatus.error:
        bgColor = AppColors.error.withValues(alpha: 0.1);
        textColor = AppColors.error;
        icon = Icons.error_outline_rounded;
        label = 'Could not reach server • Showing saved data';
        break;
      default:
        return const SizedBox.shrink();
    }

    return Container(
      margin: const EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: AppSpacing.xs,
      ),
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.sm,
        vertical: 6,
      ),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(AppRadius.sm),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.max,
        children: [
          if (status == ResourceStatus.refreshing)
            const SizedBox(
              width: 14,
              height: 14,
              child: CircularProgressIndicator(
                strokeWidth: 2,
                color: AppColors.primary,
              ),
            )
          else
            Icon(icon, size: 14, color: textColor),
          const SizedBox(width: AppSpacing.xs),
          Expanded(
            child: Text(
              label,
              style: AppTypography.bodySmall.copyWith(
                color: textColor,
                fontSize: 11,
                fontWeight: FontWeight.w500,
              ),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          if (onRefresh != null && status != ResourceStatus.refreshing)
            GestureDetector(
              onTap: onRefresh,
              child: Icon(
                Icons.refresh_rounded,
                size: 14,
                color: textColor,
              ),
            ),
        ],
      ),
    );
  }

  String _formatTime(DateTime? dt) {
    if (dt == null) return 'earlier';
    final diff = DateTime.now().difference(dt);
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    return '${diff.inDays}d ago';
  }
}
