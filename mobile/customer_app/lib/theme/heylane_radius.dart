import 'package:scanloyal_customer/core/theme/flutter_material.dart';

/// HeyLane corner radius tokens (single source of truth: tokens.json).
abstract class HeyLaneRadius {
  static const double xs = 8.0;
  static const double s = 12.0;
  static const double m = 16.0;
  static const double l = 20.0;
  static const double xl = 24.0;
  static const double xxl = 28.0;
  static const double full = 999.0;

  // Convenient BorderRadius helpers
  static const BorderRadius borderXs = BorderRadius.all(Radius.circular(xs));
  static const BorderRadius borderS = BorderRadius.all(Radius.circular(s));
  static const BorderRadius borderM = BorderRadius.all(Radius.circular(m));
  static const BorderRadius borderL = BorderRadius.all(Radius.circular(l));
  static const BorderRadius borderXl = BorderRadius.all(Radius.circular(xl));
  static const BorderRadius borderXxl = BorderRadius.all(Radius.circular(xxl));
  static const BorderRadius borderFull = BorderRadius.all(Radius.circular(full));

  // Sheet top radius
  static const BorderRadius sheetTop = BorderRadius.vertical(top: Radius.circular(xxl));
}
