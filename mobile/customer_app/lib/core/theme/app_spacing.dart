import 'package:scanloyal_customer/core/theme/flutter_material.dart';

abstract final class AppSpacing {
  static const double xxs = 4.0;
  static const double xs = 8.0;
  static const double sm = 12.0;
  static const double md = 16.0;
  static const double lg = 24.0;
  static const double xl = 32.0;
  static const double xxl = 48.0;

  // Layout Boundaries
  static const double screenMargin = 16.0;
  static const double screenMarginExpanded = 24.0;
  static const double gutter = 16.0;
  static const double gutterCompact = 12.0;
  static const double cardPadding = 16.0;
  static const double minTouchTarget = 48.0;

  // EdgeInsets presets
  static const EdgeInsets page = EdgeInsets.all(screenMargin);
  static const EdgeInsets pageHorizontal = EdgeInsets.symmetric(horizontal: screenMargin);
  static const EdgeInsets card = EdgeInsets.all(cardPadding);
  static const EdgeInsets button = EdgeInsets.symmetric(horizontal: 24.0, vertical: 14.0);
  static const EdgeInsets chip = EdgeInsets.symmetric(horizontal: 14.0, vertical: 6.0);
  static const EdgeInsets badge = EdgeInsets.symmetric(horizontal: 8.0, vertical: 4.0);
}
