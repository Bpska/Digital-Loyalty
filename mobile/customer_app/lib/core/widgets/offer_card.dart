import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/image/image_url_optimizer.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';
import 'package:scanloyal_customer/core/theme/app_radius.dart';
import 'package:scanloyal_customer/core/theme/app_shadows.dart';
import 'package:scanloyal_customer/core/theme/app_spacing.dart';
import 'package:scanloyal_customer/core/widgets/app_network_image.dart';
import 'package:scanloyal_customer/core/widgets/offer_badge.dart';

class OfferCard extends StatelessWidget {
  const OfferCard({
    super.key,
    required this.merchantName,
    required this.title,
    required this.badgeText,
    required this.validUntil,
    this.merchantLogoUrl,
    this.onClaim,
  });

  final String merchantName;
  final String title;
  final String badgeText;
  final String validUntil;
  final String? merchantLogoUrl;
  final VoidCallback? onClaim;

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
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: AppColors.primaryContainer,
                  borderRadius: AppRadius.smBorder,
                ),
                clipBehavior: Clip.antiAlias,
                child: merchantLogoUrl != null && merchantLogoUrl!.isNotEmpty
                    ? AppNetworkImage(
                        imageUrl: merchantLogoUrl,
                        width: 36,
                        height: 36,
                        category: ImageCategory.logo,
                        fallbackIcon: Icons.store_rounded,
                      )
                    : const Icon(
                        Icons.store_rounded,
                        color: AppColors.primary,
                        size: 20,
                      ),
              ),
              const SizedBox(width: AppSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      merchantName,
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textMuted,
                      ),
                    ),
                    Text(
                      validUntil,
                      style: const TextStyle(
                        fontSize: 11,
                        color: AppColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
              OfferBadge(text: badgeText),
            ],
          ),
          const SizedBox(height: AppSpacing.sm),
          Text(
            title,
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w700,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: AppSpacing.sm),
          SizedBox(
            width: double.infinity,
            height: 38,
            child: FilledButton(
              onPressed: onClaim,
              style: FilledButton.styleFrom(
                backgroundColor: AppColors.primary,
                padding: EdgeInsets.zero,
              ),
              child: const Text(
                'Claim Offer',
                style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
