import 'package:scanloyal_customer/core/theme/flutter_material.dart';

abstract final class AppColors {
  // Primary (Deep Teal)
  static const Color primary = Color(0xFF0F766E);
  static const Color primaryDark = Color(0xFF005C55);
  static const Color onPrimary = Color(0xFFFFFFFF);
  static const Color primaryContainer = Color(0xFFE6F4F1);
  static const Color onPrimaryContainer = Color(0xFF064E3B);
  static const Color primaryFixed = Color(0xFF9CF2E8);
  static const Color primaryFixedDim = Color(0xFF80D5CB);

  // Loyalty Accent (Saffron)
  static const Color loyalty = Color(0xFFF59E0B);
  static const Color onLoyalty = Color(0xFFFFFFFF);
  static const Color loyaltyContainer = Color(0xFFFEF3C7);
  static const Color onLoyaltyContainer = Color(0xFF92400E);
  static const Color stampActive = Color(0xFFF59E0B);
  static const Color stampInactive = Color(0xFFE5E7EB);
  static const Color stampDashedBorder = Color(0xFFD1D5DB);

  // Offer Accent (Coral)
  static const Color offer = Color(0xFFE5484D);
  static const Color onOffer = Color(0xFFFFFFFF);
  static const Color offerContainer = Color(0xFFFEE2E2);
  static const Color onOfferContainer = Color(0xFF991B1B);

  // Surfaces & Backgrounds (Light)
  static const Color background = Color(0xFFFAFAF7);
  static const Color onBackground = Color(0xFF1A1C1B);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color onSurface = Color(0xFF111827);
  static const Color onSurfaceVariant = Color(0xFF3E4947);
  static const Color surfaceContainerLowest = Color(0xFFFFFFFF);
  static const Color surfaceContainerLow = Color(0xFFF4F4F1);
  static const Color surfaceContainer = Color(0xFFEEEEEB);
  static const Color surfaceContainerHigh = Color(0xFFE8E8E5);
  static const Color surfaceContainerHighest = Color(0xFFE2E3E0);
  static const Color surfaceDim = Color(0xFFDADAD7);

  // Neutrals & Utility
  static const Color textPrimary = Color(0xFF111827);
  static const Color textMuted = Color(0xFF6B7280);
  static const Color divider = Color(0xFFE5E7EB);
  static const Color outline = Color(0xFF6E7977);
  static const Color outlineVariant = Color(0xFFBDC9C6);

  // Feedback Colors
  static const Color success = Color(0xFF16A34A);
  static const Color onSuccess = Color(0xFFFFFFFF);
  static const Color successContainer = Color(0xFFDCFCE7);
  static const Color onSuccessContainer = Color(0xFF14532D);

  static const Color warning = Color(0xFFD97706);
  static const Color onWarning = Color(0xFFFFFFFF);
  static const Color warningContainer = Color(0xFFFEF3C7);
  static const Color onWarningContainer = Color(0xFF78350F);

  static const Color error = Color(0xFFBA1A1A);
  static const Color onError = Color(0xFFFFFFFF);
  static const Color errorContainer = Color(0xFFFFDAD6);
  static const Color onErrorContainer = Color(0xFF93000A);

  // Dark Palette
  static const Color darkBackground = Color(0xFF0F172A);
  static const Color darkSurface = Color(0xFF1E293B);
  static const Color darkSurfaceContainer = Color(0xFF334155);
  static const Color darkPrimary = Color(0xFF80D5CB);
  static const Color darkOnPrimary = Color(0xFF003733);
  static const Color darkPrimaryContainer = Color(0xFF0F766E);
  static const Color darkLoyalty = Color(0xFFFBBF24);
  static const Color darkOffer = Color(0xFFF87171);
  static const Color darkTextPrimary = Color(0xFFF8FAFC);
  static const Color darkTextMuted = Color(0xFF94A3B8);
  static const Color darkDivider = Color(0xFF334155);

  // Common aliases
  static const Color deepTeal = primary;
  static const Color saffron = loyalty;
  static const Color saffronDark = onLoyaltyContainer;
  static const Color coral = offer;
  static const Color canvas = background;
  static const Color surfaceLight = surface;
  static const Color textSecondary = textMuted;
  static const Color saffronLight = loyaltyContainer;
  static const Color secondary = loyalty;
  static const Color surfaceVariant = surfaceContainerHighest;
}
