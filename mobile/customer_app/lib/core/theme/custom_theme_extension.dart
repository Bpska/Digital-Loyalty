import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/theme/app_colors.dart';

@immutable
class AppCustomColors extends ThemeExtension<AppCustomColors> {
  const AppCustomColors({
    required this.loyalty,
    required this.onLoyalty,
    required this.loyaltyContainer,
    required this.onLoyaltyContainer,
    required this.offer,
    required this.onOffer,
    required this.offerContainer,
    required this.onOfferContainer,
    required this.stampActive,
    required this.stampInactive,
    required this.stampBorder,
    required this.success,
    required this.successContainer,
    required this.warning,
    required this.warningContainer,
    required this.textMuted,
    required this.divider,
  });

  final Color loyalty;
  final Color onLoyalty;
  final Color loyaltyContainer;
  final Color onLoyaltyContainer;
  final Color offer;
  final Color onOffer;
  final Color offerContainer;
  final Color onOfferContainer;
  final Color stampActive;
  final Color stampInactive;
  final Color stampBorder;
  final Color success;
  final Color successContainer;
  final Color warning;
  final Color warningContainer;
  final Color textMuted;
  final Color divider;

  static const light = AppCustomColors(
    loyalty: AppColors.loyalty,
    onLoyalty: AppColors.onLoyalty,
    loyaltyContainer: AppColors.loyaltyContainer,
    onLoyaltyContainer: AppColors.onLoyaltyContainer,
    offer: AppColors.offer,
    onOffer: AppColors.onOffer,
    offerContainer: AppColors.offerContainer,
    onOfferContainer: AppColors.onOfferContainer,
    stampActive: AppColors.stampActive,
    stampInactive: AppColors.stampInactive,
    stampBorder: AppColors.stampDashedBorder,
    success: AppColors.success,
    successContainer: AppColors.successContainer,
    warning: AppColors.warning,
    warningContainer: AppColors.warningContainer,
    textMuted: AppColors.textMuted,
    divider: AppColors.divider,
  );

  static const dark = AppCustomColors(
    loyalty: AppColors.darkLoyalty,
    onLoyalty: Color(0xFF451A03),
    loyaltyContainer: Color(0xFF78350F),
    onLoyaltyContainer: Color(0xFFFEF3C7),
    offer: AppColors.darkOffer,
    onOffer: Color(0xFF450A0A),
    offerContainer: Color(0xFF7F1D1D),
    onOfferContainer: Color(0xFFFEE2E2),
    stampActive: AppColors.darkLoyalty,
    stampInactive: Color(0xFF334155),
    stampBorder: Color(0xFF475569),
    success: Color(0xFF4ADE80),
    successContainer: Color(0xFF14532D),
    warning: Color(0xFFFBBF24),
    warningContainer: Color(0xFF78350F),
    textMuted: AppColors.darkTextMuted,
    divider: AppColors.darkDivider,
  );

  @override
  AppCustomColors copyWith({
    Color? loyalty,
    Color? onLoyalty,
    Color? loyaltyContainer,
    Color? onLoyaltyContainer,
    Color? offer,
    Color? onOffer,
    Color? offerContainer,
    Color? onOfferContainer,
    Color? stampActive,
    Color? stampInactive,
    Color? stampBorder,
    Color? success,
    Color? successContainer,
    Color? warning,
    Color? warningContainer,
    Color? textMuted,
    Color? divider,
  }) {
    return AppCustomColors(
      loyalty: loyalty ?? this.loyalty,
      onLoyalty: onLoyalty ?? this.onLoyalty,
      loyaltyContainer: loyaltyContainer ?? this.loyaltyContainer,
      onLoyaltyContainer: onLoyaltyContainer ?? this.onLoyaltyContainer,
      offer: offer ?? this.offer,
      onOffer: onOffer ?? this.onOffer,
      offerContainer: offerContainer ?? this.offerContainer,
      onOfferContainer: onOfferContainer ?? this.onOfferContainer,
      stampActive: stampActive ?? this.stampActive,
      stampInactive: stampInactive ?? this.stampInactive,
      stampBorder: stampBorder ?? this.stampBorder,
      success: success ?? this.success,
      successContainer: successContainer ?? this.successContainer,
      warning: warning ?? this.warning,
      warningContainer: warningContainer ?? this.warningContainer,
      textMuted: textMuted ?? this.textMuted,
      divider: divider ?? this.divider,
    );
  }

  @override
  AppCustomColors lerp(ThemeExtension<AppCustomColors>? other, double t) {
    if (other is! AppCustomColors) return this;
    return AppCustomColors(
      loyalty: Color.lerp(loyalty, other.loyalty, t)!,
      onLoyalty: Color.lerp(onLoyalty, other.onLoyalty, t)!,
      loyaltyContainer: Color.lerp(loyaltyContainer, other.loyaltyContainer, t)!,
      onLoyaltyContainer: Color.lerp(onLoyaltyContainer, other.onLoyaltyContainer, t)!,
      offer: Color.lerp(offer, other.offer, t)!,
      onOffer: Color.lerp(onOffer, other.onOffer, t)!,
      offerContainer: Color.lerp(offerContainer, other.offerContainer, t)!,
      onOfferContainer: Color.lerp(onOfferContainer, other.onOfferContainer, t)!,
      stampActive: Color.lerp(stampActive, other.stampActive, t)!,
      stampInactive: Color.lerp(stampInactive, other.stampInactive, t)!,
      stampBorder: Color.lerp(stampBorder, other.stampBorder, t)!,
      success: Color.lerp(success, other.success, t)!,
      successContainer: Color.lerp(successContainer, other.successContainer, t)!,
      warning: Color.lerp(warning, other.warning, t)!,
      warningContainer: Color.lerp(warningContainer, other.warningContainer, t)!,
      textMuted: Color.lerp(textMuted, other.textMuted, t)!,
      divider: Color.lerp(divider, other.divider, t)!,
    );
  }
}

extension AppThemeExtension on BuildContext {
  AppCustomColors get customColors =>
      Theme.of(this).extension<AppCustomColors>() ?? AppCustomColors.light;
}
