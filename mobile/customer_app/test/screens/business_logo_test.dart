import 'dart:convert';
import 'dart:ui' as ui;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/home_screen.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/features/chat/status_feature.dart';

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

class _Nearby extends NearbyController {
  @override
  Future<NearbySnapshot> build() async =>
      NearbySnapshot(branches: [], updatedAt: DateTime(2026));
}

void main() {
  final photos = <String>[];
  setUpAll(() async {
    for (final color in [Colors.green, Colors.orange]) {
      final recorder = ui.PictureRecorder();
      Canvas(recorder).drawPaint(Paint()..color = color);
      final picture = recorder.endRecording();
      final image = await picture.toImage(80, 40);
      photos.add(
        'data:image/png;base64,${base64Encode((await image.toByteData(format: ui.ImageByteFormat.png))!.buffer.asUint8List())}',
      );
      image.dispose();
      picture.dispose();
    }
  });
  setUp(() => OwnerPreviewRuntime.current = OwnerPreviewRuntime());
  tearDown(() => OwnerPreviewRuntime.current = null);

  Widget scope(Widget page) => ProviderScope(
    overrides: [
      userLocationProvider.overrideWith(_Location.new),
      nearbyControllerProvider.overrideWith(_Nearby.new),
      dashboardResourceProvider.overrideWith((ref) => const Stream.empty()),
    ],
    child: MaterialApp(home: page),
  );

  testWidgets(
    'Home uses each saved wallet logo and replaces it after refreshed data',
    (tester) async {
      final scroll = ScrollController();
      addTearDown(scroll.dispose);
      Widget home(String first) => scope(
        Scaffold(
          body: HomeScreen(
            scrollController: scroll,
            wallets: [
              LoyaltyWallet(
                businessId: 'one',
                businessName: 'Dummy One',
                logoUrl: first,
                points: 80,
                target: 100,
                loyaltyType: 'POINTS',
                rewardTitle: 'Reward',
              ),
              LoyaltyWallet(
                businessId: 'two',
                businessName: 'Dummy Two',
                logoUrl: photos[1],
                points: 20,
                target: 100,
                loyaltyType: 'POINTS',
                rewardTitle: 'Reward',
              ),
            ],
          ),
        ),
      );
      await tester.pumpWidget(home(photos[0]));
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        find.text('Dummy Two'),
        300,
        scrollable: find.byType(Scrollable).first,
      );
      await tester.pumpAndSettle();
      expect(
        find.byWidgetPredicate(
          (w) => w is HeyLaneNetworkImage && w.url == photos[0],
        ),
        findsOneWidget,
      );
      expect(
        find.byWidgetPredicate(
          (w) => w is HeyLaneNetworkImage && w.url == photos[1],
        ),
        findsOneWidget,
      );
      await tester.pumpWidget(home(photos[1]));
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        find.text('Dummy Two'),
        300,
        scrollable: find.byType(Scrollable).first,
      );
      expect(
        find.byWidgetPredicate(
          (w) => w is HeyLaneNetworkImage && w.url == photos[0],
        ),
        findsNothing,
      );
      expect(
        find.byWidgetPredicate(
          (w) => w is HeyLaneNetworkImage && w.url == photos[1],
        ),
        findsNWidgets(2),
      );
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
      // Reopening builds the logo from the supplied saved record again.
      await tester.pumpWidget(home(photos[1]));
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        find.text('Dummy Two'),
        300,
        scrollable: find.byType(Scrollable).first,
      );
      expect(
        find.byWidgetPredicate(
          (w) => w is HeyLaneNetworkImage && w.url == photos[1],
        ),
        findsNWidgets(2),
      );
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    },
  );

  for (final value in ['saved', 'missing', 'invalid']) {
    testWidgets('business profile logo: $value', (tester) async {
      final url = value == 'saved'
          ? photos[0]
          : value == 'invalid'
          ? 'not-a-url'
          : null;
      await tester.pumpWidget(
        scope(
          PlacePageScreen(
            placeName: 'Dummy Venue',
            categoryEyebrow: 'Salon',
            previewProfile: {'logoUrl': url},
          ),
        ),
      );
      await tester.pumpAndSettle();
      final logo = find.byWidgetPredicate(
        (w) =>
            w is HeyLaneNetworkImage && w.semanticLabel == 'Dummy Venue logo',
      );
      expect(logo, findsOneWidget);
      expect(tester.widget<HeyLaneNetworkImage>(logo).url, url);
      expect(tester.widget<HeyLaneNetworkImage>(logo).fit, BoxFit.contain);
      if (value != 'saved') {
        expect(
          find.descendant(of: logo, matching: find.byType(Image)),
          findsNothing,
        );
      }
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    });
  }

  testWidgets('chat status viewer uses the shared logo loader and fallback', (
    tester,
  ) async {
    for (final logo in [
      photos[0],
      '/uploads/branches/dummy-relative.png',
      'not-a-url',
    ]) {
      await tester.pumpWidget(
        scope(
          StatusViewer(
            statuses: [
              {
                'id': 'dummy',
                'businessId': 'dummy',
                'businessName': 'Dummy Business',
                'businessLogo': logo,
                'caption': 'Dummy status',
                'createdAt': DateTime.now().toIso8601String(),
              },
            ],
          ),
        ),
      );
      await tester.pump();
      expect(
        find.byWidgetPredicate(
          (w) => w is HeyLaneNetworkImage && w.url == logo,
        ),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    }
  });
}
