import 'package:scanloyal_customer/core/theme/flutter_material.dart';

/// HeyLane motion tokens (single source of truth: tokens.json).
abstract class HeyLaneMotion {
  // Durations in milliseconds
  static const Duration instant = Duration(milliseconds: 100);
  static const Duration fast = Duration(milliseconds: 180);
  static const Duration base = Duration(milliseconds: 240);
  static const Duration slow = Duration(milliseconds: 400);
  static const Duration splash = Duration(milliseconds: 1200);

  // Easing curves matching cubic-bezier in tokens.json:
  // standard: cubic-bezier(0.2, 0, 0, 1)
  static const Cubic standard = Cubic(0.2, 0.0, 0.0, 1.0);

  // out: cubic-bezier(0.215, 0.61, 0.355, 1)
  static const Cubic easeOut = Cubic(0.215, 0.61, 0.355, 1.0);

  // inOut: cubic-bezier(0.65, 0, 0.35, 1)
  static const Cubic easeInOut = Cubic(0.65, 0.0, 0.35, 1.0);
}
