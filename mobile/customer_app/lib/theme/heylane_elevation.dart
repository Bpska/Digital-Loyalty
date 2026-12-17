import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';

/// HeyLane elevation tokens (single source of truth: tokens.json).
/// Four levels:
/// 1. card: hairline only (use Container with border / BoxBorder)
/// 2. raised: hairline + 14/32 shadow (rgba(11,51,40,0.14))
/// 3. floating: hairline + 14/34 shadow (rgba(11,51,40,0.20))
/// 4. pin: hairline + 6/14 shadow (rgba(0,0,0,0.25))
/// 5. passCard: deep shadow 20/40 (rgba(11,51,40,0.35))
abstract class HeyLaneElevation {
  // Border hairline for cards
  static const BorderSide hairlineBorderSide = BorderSide(
    color: HeyLaneColors.hairline,
    width: 1.0,
  );

  static const Border hairlineBorder = Border.fromBorderSide(
    hairlineBorderSide,
  );

  // Shadows
  static const List<BoxShadow> raised = [
    BoxShadow(
      color: Color(0x240B3328), // rgba(11,51,40,0.14)
      offset: Offset(0, 14),
      blurRadius: 32,
      spreadRadius: 0,
    ),
  ];

  static const List<BoxShadow> floating = [
    BoxShadow(
      color: Color(0x330B3328), // rgba(11,51,40,0.20)
      offset: Offset(0, 14),
      blurRadius: 34,
      spreadRadius: 0,
    ),
  ];

  static const List<BoxShadow> pin = [
    BoxShadow(
      color: Color(0x40000000), // rgba(0,0,0,0.25)
      offset: Offset(0, 6),
      blurRadius: 14,
      spreadRadius: 0,
    ),
  ];

  static const List<BoxShadow> passCard = [
    BoxShadow(
      color: Color(0x590B3328), // rgba(11,51,40,0.35)
      offset: Offset(0, 20),
      blurRadius: 40,
      spreadRadius: 0,
    ),
  ];

  /// BoxDecoration helper for standard cards
  static BoxDecoration cardDecoration(
    BuildContext context, {
    Color? color,
    BorderRadiusGeometry? borderRadius,
  }) => BoxDecoration(
    color: color ?? context.heyLane.surface,
    border: Border.all(color: context.heyLane.border),
    borderRadius: borderRadius,
  );

  /// BoxDecoration helper for raised cards
  static BoxDecoration raisedDecoration(
    BuildContext context, {
    Color? color,
    BorderRadiusGeometry? borderRadius,
  }) => BoxDecoration(
    color: color ?? context.heyLane.surface,
    border: Border.all(
      color: context.heyLane.adaptive(
        const Color(0x0F0B3328),
        HeyLaneAppearance.darkOutline,
      ),
    ),
    boxShadow: raised,
    borderRadius: borderRadius,
  );

  /// BoxDecoration helper for floating elements (tab bar, map controls)
  static BoxDecoration floatingDecoration(
    BuildContext context, {
    Color? color,
    BorderRadiusGeometry? borderRadius,
  }) => BoxDecoration(
    color: color ?? context.heyLane.surface,
    border: Border.all(
      color: context.heyLane.adaptive(
        const Color(0x140B3328),
        HeyLaneAppearance.darkOutline,
      ),
    ),
    boxShadow: floating,
    borderRadius: borderRadius,
  );
}
