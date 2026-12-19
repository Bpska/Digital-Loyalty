import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/core/config/app_environment.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/features/ordering/presentation/ordering_providers.dart';
import 'package:scanloyal_customer/screens/category/cafe_directory_screen.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:scanloyal_customer/screens/category/category_directory_screen.dart';
import 'package:scanloyal_customer/screens/home_screen.dart';
import 'package:scanloyal_customer/screens/place/cafe_place_front_view.dart';
import 'package:scanloyal_customer/screens/place_page_screen.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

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

class _PairedRestroHotelNearby extends NearbyController {
  @override
  Future<NearbySnapshot> build() async => NearbySnapshot(
    branches: const [
      NearbyBranch(
        id: 'br-hotel-1',
        businessId: 'biz-hotel-1',
        businessName: 'logi restro hotel',
        branchName: 'Main Branch',
        category: 'HOTEL',
        address: 'Bhubaneswar',
        latitude: 20.2961,
        longitude: 85.8245,
        openingHours: '07:00 – 23:00',
        distanceKm: 1.2,
      ),
      NearbyBranch(
        id: 'br-cafe-1',
        businessId: 'biz-cafe-1',
        businessName: 'logi restro hotel',
        branchName: 'Main Branch',
        category: 'RESTRO_CAFE',
        address: 'Bhubaneswar',
        latitude: 20.2961,
        longitude: 85.8245,
        openingHours: '08:00 – 22:00',
        distanceKm: 1.2,
      ),
    ],
    updatedAt: DateTime(2026),
  );
}

