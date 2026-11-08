import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/features/ordering/presentation/dining_screens.dart';
import 'package:scanloyal_customer/features/superapp/screens/lane_map_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/lane_vibe_screen.dart';

void main() {
  late ApiClient api;

  setUp(() {
    FlutterSecureStorage.setMockInitialValues({});
    api = ApiClient(
      environment: AppEnvironment.dev(),
      sessionStore: SecureSessionStore(const FlutterSecureStorage()),
      onSessionExpired: () async {},
      customDio: Dio(),
    );
    api.dio.interceptors.clear();
    api.accessToken = 'test.jwt.token';

    api.dio.interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
      if (options.path.contains('/customer/nearby-branches')) {
        handler.resolve(Response(
          requestOptions: options,
          data: {
            'items': [
              {
                'id': 'bocca-01',
                'branchId': 'bocca-01',
                'businessId': 'bocca-cafe',
                'businessName': 'Bocca Café - Master Canteen',
                'name': 'Bocca Café',
                'category': 'CAFE',
                'businessType': 'CAFE',
                'address': 'Master Canteen, Bhubaneswar',
                'lane': 'Master Canteen Lane',
                'latitude': 20.2677,
                'longitude': 85.8441,
                'phone': '+91 98765 43210',
                'vibeScore': 4.8,
                'vibeTags': ['☕ Cozy Aesthetics', '💻 Fast Wi-Fi & Work Friendly'],
              },
              {
                'id': 'mayfair-01',
                'branchId': 'mayfair-01',
                'businessId': 'mayfair-lagoon',
                'businessName': 'Mayfair Lagoon Stay',
                'name': 'Mayfair Lagoon',
                'category': 'HOTEL',
                'businessType': 'HOTEL',
                'address': 'Jaydev Vihar, Bhubaneswar',
                'lane': 'Jaydev Vihar Avenue',
                'latitude': 20.3015,
                'longitude': 85.8228,
                'phone': '+91 674 666 0101',
                'vibeScore': 4.9,
                'vibeTags': ['✨ Luxury Ambience', '🌿 Peaceful & Quiet'],
              },
            ],
          },
        ));
        return;
      }
      if (options.path.contains('/customer/vibe')) {
        handler.resolve(Response(
          requestOptions: options,
          data: {
            'overallScore': 4.8,
            'totalReviews': 184,
            'recommendationRate': 96,
            'breakdown': {
              'ambience': 4.9,
              'service': 4.8,
              'cleanliness': 5.0,
              'value': 4.7,
              'musicNoise': 4.6,
            },
            'popularVibeTags': [
              {'tag': '✨ Ocean View Balconies', 'count': 142, 'color': 'teal'},
              {'tag': '🌿 Peaceful & Quiet', 'count': 128, 'color': 'emerald'},
            ],
            'reviews': [
              {
                'id': 'rev-01',
                'businessId': 'hotel-kalinga-residency',
                'guestName': 'Dr. Alok Mishra',
                'guestAvatar': null,
                'rating': 5.0,
                'vibeScore': 5.0,
                'date': 'Yesterday at 4:15 PM',
                'stayDetails': 'Deluxe Heritage Room #101 • 3-Night Stay',
                'verified': true,
                'sentiment': 'POSITIVE',
                'vibeTags': ['✨ Ocean View Balconies', '🌿 Peaceful & Quiet'],
                'dimensionRatings': {'ambience': 5.0, 'service': 5.0, 'cleanliness': 5.0, 'value': 4.5},
                'comment': 'Exceptional stay near the Golden Beach!',
                'photos': <String>[],
                'reply': 'Namaste Dr. Mishra!',
                'repliedAt': 'Yesterday',
                'repliedBy': 'General Manager',
              },
            ],
          },
        ));
        return;
      }
      handler.next(options);
    }));
  });

  Widget wrapWithScope(Widget child) {
    return ProviderScope(
      overrides: [
        diningApiProvider.overrideWithValue(api),
      ],
      child: MaterialApp(
        home: child,
      ),
    );
  }

  testWidgets('LaneMapScreen displays title, search bar, and filter chips', (tester) async {
    await tester.pumpWidget(wrapWithScope(const LaneMapScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Lane Map™'), findsOneWidget);
    expect(find.text('Registered Businesses & Live City Pins'), findsOneWidget);
    expect(find.text('All Spots 🌐'), findsOneWidget);
    expect(find.text('Cafés & Food ☕'), findsOneWidget);
    expect(find.text('Hotels & Stays 🏨'), findsOneWidget);

    // Switch to list view
    await tester.tap(find.byIcon(Icons.view_list_rounded));
    await tester.pumpAndSettle();

    expect(find.textContaining('Bocca Café'), findsOneWidget);
    expect(find.textContaining('Mayfair Lagoon'), findsOneWidget);
  });

  testWidgets('LaneVibeScreen displays overall score, dimensions, vibe cloud, and reviews', (tester) async {
    await tester.pumpWidget(wrapWithScope(const LaneVibeScreen()));
    await tester.pumpAndSettle();

    expect(find.text('Lane Vibe™'), findsOneWidget);
    expect(find.text('Overall Vibe Score'), findsOneWidget);
    expect(find.text('4.8'), findsWidgets);
    expect(find.text('96%'), findsOneWidget);
    expect(find.text('Vibe Dimensions'), findsOneWidget);
    expect(find.text('Popular Vibe Cloud'), findsOneWidget);
    expect(find.text('Log Vibe ⭐'), findsOneWidget);

    expect(find.textContaining('✨ Ocean View Balconies'), findsWidgets);
    await tester.scrollUntilVisible(find.text('Dr. Alok Mishra'), 300);
    expect(find.text('Dr. Alok Mishra'), findsOneWidget);
  });

  testWidgets('LaneVibeScreen opens Log Vibe modal on button tap', (tester) async {
    await tester.pumpWidget(wrapWithScope(const LaneVibeScreen()));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Log Vibe ⭐'));
    await tester.pumpAndSettle();

    expect(find.text('Log Verified Customer Vibe'), findsOneWidget);
    expect(find.text('Overall Star Rating'), findsOneWidget);
    expect(find.text('Submit Vibe Rating ⭐'), findsOneWidget);
  });
}
