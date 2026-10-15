import 'package:scanloyal_customer/app/bootstrap.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';

/// Entry point that connects directly to the live NestJS backend API.
///
/// Run with:
/// `flutter run -t lib/main_live.dart`
/// or on Windows:
/// `flutter run -t lib/main_live.dart -d windows`
Future<void> main() => bootstrap(AppEnvironment.devBackend());
