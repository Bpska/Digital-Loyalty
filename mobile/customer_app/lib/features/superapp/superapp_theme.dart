import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

/// Grab-inspired strict visual design system tokens
class SuperAppTheme {
  SuperAppTheme._();

  // 1. Strict Brand Colors
  static const Color primaryEmerald = Color(0xFF00B14F);
  static const Color darkHeaderGreen = Color(0xFF00693E);
  static const Color topBarPastelTeal = Color(0xFFE0F7FA);
  static const Color squircleMintTint = Color(0xFFE8F8F2);
  static const Color warmYellowDeal = Color(0xFFFFD600);
  static const Color vibrantOrangeDeal = Color(0xFFFF5722);

  // Neutral Colors
  static const Color backgroundLight = Color(0xFFF7F9FA);
  static const Color surfaceWhite = Color(0xFFFFFFFF);
  static const Color textDark = Color(0xFF1F2937);
  static const Color textMuted = Color(0xFF6B7280);
  static const Color textLight = Color(0xFF9CA3AF);
  static const Color dividerColor = Color(0xFFE5E7EB);
  static const Color goldStar = Color(0xFFFFB800);

  // Common Shapes & Radii
  static const double cardRadius = 18.0;
  static final BorderRadius cardBorderRadius = BorderRadius.circular(cardRadius);
  static const ShapeBorder pillShape = StadiumBorder();

  // Soft Card Elevation Shadows
  static final List<BoxShadow> softShadow = [
    BoxShadow(
      color: Colors.black.withOpacity(0.05),
      blurRadius: 10,
      offset: const Offset(0, 4),
    ),
  ];

  static final List<BoxShadow> glowShadowEmerald = [
    BoxShadow(
      color: primaryEmerald.withOpacity(0.25),
      blurRadius: 12,
      offset: const Offset(0, 4),
    ),
  ];

  static final List<BoxShadow> glowShadowOrange = [
    BoxShadow(
      color: vibrantOrangeDeal.withOpacity(0.30),
      blurRadius: 10,
      offset: const Offset(0, 4),
    ),
  ];

  // Typography - Plus Jakarta Sans with fallbacks
  static TextStyle get headlineLarge => GoogleFonts.plusJakartaSans(
        fontSize: 26,
        fontWeight: FontWeight.w800,
        color: textDark,
        letterSpacing: -0.5,
      );

  static TextStyle get headlineMedium => GoogleFonts.plusJakartaSans(
        fontSize: 20,
        fontWeight: FontWeight.w700,
        color: textDark,
        letterSpacing: -0.3,
      );

  static TextStyle get titleLarge => GoogleFonts.plusJakartaSans(
        fontSize: 16,
        fontWeight: FontWeight.w700,
        color: textDark,
      );

  static TextStyle get titleMedium => GoogleFonts.plusJakartaSans(
        fontSize: 14,
        fontWeight: FontWeight.w600,
        color: textDark,
      );

  static TextStyle get bodyMedium => GoogleFonts.plusJakartaSans(
        fontSize: 13,
        fontWeight: FontWeight.w500,
        color: textDark,
      );

  static TextStyle get bodySmall => GoogleFonts.plusJakartaSans(
        fontSize: 12,
        fontWeight: FontWeight.w400,
        color: textMuted,
      );

  static TextStyle get labelSmall => GoogleFonts.plusJakartaSans(
        fontSize: 11,
        fontWeight: FontWeight.w600,
        letterSpacing: 0.2,
      );

  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      scaffoldBackgroundColor: backgroundLight,
      colorScheme: ColorScheme.fromSeed(
        seedColor: primaryEmerald,
        primary: primaryEmerald,
        surface: surfaceWhite,
      ),
      textTheme: GoogleFonts.plusJakartaSansTextTheme(),
    );
  }
}
