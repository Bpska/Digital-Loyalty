import 'package:scanloyal_customer/core/theme/flutter_material.dart';

abstract final class AppRadius {
  static const double sm = 4.0;
  static const double md = 8.0;
  static const double input = 12.0;
  static const double card = 16.0;
  static const double modal = 24.0;
  static const double pill = 9999.0;
  static const double lg = card; // 16.0
  static const double xl = modal; // 24.0
  static const double full = pill; // 9999.0

  // BorderRadius presets
  static const BorderRadius smBorder = BorderRadius.all(Radius.circular(sm));
  static const BorderRadius mdBorder = BorderRadius.all(Radius.circular(md));
  static const BorderRadius inputBorder = BorderRadius.all(Radius.circular(input));
  static const BorderRadius cardBorder = BorderRadius.all(Radius.circular(card));
  static const BorderRadius modalTopBorder = BorderRadius.only(
    topLeft: Radius.circular(modal),
    topRight: Radius.circular(modal),
  );
  static const BorderRadius pillBorder = BorderRadius.all(Radius.circular(pill));
  static const BorderRadius buttonBorder = mdBorder;
  static const BorderRadius fullBorder = pillBorder;
}
