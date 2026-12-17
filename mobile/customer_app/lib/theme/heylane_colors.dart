import 'package:scanloyal_customer/core/theme/flutter_material.dart';

/// HeyLane color tokens (single source of truth: tokens.json).
/// Never hardcode colors outside this class.
abstract class HeyLaneColors {
  // Brand
  static const Color night = Color(0xFF0B3328);
  static const Color nightDeep = Color(0xFF071E18);
  static const Color nightSurface = Color(0xFF12332A);
  static const Color nightSoft = Color(0xFF1B4237);
  static const Color emerald = Color(0xFF007F5F);
  static const Color emeraldDark = Color(0xFF00654B);
  static const Color emeraldTint = Color(0xFFE3F0EA);
  static const Color gold = Color(0xFFF5B321);
  static const Color goldTint = Color(0xFFFDF1D3);
  static const Color goldInk = Color(0xFF6B4700);
  static const Color sos = Color(0xFFB53832);

  // Neutral
  static const Color ink = Color(0xFF0D1714);
  static const Color ink2 = Color(0xFF3E4A45);
  static const Color ink3 = Color(0xFF4A5752);
  static const Color ink4 = Color(0xFF6B746F);
  static const Color paper = Color(0xFFF4F3EE);
  static const Color paper2 = Color(0xFFEFEDE5);
  static const Color segment = Color(0xFFE9E6DC);
  static const Color track = Color(0xFFEDEBE4);
  static const Color line = Color(0xFFE3E1D9);
  static const Color white = Color(0xFFFFFFFF);
  static const Color hairline = Color(0x1A0B3328); // rgba(11, 51, 40, 0.10)
  static const Color hairlineStrong = Color(0x240B3328); // rgba(11, 51, 40, 0.14)

  // On-dark
  static const Color textOnDark = Color(0xFFF4F3EE);
  static const Color textSoftOnDark = Color(0xFFCFE0D8);
  static const Color textMutedOnDark = Color(0xFFA9C4B9);
  static const Color hairlineOnDark = Color(0x1FF4F3EE); // rgba(244, 243, 238, 0.12)
  static const Color openGreen = Color(0xFF5FE0A8);

  // Status
  static const Color open = Color(0xFF007F5F);
  static const Color badge = Color(0xFFC8352E);
  static const Color danger = Color(0xFFB53832);

  // Avatar palette
  static const List<Color> avatar = [
    Color(0xFF007F5F),
    Color(0xFF8A5A00),
    Color(0xFF0B3328),
    Color(0xFF3E4A45),
    Color(0xFF6B4700),
  ];
}
