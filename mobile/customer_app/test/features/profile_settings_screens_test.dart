import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/dashboard/data/fake_dashboard_repository.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/profile/data/fake_profile_repository.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_hub_screen.dart';
import 'package:scanloyal_customer/features/profile/presentation/edit_profile_screen.dart';
import 'package:scanloyal_customer/features/settings/presentation/settings_screen.dart';
import 'package:scanloyal_customer/features/settings/presentation/delete_account_screen.dart';

// ── Mock HTTP for Network Images ─────────────────────────────────────────────

class _MockHttpOverrides extends HttpOverrides {
  @override
  HttpClient createHttpClient(SecurityContext? context) {
    final client = super.createHttpClient(context);
    client.badCertificateCallback = (cert, host, port) => true;
    return client;
  }
}

// ── Router Helper ────────────────────────────────────────────────────────────

GoRouter _router(Widget screen) => GoRouter(
      initialLocation: '/test',
      routes: [
        GoRoute(path: '/test', builder: (_, __) => screen),
        GoRoute(path: '/profile', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/profile/edit', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/settings', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/settings/delete-account', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/notifications', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/trips', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/activity', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/explore', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/rewards', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/support', builder: (_, __) => const Scaffold()),
        GoRoute(path: '/auth/login', builder: (_, __) => const Scaffold()),
      ],
    );

Widget _wrap(Widget screen) => ProviderScope(
      overrides: [
        profileRepositoryProvider.overrideWithValue(FakeProfileRepository()),
        dashboardRepositoryProvider.overrideWithValue(FakeDashboardRepository()),
      ],
      child: MaterialApp.router(
        routerConfig: _router(screen),
      ),
    );

Future<void> _pumpScreen(WidgetTester tester, Widget screen) async {
  tester.view.physicalSize = const Size(800, 2400);
  tester.view.devicePixelRatio = 1.0;
  addTearDown(() {
    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
  });
  await tester.pumpWidget(_wrap(screen));
  await tester.pump(const Duration(milliseconds: 500));
  await tester.pumpAndSettle();
}

void main() {
  HttpOverrides.global = _MockHttpOverrides();

  // ── ProfileHubScreen Tests ─────────────────────────────────────────────────

  group('ProfileHubScreen', () {
    testWidgets('renders app bar title and notifications icon', (tester) async {
      await _pumpScreen(tester, const ProfileHubScreen());
      expect(find.text('Profile Hub'), findsOneWidget);
      expect(find.byIcon(Icons.notifications_outlined), findsOneWidget);
    });

    testWidgets('renders user profile details and tier badge', (tester) async {
      await _pumpScreen(tester, const ProfileHubScreen());
      expect(find.text('Demo Customer'), findsOneWidget);
      expect(find.text('+918018640398'), findsOneWidget);
      expect(find.text('Edit'), findsOneWidget);
    });

    testWidgets('renders profile stats summary (visits, points, rewards)', (tester) async {
      await _pumpScreen(tester, const ProfileHubScreen());
      expect(find.text('Visits'), findsOneWidget);
      expect(find.text('Points'), findsOneWidget);
      expect(find.text('Rewards'), findsOneWidget);
    });

    testWidgets('renders milestone progress card', (tester) async {
      await _pumpScreen(tester, const ProfileHubScreen());
      expect(find.text('Platinum Milestone'), findsOneWidget);
      expect(find.textContaining('Goal:'), findsOneWidget);
    });

    testWidgets('renders activity & perks group', (tester) async {
      await _pumpScreen(tester, const ProfileHubScreen());
      expect(find.text('ACTIVITY & PERKS'), findsOneWidget);
      expect(find.text('My trips'), findsOneWidget);
      expect(find.text('My orders'), findsOneWidget);
      expect(find.text('Nearby businesses'), findsOneWidget);
      expect(find.text('Rewards & Coupons'), findsOneWidget);
    });

    testWidgets('renders preferences group', (tester) async {
      await _pumpScreen(tester, const ProfileHubScreen());
      expect(find.text('PREFERENCES'), findsOneWidget);
      expect(find.text('Notifications'), findsOneWidget);
      expect(find.text('Language'), findsOneWidget);
      expect(find.text('English (IN)'), findsOneWidget);
      expect(find.text('Privacy & security'), findsOneWidget);
    });

    testWidgets('renders support & app group with logout', (tester) async {
      await _pumpScreen(tester, const ProfileHubScreen());
      expect(find.text('SUPPORT & APP'), findsOneWidget);
      expect(find.text('Help & support'), findsOneWidget);
      expect(find.text('About HeyLane'), findsOneWidget);
      expect(find.text('v2.4.1'), findsOneWidget);
      expect(find.text('Log out'), findsOneWidget);
    });

    testWidgets('tapping logout opens confirmation alert dialog', (tester) async {
      await _pumpScreen(tester, const ProfileHubScreen());
      await tester.tap(find.text('Log out'));
      await tester.pumpAndSettle();
      expect(find.text('Log out of BharatPerks?'), findsOneWidget);
      expect(find.text('Cancel'), findsOneWidget);
    });
  });

  // ── EditProfileScreen Tests ────────────────────────────────────────────────

  group('EditProfileScreen', () {
    testWidgets('renders app bar and avatar change action', (tester) async {
      await _pumpScreen(tester, const EditProfileScreen());
      expect(find.text('Edit Profile'), findsOneWidget);
      expect(find.text('Change photo'), findsOneWidget);
    });

    testWidgets('renders completion meter and cake reward hint', (tester) async {
      await _pumpScreen(tester, const EditProfileScreen());
      expect(find.text('Profile 85% Complete'), findsOneWidget);
      expect(find.text('Almost there!'), findsOneWidget);
      expect(find.textContaining('birthday reward stamps'), findsOneWidget);
    });

    testWidgets('renders pre-populated input fields', (tester) async {
      await _pumpScreen(tester, const EditProfileScreen());
      await tester.pumpAndSettle();
      expect(find.widgetWithText(TextField, 'Demo Customer'), findsOneWidget);
      expect(find.widgetWithText(TextField, '+918018640398'), findsOneWidget);
      expect(find.widgetWithText(TextField, 'customer@example.com'), findsOneWidget);
      expect(find.widgetWithText(TextField, '15 August 1994'), findsOneWidget);
      expect(find.text('Verified'), findsOneWidget);
      expect(find.text('Verify'), findsOneWidget);
    });

    testWidgets('renders gender choice chips and allows selection', (tester) async {
      await _pumpScreen(tester, const EditProfileScreen());
      expect(find.text('Male'), findsOneWidget);
      expect(find.text('Female'), findsOneWidget);
      expect(find.text('Other'), findsOneWidget);
      expect(find.text('Prefer not to say'), findsOneWidget);

      await tester.tap(find.text('Female'));
      await tester.pump();
      final femaleChip = tester.widget<ChoiceChip>(find.widgetWithText(ChoiceChip, 'Female'));
      expect(femaleChip.selected, isTrue);
    });

    testWidgets('tapping save changes shows success snackbar', (tester) async {
      await _pumpScreen(tester, const EditProfileScreen());
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Save Changes'));
      await tester.tap(find.text('Save Changes'));
      await tester.pumpAndSettle();
      expect(find.text('Profile saved successfully!'), findsOneWidget);
    });
  });

  // ── SettingsScreen Tests ───────────────────────────────────────────────────

  group('SettingsScreen', () {
    testWidgets('renders app bar title and account glance banner', (tester) async {
      await _pumpScreen(tester, const SettingsScreen());
      expect(find.text('Settings'), findsOneWidget);
      expect(find.text('Account Preferences'), findsOneWidget);
      expect(find.text('PRO'), findsOneWidget);
    });

    testWidgets('renders language selector and switches active language', (tester) async {
      await _pumpScreen(tester, const SettingsScreen());
      expect(find.text('Regional & Display'), findsOneWidget);
      expect(find.text('Active: English'), findsOneWidget);
      expect(find.text('English'), findsOneWidget);
      expect(find.text('हिन्दी'), findsOneWidget);
      expect(find.text('ଓଡ଼ିଆ'), findsOneWidget);

      await tester.tap(find.text('हिन्दी'));
      await tester.pump();
      expect(find.text('Active: Hindi'), findsOneWidget);
    });

    testWidgets('renders theme options', (tester) async {
      await _pumpScreen(tester, const SettingsScreen());
      expect(find.text('System'), findsOneWidget);
      expect(find.text('Light'), findsOneWidget);
      expect(find.text('Dark'), findsOneWidget);

      await tester.tap(find.text('Dark'));
      await tester.pump();
    });

    testWidgets('renders notification channels and toggles switch', (tester) async {
      await _pumpScreen(tester, const SettingsScreen());
      expect(find.text('Push & Channel Alerts'), findsOneWidget);
      expect(find.text('Orders'), findsOneWidget);
      expect(find.text('Rewards & points'), findsOneWidget);
      expect(find.text('Offers & discounts'), findsOneWidget);
      expect(find.text('Hotel bookings'), findsOneWidget);
      expect(find.text('WhatsApp Alerts'), findsOneWidget);

      final switches = find.byType(Switch);
      expect(switches, findsAtLeastNWidgets(1));
      await tester.tap(switches.first);
      await tester.pump();
    });

    testWidgets('renders Do Not Disturb section', (tester) async {
      await _pumpScreen(tester, const SettingsScreen());
      expect(find.text('Do Not Disturb'), findsOneWidget);
      expect(find.text('Quiet hours'), findsOneWidget);
      expect(find.text('10:00 PM – 8:00 AM'), findsOneWidget);
    });

    testWidgets('renders Clear Cache and clears on button tap', (tester) async {
      await _pumpScreen(tester, const SettingsScreen());
      expect(find.text('Clear App Cache'), findsOneWidget);
      expect(find.text('14.2 MB'), findsOneWidget);

      await tester.tap(find.text('14.2 MB'));
      await tester.pump();
      expect(find.text('0.0 MB'), findsOneWidget);
      expect(find.textContaining('14.2 MB freed'), findsOneWidget);
    });
  });

  // ── DeleteAccountScreen Tests ──────────────────────────────────────────────

  group('DeleteAccountScreen', () {
    testWidgets('renders warning title and Rajesh Mohanty account details', (tester) async {
      await _pumpScreen(tester, const DeleteAccountScreen());
      expect(find.text('Delete Account'), findsOneWidget);
      expect(find.text('Are you sure you want to delete your account?'), findsOneWidget);
      expect(find.textContaining('Rajesh Mohanty'), findsOneWidget);
      expect(find.text('30-Day Grace Period'), findsOneWidget);
    });

    testWidgets('renders what you will lose items', (tester) async {
      await _pumpScreen(tester, const DeleteAccountScreen());
      expect(find.text('What you will lose immediately'), findsOneWidget);
      expect(find.text('Irreversible'), findsOneWidget);
      expect(find.text('1,240 BharatPerks Points'), findsOneWidget);
      expect(find.text('Masala Brew Café & 3 Active Cards'), findsOneWidget);
      expect(find.text('1 Upcoming Hotel Booking in Puri'), findsOneWidget);
      expect(find.text('Order History & Tax Invoices'), findsOneWidget);
    });

    testWidgets('renders leaving reasons radio list and allows selection', (tester) async {
      await _pumpScreen(tester, const DeleteAccountScreen());
      expect(find.text('Please tell us why you\'re leaving'), findsOneWidget);
      expect(find.text('I no longer visit partner outlets / moved away'), findsOneWidget);
      expect(find.text('Too many notifications / alerts'), findsOneWidget);
      expect(find.text('Privacy or security concerns'), findsOneWidget);

      await tester.tap(find.text('Too many notifications / alerts'));
      await tester.pump();
    });

    testWidgets('tapping delete without acknowledgment shows error toast', (tester) async {
      await _pumpScreen(tester, const DeleteAccountScreen());
      await tester.tap(find.text('Verify with OTP and Delete Account'));
      await tester.pump();
      expect(find.text('Please check the acknowledgment box before proceeding.'), findsOneWidget);
    });

    testWidgets('checking acknowledgment and tapping delete opens OTP modal', (tester) async {
      await _pumpScreen(tester, const DeleteAccountScreen());
      await tester.tap(find.byType(Checkbox));
      await tester.pump();

      await tester.tap(find.text('Verify with OTP and Delete Account'));
      await tester.pumpAndSettle();
      expect(find.text('Verify Deletion'), findsOneWidget);
      expect(find.text('Confirm & Log Out'), findsOneWidget);
    });
  });
}
