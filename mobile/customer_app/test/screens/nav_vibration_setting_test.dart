import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/preferences/nav_haptics_provider.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/dashboard/data/fake_dashboard_repository.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/features/profile/data/fake_profile_repository.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:scanloyal_customer/screens/category/category_directory_screen.dart';
import 'package:scanloyal_customer/screens/profile_screen.dart';
import 'package:scanloyal_customer/theme/heylane_theme.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _TestLocation extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

class _TestStayNearby extends NearbyController {
  @override
  Future<NearbySnapshot> build() async => NearbySnapshot(
        branches: const [
          NearbyBranch(
            id: 'br-hotel-1',
            businessId: 'biz-hotel-1',
            businessName: 'Hotel Kalinga',
            branchName: 'Main Branch',
            category: 'HOTEL',
            address: 'Bhubaneswar',
            latitude: 20.2961,
            longitude: 85.8245,
            openingHours: '00:00 – 23:59',
            distanceKm: 1.2,
            icons: {'stayHourly': 'true'},
          ),
        ],
        updatedAt: DateTime(2026),
      );
}

class _SignedInSession extends SessionController {
  @override
  AuthSession build() => AuthSession(
        user: const AuthUser(
          id: 'customer-1',
          name: 'Demo Customer',
          platformRole: 'NONE',
        ),
        tokens: TokenPair(
          accessToken: '',
          refreshToken: '',
          accessTokenExpiresIn: 0,
          refreshTokenExpiresAt: DateTime(2026),
        ),
      );
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  final hapticCalls = <dynamic>[];

  setUpAll(() async {
    await initializeDateFormatting();
  });

  setUp(() {
    hapticCalls.clear();
    SharedPreferences.setMockInitialValues({});
    FlutterSecureStorage.setMockInitialValues({});
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(SystemChannels.platform, (call) async {
      if (call.method == 'HapticFeedback.vibrate') {
        hapticCalls.add(call.arguments);
      }
      return null;
    });
  });

  tearDown(() {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(SystemChannels.platform, null);
  });

  testWidgets(
    'navVibrationEnabledProvider defaults to true and persists across restarts',
    (tester) async {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      expect(container.read(navVibrationEnabledProvider), isTrue);

      await container.read(navVibrationEnabledProvider.notifier).setEnabled(false);
      expect(container.read(navVibrationEnabledProvider), isFalse);

      final prefs = await SharedPreferences.getInstance();
      expect(prefs.getBool('nav_vibration_enabled'), isFalse);

      final restarted = ProviderContainer();
      addTearDown(restarted.dispose);
      final subscription =
          restarted.listen(navVibrationEnabledProvider, (_, __) {});
      addTearDown(subscription.close);
      await tester.pumpAndSettle();

      expect(subscription.read(), isFalse);
    },
  );

