import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/theme/app_theme.dart' as core_theme;

abstract final class AppTheme {
  static ThemeData light() => core_theme.AppTheme.lightTheme;
  static ThemeData dark() => core_theme.AppTheme.darkTheme;
}
