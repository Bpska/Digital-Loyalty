import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';

/// HeyLane typography tokens (single source of truth: tokens.json).
/// Display: "Bricolage Grotesque" (via GoogleFonts)
/// Text: "Geist" (bundled locally in assets/fonts/ with system fallback)
/// Odia fallback: "Noto Sans Oriya" (via GoogleFonts)
/// Rule: Text inputs must NEVER be below 16pt (prevents iOS auto-zoom).
abstract class HeyLaneType {
  static const String textFamily = 'Geist';
  static const fontFallback = ['Noto Sans Oriya', 'Nirmala UI', 'Kalinga'];

  // Display font styles (Bricolage Grotesque)
  static TextStyle displayXl({Color color = HeyLaneColors.ink}) =>
      GoogleFonts.bricolageGrotesque(
        textStyle: const TextStyle(fontFamilyFallback: fontFallback),
        fontSize: 44,
        height: 44 / 44,
        fontWeight: FontWeight.w700,
        letterSpacing: 44 * -0.03,
        color: color,
      );

  static TextStyle displayL({Color color = HeyLaneColors.ink}) =>
      GoogleFonts.bricolageGrotesque(
        textStyle: const TextStyle(fontFamilyFallback: fontFallback),
        fontSize: 34,
        height: 38 / 34,
        fontWeight: FontWeight.w600,
        letterSpacing: 34 * -0.02,
        color: color,
      );

  static TextStyle title1({Color color = HeyLaneColors.ink}) =>
      GoogleFonts.bricolageGrotesque(
        textStyle: const TextStyle(fontFamilyFallback: fontFallback),
        fontSize: 28,
        height: 32 / 28,
        fontWeight: FontWeight.w600,
        letterSpacing: 28 * -0.02,
        color: color,
      );

  static TextStyle title2({Color color = HeyLaneColors.ink}) =>
      GoogleFonts.bricolageGrotesque(
        textStyle: const TextStyle(fontFamilyFallback: fontFallback),
        fontSize: 22,
        height: 26 / 22,
        fontWeight: FontWeight.w600,
        letterSpacing: 22 * -0.01,
        color: color,
      );

  static TextStyle title3({Color color = HeyLaneColors.ink}) =>
      GoogleFonts.bricolageGrotesque(
        textStyle: const TextStyle(fontFamilyFallback: fontFallback),
        fontSize: 20,
        height: 24 / 20,
        fontWeight: FontWeight.w600,
        letterSpacing: 20 * -0.01,
        color: color,
      );

  static TextStyle quote({Color color = HeyLaneColors.ink}) =>
      GoogleFonts.bricolageGrotesque(
        textStyle: const TextStyle(fontFamilyFallback: fontFallback),
        fontSize: 24,
        height: 31 / 24,
        fontWeight: FontWeight.w500,
        letterSpacing: 24 * -0.01,
        color: color,
      );

  // Text font styles (Geist)
  static TextStyle bodyL({Color color = HeyLaneColors.ink}) => TextStyle(
        fontFamily: textFamily,
        fontFamilyFallback: fontFallback,
        fontSize: 16,
        height: 24 / 16,
        fontWeight: FontWeight.w400,
        color: color,
      );

  static TextStyle body({Color color = HeyLaneColors.ink}) => TextStyle(
        fontFamily: textFamily,
        fontFamilyFallback: fontFallback,
        fontSize: 15,
        height: 22 / 15,
        fontWeight: FontWeight.w400,
        color: color,
      );

  static TextStyle bodyS({Color color = HeyLaneColors.ink}) => TextStyle(
        fontFamily: textFamily,
        fontFamilyFallback: fontFallback,
        fontSize: 14,
        height: 20 / 14,
        fontWeight: FontWeight.w400,
        color: color,
      );

  static TextStyle label({Color color = HeyLaneColors.ink}) => TextStyle(
        fontFamily: textFamily,
        fontFamilyFallback: fontFallback,
        fontSize: 13,
        height: 18 / 13,
        fontWeight: FontWeight.w600,
        color: color,
      );

  static TextStyle caption({Color color = HeyLaneColors.ink3}) => TextStyle(
        fontFamily: textFamily,
        fontFamilyFallback: fontFallback,
        fontSize: 12,
        height: 16 / 12,
        fontWeight: FontWeight.w400,
        color: color,
      );

  static TextStyle overline({Color color = HeyLaneColors.ink3}) => TextStyle(
        fontFamily: textFamily,
        fontFamilyFallback: fontFallback,
        fontSize: 12,
        height: 16 / 12,
        fontWeight: FontWeight.w700,
        letterSpacing: 12 * 0.08,
        color: color,
      );

  static TextStyle tab({Color color = HeyLaneColors.ink3, bool active = false}) => TextStyle(
        fontFamily: textFamily,
        fontFamilyFallback: fontFallback,
        fontSize: 11,
        height: 14 / 11,
        fontWeight: active ? FontWeight.w600 : FontWeight.w500,
        color: color,
      );

  /// Always 16pt or larger (iOS zoom prevention).
  static TextStyle input({Color color = HeyLaneColors.ink}) => TextStyle(
        fontFamily: textFamily,
        fontFamilyFallback: fontFallback,
        fontSize: 16,
        height: 22 / 16,
        fontWeight: FontWeight.w400,
        color: color,
      );

  /// Odia fallback text style using Noto Sans Oriya
  static TextStyle odiaFallback({
    required double fontSize,
    double? height,
    FontWeight fontWeight = FontWeight.w400,
    Color color = HeyLaneColors.ink,
  }) =>
      GoogleFonts.notoSansOriya(
        fontSize: fontSize,
        height: height,
        fontWeight: fontWeight,
        color: color,
      );
}
