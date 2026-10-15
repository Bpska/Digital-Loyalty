import 'package:scanloyal_customer/app/bootstrap.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';

/// Default entry point used by `flutter run`.
///
/// Explicit environment builds can continue to use main_staging.dart or
/// main_prod.dart with Flutter's --target option.
Future<void> main() => bootstrap(AppEnvironment.dev());
