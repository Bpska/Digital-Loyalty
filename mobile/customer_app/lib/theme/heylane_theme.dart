import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';

/// HeyLane complete theme data builder.
/// Based purely on tokens.json:
/// - Scaffold background is paper (#F4F3EE)
/// - Primary color is emerald (#007F5F)
/// - No default Material 3 purple/blue colors leaking
abstract class HeyLaneTheme {
  static Widget readableText(BuildContext context, Widget child) {
    final media = MediaQuery.of(context);
    return MediaQuery(
      data: media.copyWith(textScaler: _HeyLaneTextScaler(media.textScaler)),
      child: child,
    );
  }

  static ThemeData get lightTheme {
    final baseColorScheme = ColorScheme.light(
      primary: HeyLaneColors.emerald,
      onPrimary: HeyLaneColors.white,
      primaryContainer: HeyLaneColors.emeraldTint,
      onPrimaryContainer: HeyLaneColors.emeraldDark,
      secondary: HeyLaneColors.gold,
      onSecondary: HeyLaneColors.ink,
      secondaryContainer: HeyLaneColors.goldTint,
      onSecondaryContainer: HeyLaneColors.goldInk,
      surface: HeyLaneColors.white,
      onSurface: HeyLaneColors.ink,
      error: HeyLaneColors.danger,
      onError: HeyLaneColors.white,
      outline: HeyLaneColors.hairline,
      outlineVariant: HeyLaneColors.line,
    );

    return ThemeData(
      useMaterial3: true,
      materialTapTargetSize: MaterialTapTargetSize.padded,
      visualDensity: VisualDensity.standard,
      scaffoldBackgroundColor: HeyLaneColors.paper,
      colorScheme: baseColorScheme,
      canvasColor: HeyLaneColors.paper,
      dividerColor: HeyLaneColors.line,
      splashColor: Colors.transparent,
      highlightColor: Colors.transparent,
      appBarTheme: const AppBarTheme(
        backgroundColor: HeyLaneColors.paper,
        foregroundColor: HeyLaneColors.ink,
        elevation: 0,
        centerTitle: false,
        scrolledUnderElevation: 0,
        systemOverlayStyle: SystemUiOverlayStyle.dark,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: HeyLaneColors.white,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
        hintStyle: HeyLaneType.body(color: HeyLaneColors.ink4),
        labelStyle: HeyLaneType.body(color: HeyLaneColors.ink3),
        errorStyle: HeyLaneType.caption(color: HeyLaneColors.danger),
        border: OutlineInputBorder(
          borderRadius: HeyLaneRadius.borderM,
          borderSide: const BorderSide(
            color: HeyLaneColors.hairline,
            width: 1.0,
          ),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: HeyLaneRadius.borderM,
          borderSide: const BorderSide(
            color: HeyLaneColors.hairline,
            width: 1.0,
          ),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: HeyLaneRadius.borderM,
          borderSide: const BorderSide(
            color: HeyLaneColors.emerald,
            width: 1.5,
          ),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: HeyLaneRadius.borderM,
          borderSide: const BorderSide(color: HeyLaneColors.danger, width: 1.0),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: HeyLaneRadius.borderM,
          borderSide: const BorderSide(color: HeyLaneColors.danger, width: 1.5),
        ),
      ),
      cardTheme: CardThemeData(
        color: HeyLaneColors.white,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: HeyLaneRadius.borderL,
          side: const BorderSide(color: HeyLaneColors.hairline, width: 1.0),
        ),
        margin: EdgeInsets.zero,
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: HeyLaneColors.night,
          foregroundColor: HeyLaneColors.white,
          minimumSize: const Size(48, 48),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          shape: RoundedRectangleBorder(borderRadius: HeyLaneRadius.borderM),
          elevation: 0,
          textStyle: HeyLaneType.label(color: HeyLaneColors.white),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: HeyLaneColors.ink,
          minimumSize: const Size(48, 48),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          side: const BorderSide(color: HeyLaneColors.hairline, width: 1.0),
          shape: RoundedRectangleBorder(borderRadius: HeyLaneRadius.borderM),
          textStyle: HeyLaneType.label(color: HeyLaneColors.ink),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: HeyLaneColors.emerald,
          minimumSize: const Size(48, 48),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          textStyle: HeyLaneType.label(color: HeyLaneColors.emerald),
        ),
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        constraints: BoxConstraints(maxWidth: 640),
        backgroundColor: HeyLaneColors.white,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: HeyLaneRadius.sheetTop),
      ),
      dialogTheme: DialogThemeData(
        constraints: const BoxConstraints(maxWidth: 520),
        backgroundColor: HeyLaneColors.white,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: HeyLaneRadius.borderXl),
      ),
    );
  }

  static ThemeData get darkTheme {
    const darkBg = HeyLaneAppearance.darkBackground;
    const darkSurface = HeyLaneAppearance.darkSurface;
    const darkHairline = HeyLaneAppearance.darkOutline;
    const darkText = HeyLaneAppearance.darkText;
    const darkMuted = HeyLaneAppearance.darkMuted;
    const darkAccent = HeyLaneAppearance.darkAccent;
    const darkError = Color(0xFFFFA69F);

    final baseColorScheme = ColorScheme.dark(
      primary: darkAccent,
      onPrimary: darkBg,
      primaryContainer: const Color(0xFF0A3A2C),
      onPrimaryContainer: const Color(0xFF7BE3BE),
      secondary: HeyLaneColors.gold,
      onSecondary: HeyLaneColors.night,
      surface: darkSurface,
      onSurface: darkText,
      onSurfaceVariant: darkMuted,
      surfaceContainerLow: darkBg,
      surfaceContainer: darkSurface,
      surfaceContainerHigh: HeyLaneAppearance.darkRaised,
      error: darkError,
      onError: darkBg,
      outline: darkHairline,
      outlineVariant: darkHairline,
    );

    return ThemeData(
      useMaterial3: true,
      materialTapTargetSize: MaterialTapTargetSize.padded,
      visualDensity: VisualDensity.standard,
      brightness: Brightness.dark,
      scaffoldBackgroundColor: darkBg,
      colorScheme: baseColorScheme,
      canvasColor: darkBg,
      dividerColor: darkHairline,
      splashColor: Colors.transparent,
      highlightColor: Colors.transparent,
      appBarTheme: const AppBarTheme(
        backgroundColor: darkBg,
        foregroundColor: darkText,
        elevation: 0,
        centerTitle: false,
        scrolledUnderElevation: 0,
        systemOverlayStyle: SystemUiOverlayStyle.light,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: darkSurface,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
        hintStyle: HeyLaneType.body(color: darkMuted),
        labelStyle: HeyLaneType.body(color: darkMuted),
        errorStyle: HeyLaneType.caption(color: darkError),
        border: OutlineInputBorder(
          borderRadius: HeyLaneRadius.borderM,
          borderSide: const BorderSide(color: darkHairline, width: 1.0),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: HeyLaneRadius.borderM,
          borderSide: const BorderSide(color: darkHairline, width: 1.0),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: HeyLaneRadius.borderM,
          borderSide: const BorderSide(color: darkAccent, width: 1.5),
        ),
      ),
      cardTheme: CardThemeData(
        color: darkSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: HeyLaneRadius.borderL,
          side: const BorderSide(color: darkHairline, width: 1.0),
        ),
        margin: EdgeInsets.zero,
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        constraints: BoxConstraints(maxWidth: 640),
        backgroundColor: darkSurface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: HeyLaneRadius.sheetTop),
      ),
      dialogTheme: DialogThemeData(
        constraints: const BoxConstraints(maxWidth: 520),
        backgroundColor: darkSurface,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: HeyLaneRadius.borderXl),
      ),
    );
  }
}

/// Increase the app's base text size while preserving the OS scaling curve.
final class _HeyLaneTextScaler extends TextScaler {
  const _HeyLaneTextScaler(this.system);

  final TextScaler system;

  @override
  double scale(double fontSize) => system.scale(fontSize * 1.08);

  @override
  double get textScaleFactor => scale(14) / 14;

  @override
  bool operator ==(Object other) =>
      other is _HeyLaneTextScaler && other.system == system;

  @override
  int get hashCode => Object.hash(_HeyLaneTextScaler, system);
}
