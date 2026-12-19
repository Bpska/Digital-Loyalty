import 'package:flutter/foundation.dart'
    show TargetPlatform, defaultTargetPlatform, kIsWeb, kReleaseMode;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/app/bootstrap.dart';
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/l10n/locale_provider.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/theme/heylane_theme.dart';
import 'package:scanloyal_customer/theme/theme_mode_provider.dart';
import 'package:scanloyal_customer/screens/onboarding/opening_animation_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';

/// Entry point to launch the rebuilt HeyLane Customer App UI.
/// Run with:
///   flutter run -t lib/main_heylane.dart
///
/// Routes through [bootstrap] so the whole HeyLane redesign tree has the live
/// API client, secure session store, Drift cache and all Nest repositories
/// available via Riverpod providers. Without this, every screen is a static
/// shell with no backend data.
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
    await SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  }
  // Reduce raster jank: cache images more aggressively and avoid unnecessary
  // platform view composition overhead.
  PaintingBinding.instance.imageCache.maximumSize = 150;
  PaintingBinding.instance.imageCache.maximumSizeBytes = 100 << 20; // 100 MB
  final environment = kReleaseMode
      ? AppEnvironment.prod()
      : AppEnvironment.devBackend();
  await bootstrap(environment, rootWidget: const HeyLaneApp());
}

class HeyLaneApp extends ConsumerWidget {
  const HeyLaneApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = ref.watch(localeProvider);
    final themeMode = ref.watch(themeModeProvider);
    final tracker = ref.watch(customerActivityTrackerProvider);
    return Listener(
      behavior: HitTestBehavior.translucent,
      onPointerDown: (_) => tracker.markUserInteraction(),
      onPointerMove: (_) => tracker.markUserInteraction(),
      child: MaterialApp(
        navigatorKey: AppShellController.shellNavigatorKey,
        navigatorObservers: [tracker.navigatorObserver],
        title: 'HeyLane',
        debugShowCheckedModeBanner: false,
        theme: HeyLaneTheme.lightTheme,
        darkTheme: HeyLaneTheme.darkTheme,
        themeMode: themeMode,
        locale: locale,
        supportedLocales: supportedAppLocales,
        // These delegates match the SDK Material widgets used by our dependencies.
        // ignore: deprecated_member_use
        localizationsDelegates: GlobalMaterialLocalizations.delegates,
        scrollBehavior: const _SmoothScrollBehavior(),
        builder: (context, child) {
          final dark = Theme.of(context).brightness == Brightness.dark;
          final theme = Theme.of(context);
          return ColoredBox(
            color: theme.scaffoldBackgroundColor,
            child: AnnotatedRegion<SystemUiOverlayStyle>(
              value:
                  (dark
                          ? SystemUiOverlayStyle.light
                          : SystemUiOverlayStyle.dark)
                      .copyWith(
                        statusBarColor: Colors.transparent,
                        systemNavigationBarColor: Colors.transparent,
                        systemNavigationBarIconBrightness: dark
                            ? Brightness.light
                            : Brightness.dark,
                      ),
              child: SafeArea(
                top: false,
                bottom: false,
                child: HeyLaneTheme.readableText(context, child!),
              ),
            ),
          );
        },
        home: const _AuthGate(),
      ),
    );
  }
}

/// Run the logo reveal alongside session restore and choose the destination once.
/// Later login/loading updates must not restart the launch animation underneath
/// an active authentication route.
class _AuthGate extends ConsumerStatefulWidget {
  const _AuthGate();

  @override
  ConsumerState<_AuthGate> createState() => _AuthGateState();
}

class _AuthGateState extends ConsumerState<_AuthGate> {
  bool? _isReturningUser;

  @override
  Widget build(BuildContext context) {
    final sessionAsync = ref.watch(sessionControllerProvider);
    if (_isReturningUser == null && !sessionAsync.isLoading) {
      _isReturningUser = sessionAsync.value != null;
    }
    return OpeningAnimationScreen(
      isReturningUser: _isReturningUser ?? false,
      isSessionReady: _isReturningUser != null,
    );
  }
}

// Smooth scroll behaviour: retains platform physics (iOS bounce / Android clamp)
// but enables mouse/trackpad drag so the app works on emulators without jank.
class _SmoothScrollBehavior extends ScrollBehavior {
  const _SmoothScrollBehavior();

  @override
  ScrollPhysics getScrollPhysics(BuildContext context) {
    switch (getPlatform(context)) {
      case TargetPlatform.iOS:
      case TargetPlatform.macOS:
        return const BouncingScrollPhysics(
          parent: AlwaysScrollableScrollPhysics(),
        );
      default:
        return const ClampingScrollPhysics(
          parent: AlwaysScrollableScrollPhysics(),
        );
    }
  }
}
