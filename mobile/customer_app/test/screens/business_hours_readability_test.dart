import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/core/utils/time_format.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

void main() {
  setUp(() => OwnerPreviewRuntime.current = OwnerPreviewRuntime());
  tearDown(() => OwnerPreviewRuntime.current = null);

  Future<void> showProfile(
    WidgetTester tester,
    double width,
    double scale, {
    String category = 'OTHER',
    String hours = '10:00 AM–11:30 PM',
    Brightness brightness = Brightness.light,
  }) async {
    tester.view.physicalSize = Size(width, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final api = ApiClient(
      environment: AppEnvironment(
        flavor: AppFlavor.dev,
        apiBaseUrl: Uri.parse('https://dummy.invalid'),
        allowFakeRepositories: false,
      ),
      sessionStore: SecureSessionStore(const FlutterSecureStorage()),
      onSessionExpired: () async {},
      customDio: OwnerPreviewRuntime.current!.createDio(),
    );
    // Use the existing in-memory owner-preview transport; no account or network.
    api.dio.interceptors.clear();
    addTearDown(() => api.dio.close(force: true));
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          diningApiProvider.overrideWithValue(api),
          userLocationProvider.overrideWith(_Location.new),
          dashboardResourceProvider.overrideWith((ref) => const Stream.empty()),
        ],
        child: MaterialApp(
          theme: ThemeData(brightness: brightness),
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(
              context,
            ).copyWith(textScaler: TextScaler.linear(scale)),
            child: child!,
          ),
          home: PlacePageScreen(
            placeName: 'Dummy Venue',
            businessType: category,
            openingHours: hours,
            previewProfile: {'openingHours': hours},
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
  }

  void expectComplete(WidgetTester tester, Finder label) {
    expect(label, findsWidgets);
    for (final element in label.evaluate()) {
      final text = find.descendant(
        of: find.byElementPredicate((e) => e == element),
        matching: find.byType(RichText),
      );
      for (final rendered in text.evaluate()) {
        final paragraph = rendered.renderObject! as RenderParagraph;
        expect(
          paragraph.didExceedMaxLines,
          isFalse,
          reason: 'The complete time including AM/PM must remain visible',
        );
      }
    }
  }

  for (final width in [320.0, 390.0]) {
    for (final scale in [1.0, 2.0]) {
      testWidgets('business hours remain readable at ${width}px, text $scale', (
        tester,
      ) async {
        await showProfile(tester, width, scale);
        expectComplete(tester, find.text('10:00 AM–11:30 PM').first);
        expect(tester.takeException(), isNull);
        await tester.tap(find.text('10:00 AM–11:30 PM').first);
        await tester.pumpAndSettle();
        expect(find.text('Opening Hours & Address'), findsOneWidget);
        expectComplete(tester, find.text('10:00 AM–11:30 PM'));
        expect(tester.takeException(), isNull);
        await tester.ensureVisible(find.textContaining('Sunday').last);
        await tester.pumpAndSettle();
        expect(
          tester.getRect(find.textContaining('Sunday').last).bottom,
          lessThanOrEqualTo(1000),
        );
        await tester.pumpWidget(const SizedBox());
      });
    }
  }

  testWidgets('24-hour hours retain the existing AM/PM conversion', (
    tester,
  ) async {
    await showProfile(tester, 320, 2, hours: '10:00–23:30');
    expectComplete(tester, find.text('10:00 AM–11:30 PM').first);
    expect(formatBusinessHours('23:45'), '11:45 PM');
    expect(formatBusinessHours('11:45 PM'), '11:45 PM');
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
  });

  for (final category in ['HOTEL', 'CAFE', 'RESTAURANT', 'SALON']) {
    testWidgets('$category uses the readable shared hours strip', (
      tester,
    ) async {
      await showProfile(tester, 390, 1, category: category);
      expectComplete(tester, find.text('10:00 AM–11:30 PM').first);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    });
  }

  for (final brightness in Brightness.values) {
    testWidgets('hours text has readable contrast in $brightness', (
      tester,
    ) async {
      await showProfile(tester, 320, 2, brightness: brightness);
      final label = find.text('10:00 AM–11:30 PM').first;
      final foreground = tester.widget<Text>(label).style!.color!;
      final surface = tester
          .widget<Material>(
            find.ancestor(of: label, matching: find.byType(Material)).first,
          )
          .color!;
      final a = foreground.computeLuminance();
      final b = surface.computeLuminance();
      final contrast = ((a > b ? a : b) + .05) / ((a < b ? a : b) + .05);
      expect(contrast, greaterThanOrEqualTo(4.5));
      expectComplete(tester, label);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    });
  }
}