  testWidgets(
    'HeyLaneFloatingTabBar triggers light haptic feedback on tab switches only when navigation vibration is enabled',
    (tester) async {
      final container = ProviderContainer();
      addTearDown(container.dispose);
      HeyLaneTab currentTab = HeyLaneTab.home;

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: Consumer(
            builder: (context, ref, _) {
              final hapticsEnabled = ref.watch(navVibrationEnabledProvider);
              return MaterialApp(
                home: Scaffold(
                  body: StatefulBuilder(
                    builder: (context, setState) => Stack(
                      children: [
                        HeyLaneFloatingTabBar(
                          activeTab: currentTab,
                          enableHaptics: hapticsEnabled,
                          onTabSelected: (tab) =>
                              setState(() => currentTab = tab),
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Re-tapping the active tab should not trigger tab-switch vibration.
      await tester.tap(find.text('Home'));
      await tester.pumpAndSettle();
      expect(hapticCalls, isEmpty);

      // Switching tabs while enabled triggers light impact each time.
      await tester.tap(find.text('Lane Maps'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Chat'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Passes'));
      await tester.pumpAndSettle();
      expect(hapticCalls, [
        'HapticFeedbackType.lightImpact',
        'HapticFeedbackType.lightImpact',
        'HapticFeedbackType.lightImpact',
      ]);

      // Disabling navigation vibration suppresses haptic feedback on tab switches.
      hapticCalls.clear();
      await container.read(navVibrationEnabledProvider.notifier).setEnabled(false);
      await tester.pumpAndSettle();

      await tester.tap(find.text('Home'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Chat'));
      await tester.pumpAndSettle();
      expect(hapticCalls, isEmpty);
    },
  );

  testWidgets(
    'ProfileScreen Settings shows Navigation Vibration toggle and persists changes',
    (tester) async {
      final container = ProviderContainer(
        overrides: [
          sessionControllerProvider.overrideWith(_SignedInSession.new),
          profileRepositoryProvider.overrideWithValue(FakeProfileRepository()),
          dashboardRepositoryProvider
              .overrideWithValue(FakeDashboardRepository()),
        ],
      );
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: MaterialApp(
            theme: HeyLaneTheme.lightTheme,
            home: const ProfileScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();

      final toggleFinder =
          find.widgetWithText(SwitchListTile, 'Navigation Vibration');
      await tester.scrollUntilVisible(
        toggleFinder,
        300,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();

      expect(toggleFinder, findsOneWidget);
      expect(tester.widget<SwitchListTile>(toggleFinder).value, isTrue);

      await tester.tap(toggleFinder);
      await tester.pumpAndSettle();

      expect(tester.widget<SwitchListTile>(toggleFinder).value, isFalse);
      expect(container.read(navVibrationEnabledProvider), isFalse);
      expect(hapticCalls, isEmpty);

      final prefs = await SharedPreferences.getInstance();
      expect(prefs.getBool('nav_vibration_enabled'), isFalse);

      await tester.tap(toggleFinder);
      await tester.pumpAndSettle();

      expect(tester.widget<SwitchListTile>(toggleFinder).value, isTrue);
      expect(container.read(navVibrationEnabledProvider), isTrue);
      expect(prefs.getBool('nav_vibration_enabled'), isTrue);
      expect(hapticCalls, ['HapticFeedbackType.lightImpact']);
    },
  );

  testWidgets(
    'Hotel stay filter bar (All Hotels / Full Day / Hourly) triggers light impact only when navigation vibration is enabled',
    (tester) async {
      final container = ProviderContainer(
        overrides: [
          sessionControllerProvider.overrideWith(_SignedInSession.new),
          userLocationProvider.overrideWith(_TestLocation.new),
          nearbyControllerProvider.overrideWith(_TestStayNearby.new),
          categoryBannersProvider('stay').overrideWith((ref) async => []),
        ],
      );
      addTearDown(container.dispose);

      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: MaterialApp(
            theme: HeyLaneTheme.lightTheme,
            home: const CategoryDirectoryScreen(
              categoryTitle: 'Stays',
              categoryIcon: HeyLaneIconName.catStay,
              categoryKey: 'stay',
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      // Re-tapping already active "All Hotels" should not vibrate.
      await tester.tap(find.text('All Hotels'));
      await tester.pumpAndSettle();
      expect(hapticCalls, isEmpty);

      // Switching between All Hotels, Full Day, and Hourly triggers lightImpact.
      await tester.tap(find.text('Full Day'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Hourly (1)'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('All Hotels'));
      await tester.pumpAndSettle();
      expect(hapticCalls, [
        'HapticFeedbackType.lightImpact',
        'HapticFeedbackType.lightImpact',
        'HapticFeedbackType.lightImpact',
      ]);

      // Turning Navigation Vibration OFF suppresses stay filter vibration.
      hapticCalls.clear();
      await container
          .read(navVibrationEnabledProvider.notifier)
          .setEnabled(false);
      await tester.pumpAndSettle();

      await tester.tap(find.text('Full Day'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Hourly (1)'));
      await tester.pumpAndSettle();
      expect(hapticCalls, isEmpty);
    },
  );
}
