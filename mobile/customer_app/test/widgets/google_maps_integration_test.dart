// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show PlatformViewCreatedCallback;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
// ignore: depend_on_referenced_packages
import 'package:google_maps_flutter_platform_interface/google_maps_flutter_platform_interface.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/maps/google_maps_availability.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/widgets/heylane_street_tile_map.dart';

class _TestMapPlatform extends GoogleMapsFlutterPlatform {
  @override
  Widget buildViewWithConfiguration(
    int creationId,
    PlatformViewCreatedCallback onPlatformViewCreated, {
    required MapWidgetConfiguration widgetConfiguration,
    MapConfiguration mapConfiguration = const MapConfiguration(),
    MapObjects mapObjects = const MapObjects(),
  }) => const SizedBox.expand();
}

class _TestLocation extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

class _TestSession extends SessionController {
  @override
  AuthSession build() => AuthSession(
    user: const AuthUser(id: 'cust-1', name: 'Guest', platformRole: 'NONE'),
    tokens: TokenPair(
      accessToken: '',
      refreshToken: '',
      accessTokenExpiresIn: 0,
      refreshTokenExpiresAt: DateTime(2026, 12, 20),
    ),
  );
}

void main() {
  testWidgets(
    'CafePlaceFrontView mini-map uses GoogleMap when Android manifest key is configured and falls back to HeyLaneStreetTileMap when unconfigured',
    (tester) async {
      final original = GoogleMapsFlutterPlatform.instance;
      GoogleMapsFlutterPlatform.instance = _TestMapPlatform();
      addTearDown(() => GoogleMapsFlutterPlatform.instance = original);

      OwnerPreviewRuntime.current = OwnerPreviewRuntime();
      addTearDown(() => OwnerPreviewRuntime.current = null);

      // Configured: native GoogleMap renders even without --dart-define=GOOGLE_MAPS_KEY
      await tester.pumpWidget(
        ProviderScope(
          key: const ValueKey('maps-on'),
          overrides: [
            googleMapsConfiguredProvider.overrideWith((ref) async => true),
            userLocationProvider.overrideWith(_TestLocation.new),
            sessionControllerProvider.overrideWith(_TestSession.new),
          ],
          child: const MaterialApp(
            home: PlacePageScreen(
              businessId: 'biz-cafe-1',
              branchId: 'br-cafe-1',
              businessType: 'CAFE',
              category: 'CAFE',
              placeName: 'Bean Cafe',
              latitude: 20.2961,
              longitude: 85.8245,
              previewProfile: {
                'businessId': 'biz-cafe-1',
                'branchId': 'br-cafe-1',
                'businessName': 'Bean Cafe',
                'category': 'CAFE',
                'latitude': 20.2961,
                'longitude': 85.8245,
                'facilities': [],
                'heroMedia': [],
                'highlightImages': [],
                'policies': {},
              },
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.byType(GoogleMap), findsOneWidget);
      final mapWidget = tester.widget<GoogleMap>(find.byType(GoogleMap));
      expect(mapWidget.style, heylaneGoogleMapDayStyle);

      // Unconfigured: renders HeyLaneStreetTileMap fallback smoothly without throwing
      await tester.pumpWidget(
        ProviderScope(
          key: const ValueKey('maps-off'),
          overrides: [
            googleMapsConfiguredProvider.overrideWith((ref) async => false),
            userLocationProvider.overrideWith(_TestLocation.new),
            sessionControllerProvider.overrideWith(_TestSession.new),
          ],
          child: const MaterialApp(
            home: PlacePageScreen(
              businessId: 'biz-cafe-1',
              branchId: 'br-cafe-1',
              businessType: 'CAFE',
              category: 'CAFE',
              placeName: 'Bean Cafe',
              latitude: 20.2961,
              longitude: 85.8245,
              previewProfile: {
                'businessId': 'biz-cafe-1',
                'branchId': 'br-cafe-1',
                'businessName': 'Bean Cafe',
                'category': 'CAFE',
                'latitude': 20.2961,
                'longitude': 85.8245,
                'facilities': [],
                'heroMedia': [],
                'highlightImages': [],
                'policies': {},
              },
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.byType(GoogleMap), findsNothing);
      expect(find.byType(HeyLaneStreetTileMap), findsOneWidget);
    },
  );

  testWidgets('HeyLaneStreetTileMap renders pins and interactive zoom controls cleanly', (tester) async {
    var tappedPin = false;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SizedBox(
            width: 360,
            height: 400,
            child: HeyLaneStreetTileMap(
              center: const LatLng(20.2961, 85.8245),
              interactive: true,
              showZoomControls: true,
              userLocation: const LatLng(20.297, 85.825),
              pins: [
                StreetTilePin(
                  id: 'pin-1',
                  position: const LatLng(20.2961, 85.8245),
                  selected: true,
                  onTap: () => tappedPin = true,
                ),
              ],
            ),
          ),
        ),
      ),
    );
    await tester.pump();
    expect(find.byIcon(Icons.add_rounded), findsOneWidget);
    expect(find.byIcon(Icons.remove_rounded), findsOneWidget);
    await tester.tap(find.byIcon(Icons.location_on_rounded).first);
    await tester.pump();
    expect(tappedPin, isTrue);
  });
}
