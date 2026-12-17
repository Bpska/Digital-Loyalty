import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';

/// Colors for themed surfaces and their content. Brand accents and artwork
/// that already carry their own foreground colors use [HeyLaneColors].
class HeyLaneAppearance {
  const HeyLaneAppearance(this.isDark);

  final bool isDark;

  static const darkBackground = Color(0xFF101715);
  static const darkSurface = Color(0xFF19221F);
  static const darkRaised = Color(0xFF222D28);
  static const darkText = Color(0xFFF0F4F1);
  static const darkMuted = Color(0xFFB1C0B7);
  static const darkOutline = Color(0xFF34443C);
  static const darkAccent = Color(0xFF81DEB5);

  Color adaptive(Color light, Color dark) => isDark ? dark : light;

  List<Color> get glassPillColors => isDark
      ? const [Color(0xF2222D28), Color(0xD919221F)]
      : const [Color(0xEFFFFFFF), Color(0xB8E1EEE5)];

  Color get glassPillBorder => adaptive(const Color(0xF2FFFFFF), darkOutline);

  Color get background => adaptive(HeyLaneColors.paper, darkBackground);
  Color get surface => adaptive(HeyLaneColors.white, darkSurface);
  Color get surfaceMuted => adaptive(HeyLaneColors.paper2, darkRaised);
  Color get text => adaptive(HeyLaneColors.ink, darkText);
  Color get secondaryText => adaptive(HeyLaneColors.ink2, darkMuted);
  Color get muted => adaptive(HeyLaneColors.ink3, darkMuted);
  Color get subtle => adaptive(HeyLaneColors.ink4, const Color(0xFF9CADA3));
  Color get border => adaptive(HeyLaneColors.hairline, darkOutline);
  Color get divider => adaptive(HeyLaneColors.line, darkOutline);
  Color get strongBorder => adaptive(HeyLaneColors.hairlineStrong, darkOutline);
  Color get segment => adaptive(HeyLaneColors.segment, darkRaised);
  Color get track => adaptive(HeyLaneColors.track, darkRaised);
  Color get selection =>
      adaptive(HeyLaneColors.emeraldTint, const Color(0xFF243B31));
  Color get accent => adaptive(HeyLaneColors.emerald, darkAccent);
}

extension HeyLaneAppearanceContext on BuildContext {
  HeyLaneAppearance get heyLane =>
      HeyLaneAppearance(Theme.of(this).brightness == Brightness.dark);
}
