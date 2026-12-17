import 'package:scanloyal_customer/core/theme/flutter_material.dart';

abstract final class AppShadows {
  // Level 1: Default Card & List Item
  static const List<BoxShadow> level1 = [
    BoxShadow(
      color: Color.fromRGBO(17, 24, 39, 0.06),
      offset: Offset(0, 1),
      blurRadius: 3,
    ),
    BoxShadow(
      color: Color.fromRGBO(17, 24, 39, 0.04),
      offset: Offset(0, 1),
      blurRadius: 2,
    ),
  ];

  // Level 2: Scrolled App Bar & Floating Chips
  static const List<BoxShadow> level2 = [
    BoxShadow(
      color: Color.fromRGBO(17, 24, 39, 0.07),
      offset: Offset(0, 4),
      blurRadius: 6,
      spreadRadius: -1,
    ),
    BoxShadow(
      color: Color.fromRGBO(17, 24, 39, 0.05),
      offset: Offset(0, 2),
      blurRadius: 4,
      spreadRadius: -2,
    ),
  ];

  // Level 3: Bottom Navigation Bar & Modals
  static const List<BoxShadow> level3 = [
    BoxShadow(
      color: Color.fromRGBO(17, 24, 39, 0.08),
      offset: Offset(0, -2),
      blurRadius: 15,
      spreadRadius: -3,
    ),
    BoxShadow(
      color: Color.fromRGBO(17, 24, 39, 0.03),
      offset: Offset(0, 4),
      blurRadius: 6,
      spreadRadius: -4,
    ),
  ];

  // Level 4: Floating Action Buttons & Bottom Sheets
  static const List<BoxShadow> level4 = [
    BoxShadow(
      color: Color.fromRGBO(17, 24, 39, 0.10),
      offset: Offset(0, 10),
      blurRadius: 25,
      spreadRadius: -5,
    ),
    BoxShadow(
      color: Color.fromRGBO(17, 24, 39, 0.04),
      offset: Offset(0, 8),
      blurRadius: 10,
      spreadRadius: -6,
    ),
  ];

  // Common aliases
  static const List<BoxShadow> card = level1;
  static const List<BoxShadow> subtle = level1;
  static const List<BoxShadow> floating = level2;
}