void main() {
  testWidgets('Restaurants directory shows ONLY the RESTRO_CAFE business for paired Restro Hotel accounts', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          userLocationProvider.overrideWith(_TestLocation.new),
          nearbyControllerProvider.overrideWith(_PairedRestroHotelNearby.new),
          categoryBannersProvider('restaurant').overrideWith((ref) async => []),
        ],
        child: const MaterialApp(
          home: CategoryDirectoryScreen(
            categoryTitle: 'Restaurants',
            categoryIcon: HeyLaneIconName.catRestaurant,
            categoryKey: 'restaurant',
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    final restroCards = tester
        .widgetList<DirectoryPlaceCard>(find.byType(DirectoryPlaceCard))
        .map((c) => c.branch.category)
        .toList();
    expect(restroCards, ['RESTRO_CAFE']);
  });

  testWidgets('Stays (Hotels) directory shows ONLY the HOTEL business for paired Restro Hotel accounts', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          userLocationProvider.overrideWith(_TestLocation.new),
          nearbyControllerProvider.overrideWith(_PairedRestroHotelNearby.new),
          categoryBannersProvider('stay').overrideWith((ref) async => []),
        ],
        child: const MaterialApp(
          home: CategoryDirectoryScreen(
            categoryTitle: 'Stays',
            categoryIcon: HeyLaneIconName.catStay,
            categoryKey: 'stay',
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    final stayCards = tester
        .widgetList<DirectoryPlaceCard>(find.byType(DirectoryPlaceCard))
        .map((c) => c.branch.category)
        .toList();
    expect(stayCards, ['HOTEL']);
  });

  testWidgets('Cafes directory excludes RESTRO_CAFE and HOTEL even with hotel/cafe keywords in name/category', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          userLocationProvider.overrideWith(_TestLocation.new),
          nearbyControllerProvider.overrideWith(_PairedRestroHotelNearby.new),
          categoryBannersProvider('cafe').overrideWith((ref) async => []),
        ],
        child: const MaterialApp(home: CafeDirectoryScreen()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(DirectoryPlaceCard), findsNothing);
  });

  testWidgets('PlacePageScreen renders Restaurant/Cafe view for RESTRO_CAFE even when named logi restro hotel', (tester) async {
    OwnerPreviewRuntime.current = OwnerPreviewRuntime();
    addTearDown(() => OwnerPreviewRuntime.current = null);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          userLocationProvider.overrideWith(_TestLocation.new),
          sessionControllerProvider.overrideWith(_TestSession.new),
        ],
        child: const MaterialApp(
          home: PlacePageScreen(
            businessId: 'biz-cafe-1',
            branchId: 'br-cafe-1',
            businessType: 'RESTAURANT',
            category: 'RESTRO_CAFE',
            placeName: 'logi restro hotel',
            categoryEyebrow: 'Restro Café',
            previewProfile: {
              'businessId': 'biz-cafe-1',
              'branchId': 'br-cafe-1',
              'businessName': 'logi restro hotel',
              'category': 'RESTRO_CAFE',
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
    expect(
      tester.widget<CafePlaceFrontView>(find.byType(CafePlaceFrontView)).frontKind,
      PlaceFrontKind.cafe,
    );
  });

  testWidgets('PlacePageScreen renders Hotel Stay view for HOTEL named logi restro hotel', (tester) async {
    final runtime = OwnerPreviewRuntime();
    runtime.transport = (method, path, query, data) async => {
      'id': 'biz-hotel-1',
      'roomTypes': [],
      'hourlyStayConfigs': [],
      'bookingRules': {},
    };
    OwnerPreviewRuntime.current = runtime;
    addTearDown(() => OwnerPreviewRuntime.current = null);
    const apiBase = 'https://hotel.example.test/api/v1';
    final dio = runtime.createDio()..options.baseUrl = apiBase;
    addTearDown(dio.close);
    final api = ApiClient(
      environment: AppEnvironment.devBackend(baseUrl: apiBase),
      sessionStore: SecureSessionStore(const FlutterSecureStorage()),
      onSessionExpired: () async {},
      customDio: dio,
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          userLocationProvider.overrideWith(_TestLocation.new),
          sessionControllerProvider.overrideWith(_TestSession.new),
          diningApiProvider.overrideWithValue(api),
        ],
        child: const MaterialApp(
          home: PlacePageScreen(
            businessId: 'biz-hotel-1',
            branchId: 'br-hotel-1',
            businessType: 'HOTEL',
            category: 'HOTEL',
            placeName: 'logi restro hotel',
            categoryEyebrow: 'Hotel & Stay',
            previewProfile: {
              'businessId': 'biz-hotel-1',
              'branchId': 'br-hotel-1',
              'businessName': 'logi restro hotel',
              'category': 'HOTEL',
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
    expect(
      tester.widget<CafePlaceFrontView>(find.byType(CafePlaceFrontView)).frontKind,
      PlaceFrontKind.hotel,
    );
  });

  testWidgets('Home category grid displays Restaurant instead of Restro and aligns the top row on phone width', (tester) async {
    tester.view.physicalSize = const Size(360, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final scroll = ScrollController();
    addTearDown(scroll.dispose);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          userLocationProvider.overrideWith(_TestLocation.new),
          nearbyControllerProvider.overrideWith(_PairedRestroHotelNearby.new),
          categoryBannersProvider('home').overrideWith((ref) async => []),
          bookingsStreamProvider(const []).overrideWith((ref) => const AsyncData([])),
          recentBookingsStreamProvider.overrideWith((ref) => const AsyncData([])),
        ],
        child: MaterialApp(
          home: Scaffold(
            body: HomeScreen(scrollController: scroll),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Restro'), findsNothing);
    expect(find.text('Restaurant'), findsOneWidget);

    final cafeBox = tester.getRect(find.text('Café'));
    final restBox = tester.getRect(find.text('Restaurant'));
    final stayBox = tester.getRect(find.text('Stay'));
    final salonBox = tester.getRect(find.text('Salon'));

    expect(restBox.center.dy, closeTo(cafeBox.center.dy, 1.0));
    expect(stayBox.center.dy, closeTo(cafeBox.center.dy, 1.0));
    expect(salonBox.center.dy, closeTo(cafeBox.center.dy, 1.0));
    expect(cafeBox.center.dx, lessThan(restBox.center.dx));
    expect(restBox.center.dx, lessThan(stayBox.center.dx));
    expect(stayBox.center.dx, lessThan(salonBox.center.dx));
    expect(tester.takeException(), isNull);
  });
}
