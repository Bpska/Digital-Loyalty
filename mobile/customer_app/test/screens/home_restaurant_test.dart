import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/bookings/bookings_providers.dart';
import 'package:scanloyal_customer/features/dashboard/domain/dashboard_models.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:scanloyal_customer/screens/category/category_directory_screen.dart';
import 'package:scanloyal_customer/screens/category/directory_business_card.dart';
import 'package:scanloyal_customer/screens/home_screen.dart';
import 'package:scanloyal_customer/screens/home_nearby_section.dart';
import 'package:scanloyal_customer/screens/home_lane_rewards.dart';
import 'package:scanloyal_customer/screens/my_bookings_screen.dart';
import 'package:scanloyal_customer/shell/app_shell_controller.dart';
import 'package:scanloyal_customer/theme/heylane_theme.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/widgets/heylane_avatar.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

class _HistorySession extends SessionController {
  @override
  AuthSession build() => AuthSession(
    user: const AuthUser(id: 'test-customer', name: 'Test Customer', platformRole: 'NONE'),
    tokens: TokenPair(
      accessToken: '', refreshToken: '', accessTokenExpiresIn: 0,
      refreshTokenExpiresAt: DateTime(2026, 12, 20),
    ),
  );
}

NearbyBranch _branch(String category, String name) => NearbyBranch(
  id: category,
  businessId: category,
  businessName: name,
  branchName: 'Main branch',
  category: category,
  address: 'Main Street',
  latitude: 12,
  longitude: 77,
  openingHours: '07:00 – 23:00',
  distanceKm: 1.5,
);

class _Nearby extends NearbyController {
  @override
  Future<NearbySnapshot> build() async => NearbySnapshot(
    branches: [
      _branch('CAFE', 'Cafe result'),
      _branch('HOTEL', 'Hotel result'),
      _branch('RESTRO_CAFE', 'Second cafe'),
      _branch('Restro Hotel', 'Second hotel'),
      // A misleading name must not override the actual category.
      _branch('SALON', 'Restaurant Cafe Hotel Salon'),
      _branch('RESTAURANT', 'Generic restaurant'),
      _branch('KIRANA', 'Cafe Grocery'),
      _branch('PHARMACY', 'Hospital Pharmacy'),
      _branch('CLINIC', 'Clinic result'),
      _branch('OTHER', 'Cafe Hotel Grocery Salon Clinic Pharmacy'),
    ],
    updatedAt: DateTime(2026),
  );
}

Future<void> _pumpHome(
  WidgetTester tester, {
  List<CategoryBannerImage> banners = const [],
  List<Map<String, dynamic>> activity = const [],
  List<CustomerCoupon> coupons = const [],
  List<RecentVisit> visits = const [],
  bool isLoading = false,
  double? systemTextScale,
}) async {
  final scroll = ScrollController();
  addTearDown(scroll.dispose);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        userLocationProvider.overrideWith(_Location.new),
        nearbyControllerProvider.overrideWith(_Nearby.new),
        categoryBannersProvider('restaurant').overrideWith((ref) async => []),
        categoryBannersProvider('home').overrideWith((ref) async => banners),
        categoryBannersProvider('cafe').overrideWith((ref) async => []),
        categoryBannersProvider('stay').overrideWith((ref) async => []),
        bookingsStreamProvider(const []).overrideWith((ref) => AsyncData(activity)),
        recentBookingsStreamProvider.overrideWith((ref) => AsyncData(activity)),
      ],
      child: MaterialApp(
        builder: systemTextScale == null
            ? null
            : (context, child) => MediaQuery(
                data: MediaQuery.of(context).copyWith(
                  textScaler: TextScaler.linear(systemTextScale),
                ),
                child: Builder(
                  builder: (context) => HeyLaneTheme.readableText(context, child!),
                ),
              ),
        home: Scaffold(
          body: Stack(
            children: [
              Navigator(
                onGenerateRoute: (_) => MaterialPageRoute<void>(
                  builder: (_) => HomeScreen(
                    scrollController: scroll,
                    coupons: coupons,
                    recentVisits: visits,
                    isLoading: isLoading,
                  ),
                ),
              ),
              HeyLaneFloatingTabBar(
                activeTab: HeyLaneTab.home,
                onTabSelected: (_) {},
              ),
            ],
          ),
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  for (final size in [const Size(320, 568), const Size(800, 1280), const Size(740, 370)]) {
    testWidgets('home content scrolls at ${size.width} × ${size.height} with large text', (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = size;
      tester.view.viewPadding = const FakeViewPadding(top: 24, bottom: 24);
      tester.view.padding = tester.view.viewPadding;
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetViewPadding);
      addTearDown(tester.view.resetPadding);
      await _pumpHome(tester, systemTextScale: 2);
      final feed = find.byKey(const PageStorageKey('home-feed'));
      final scrollable = find.descendant(of: feed, matching: find.byType(Scrollable)).first;
      await tester.scrollUntilVisible(find.text('Quick Actions'), 150, scrollable: scrollable);
      expect(find.text('Scan').hitTestable(), findsOneWidget);
      await tester.scrollUntilVisible(find.text('Lane Rewards'), 150, scrollable: scrollable);
      expect(find.text('Lane Rewards'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }

  test('order history reads pages beyond the first 50 orders', () async {
    final preview = OwnerPreviewRuntime();
    final previousPreview = OwnerPreviewRuntime.current;
    OwnerPreviewRuntime.current = preview;
    addTearDown(() {
      OwnerPreviewRuntime.current = previousPreview;
      preview.dispose();
    });
    final cursors = <String?>[];
    preview.transport = (method, path, query, _) async {
      expect(path, '/customer/orders');
      final cursor = query?['afterId'] as String?;
      cursors.add(cursor);
      return [
        for (var index = cursor == null ? 1 : 51; index <= (cursor == null ? 50 : 51); index++)
          {'id': 'order-$index', 'grandTotal': 264, 'status': 'PAID'},
      ];
    };
    final providers = ProviderContainer(overrides: [
      sessionControllerProvider.overrideWith(_HistorySession.new),
    ]);
    addTearDown(providers.dispose);
    await providers.read(sessionControllerProvider.future);
    final subscription = providers.listen(recentCafeOrdersProvider, (_, _) {});
    addTearDown(subscription.close);
    final recent = await providers.read(recentCafeOrdersProvider.future);
    expect(cursors, [null]);
    expect(recent.orders, hasLength(50));
    final orders = await providers.read(cafeOrdersProvider.future);
    expect(cursors, [null, 'order-50']);
    expect(orders, hasLength(51));
    expect(orders.last['amount'], 264.0);
    expect(orders.last['status'], 'completed');
  });

  testWidgets('home shows category and scan controls during account loading', (
    tester,
  ) async {
    await _pumpHome(tester, isLoading: true);
    for (final category in ['Café', 'Restaurant', 'Stay', 'Salon']) {
      expect(find.text(category).hitTestable(), findsOneWidget);
    }
    expect(find.text('Scan').hitTestable(), findsOneWidget);
  });

  for (final systemScale in [1.0, 1.35]) {
    testWidgets('home aligns Quick Actions on a small phone at scale $systemScale', (
      tester,
    ) async {
      tester.view.physicalSize = const Size(320, 880);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await _pumpHome(tester, systemTextScale: systemScale);

      final quickActions = find.byKey(const ValueKey('home-quick-actions'));
      final avatar = find.descendant(
        of: find.byTooltip('Profile'),
        matching: find.byType(CurrentUserAvatar),
      );
      expect(tester.getSize(avatar), const Size(48, 48));
      final feed = find.byKey(const PageStorageKey('home-feed'));
      final pageScroll = find.descendant(of: feed, matching: find.byType(Scrollable)).first;
      await tester.scrollUntilVisible(quickActions, 120, scrollable: pageScroll);
      await Scrollable.ensureVisible(tester.element(quickActions), alignment: .55);
      await tester.pumpAndSettle();
      const actions = {
        'Book a Stay': Icons.calendar_month_outlined,
        'My Rewards': Icons.card_giftcard_outlined,
        'Saved Places': Icons.bookmark_border_rounded,
        'Offers': Icons.local_offer_outlined,
      };
      final cardRows = <double>{};
      for (final action in actions.entries) {
        final iconFinder = find.descendant(of: quickActions, matching: find.byIcon(action.value));
        final icon = tester.getCenter(iconFinder);
        final label = find.descendant(of: quickActions, matching: find.text(action.key));
        expect(tester.getCenter(label).dx, closeTo(icon.dx, 0.1));
        expect(tester.getTopLeft(label).dy, greaterThan(icon.dy));
        expect(tester.getTopLeft(label).dy - tester.getRect(iconFinder).bottom, lessThanOrEqualTo(4));
        final card = find.ancestor(of: iconFinder, matching: find.byType(InkWell)).first;
        final pairCenter = (tester.getRect(iconFinder).top + tester.getRect(label).bottom) / 2;
        expect(pairCenter, closeTo(tester.getCenter(card).dy, 1));
        cardRows.add(tester.getRect(card).top);
      }
      expect(cardRows, hasLength(systemScale == 1.0 ? 1 : 2));
      final laneRewards = find.text('Lane Rewards');
      await tester.scrollUntilVisible(
        laneRewards,
        200,
        scrollable: pageScroll,
      );
      expect(tester.widget<Text>(laneRewards).style?.fontSize, greaterThanOrEqualTo(20));
      expect(find.descendant(
        of: find.byType(HomeLaneRewards),
        matching: find.byIcon(Icons.arrow_forward_rounded),
      ), findsOneWidget);
      expect(find.text('Offers & Events'), findsNothing);
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets('home shows a rotating banner only when the feed is idle', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(600, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await _pumpHome(
      tester,
      banners: const [
        CategoryBannerImage('', 'Coffee', headline: 'First banner'),
        CategoryBannerImage('', 'Stay', headline: 'Second banner'),
      ],
    );

    final firstBanner = find.text('First banner');
    final secondBanner = find.text('Second banner');
    final drag = await tester.startGesture(tester.getCenter(firstBanner));
    await drag.moveBy(const Offset(0, -100));
    await tester.pump(const Duration(seconds: 3));
    expect(firstBanner, findsOneWidget);
    expect(secondBanner, findsNothing);

    await drag.up();
    await tester.pumpAndSettle();
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();
    expect(firstBanner, findsNothing);
    expect(secondBanner, findsOneWidget);
  });

  testWidgets('Restaurant opens the full restaurant directory on the first tap', (
    tester,
  ) async {
    await _pumpHome(tester);
    await tester.tap(find.text('Restaurant'));
    await tester.pumpAndSettle();

    final screen = tester.widget<CategoryDirectoryScreen>(
      find.byType(CategoryDirectoryScreen),
    );
    expect(screen.categoryKey, 'restaurant');
    expect(screen.categoryTitle, 'Restaurants');
    expect(find.byType(BottomSheet), findsNothing);

    for (final name in ['Second cafe', 'Second hotel', 'Generic restaurant']) {
      expect(find.text(name), findsOneWidget);
    }
    for (final name in [
      'Cafe result',
      'Hotel result',
      'Restaurant Cafe Hotel Salon',
    ]) {
      expect(find.text(name), findsNothing);
    }
    final cards = tester.widgetList<DirectoryBusinessCard>(
      find.byType(DirectoryBusinessCard),
    );
    expect(cards, hasLength(3));
    expect(
      cards.every((card) => card.categoryIcon == HeyLaneIconName.catRestaurant),
      isTrue,
    );

    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.byType(CategoryDirectoryScreen), findsNothing);
    expect(find.text('Restaurant'), findsOneWidget);
    await tester.pumpWidget(const SizedBox.shrink());
  });

  testWidgets('home shows four active categories, four coming-soon tiles, and the managed banner', (tester) async {
    tester.view.physicalSize = const Size(600, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await _pumpHome(tester, banners: const [
      CategoryBannerImage('', 'Coffee',
        headline: 'Discover cafés near you',
        subtitle: 'Coffee and desserts',
        ctaLabel: 'Explore Cafés',
        ctaDestination: 'cafe',
      ),
    ]);

    final firstRow = ['Café', 'Restaurant', 'Stay', 'Salon'];
    for (final label in firstRow) {
      expect(tester.getTopLeft(find.text(label)).dy, tester.getTopLeft(find.text('Café')).dy);
    }
    for (var i = 1; i < firstRow.length; i++) {
      expect(tester.getTopLeft(find.text(firstRow[i])).dx, greaterThan(tester.getTopLeft(find.text(firstRow[i - 1])).dx));
    }
    expect(find.text('Coming soon'), findsNWidgets(4));
    await tester.tap(find.text('Grocery'));
    await tester.pumpAndSettle();
    expect(find.byType(CategoryDirectoryScreen), findsNothing);

    for (final label in ['Discover cafés near you', 'Quick Actions', 'Book a Stay', 'My Rewards', 'Saved Places']) {
      expect(find.text(label), findsOneWidget);
    }
    expect(find.descendant(
      of: find.byKey(const ValueKey('home-quick-actions')),
      matching: find.text('Offers'),
    ), findsOneWidget);
    await tester.ensureVisible(find.text('Explore Cafés'));
    await tester.tap(find.text('Explore Cafés'));
    await tester.pumpAndSettle();
    expect(tester.widget<CategoryDirectoryScreen>(find.byType(CategoryDirectoryScreen)).categoryKey, 'cafe');
    await tester.pageBack();
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Book a Stay'));
    await tester.tap(find.text('Book a Stay'));
    await tester.pumpAndSettle();
    expect(find.byType(MyBookingsScreen), findsOneWidget);
    expect(find.text('Bookings & Orders'), findsOneWidget);
    await tester.tap(find.text('Find a Stay'));
    await tester.pumpAndSettle();
    expect(tester.widget<CategoryDirectoryScreen>(find.byType(CategoryDirectoryScreen)).categoryKey, 'stay');
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox.shrink());
  });

  testWidgets('home shows prices, completed orders, claimed offers and nearby category filters', (tester) async {
    tester.view.physicalSize = const Size(640, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await _pumpHome(
      tester,
      activity: const [
        {
          'id': 'cafe-order', 'type': 'cafe', 'businessName': 'Cafe result',
          'status': 'completed', 'amount': 264.0, 'itemCount': 2, 'createdAt': '2026-12-19T08:10:00Z',
          'orderNumber': 'ORDER-264', 'serviceName': 'Two iced coffees',
        },
        {
          'id': 'hotel-booking', 'type': 'hotel', 'businessName': 'Hotel result',
          'status': 'confirmed', 'amount': 999.0, 'createdAt': '2026-12-19T08:00:00Z',
          'serviceName': 'Courtyard Queen', 'stayMode': 'HOURLY', 'hourlyPackHours': 3,
          'bookingNumber': 'HTL-999', 'checkIn': '2026-12-19', 'arrivalTime': '15:00',
        },
      ],
      coupons: const [
        CustomerCoupon(id: 'gift', businessName: 'Cafe result', title: 'Coffee gift', description: 'One coffee', claimed: true),
        CustomerCoupon(id: 'offer', businessName: 'Cafe result', title: 'Available offer', description: '', claimed: false),
      ],
      visits: [
        RecentVisit(
          id: 'visit', businessName: 'Visit place', branchName: 'Main branch',
          occurredAt: DateTime.utc(2026, 12, 19, 7),
          summary: 'In-store Bill', amount: 180,
        ),
      ],
    );
    expect(find.textContaining('₹264'), findsOneWidget);
    expect(find.textContaining('₹999'), findsOneWidget);
    expect(find.textContaining('₹180'), findsOneWidget);
    expect(find.text('Two iced coffees'), findsOneWidget);
    expect(find.text('Order ORDER-264'), findsOneWidget);
    expect(find.text('Courtyard Queen'), findsOneWidget);
    expect(find.text('3 hr stay'), findsOneWidget);
    expect(find.text('Booking HTL-999'), findsOneWidget);
    expect(find.text('Main branch'), findsWidgets);
    final feed = find.byKey(const PageStorageKey('home-feed'));
    final pageScroll = find.descendant(of: feed, matching: find.byType(Scrollable)).first;
    final scrollPosition = tester.state<ScrollableState>(pageScroll).position;
    final activityTop = tester.getTopLeft(find.text('Your Activity')).dy;
    final searchLabel = find.text('Try "filter coffee" or a place');
    final allActivity = find.text('All activity');
    final nearbyHeading = find.text('Around You');
    await tester.scrollUntilVisible(nearbyHeading, 180, scrollable: pageScroll);
    expect(
      tester.getTopLeft(nearbyHeading).dy + scrollPosition.pixels,
      greaterThan(activityTop),
    );
    expect(searchLabel.hitTestable(), findsOneWidget);
    expect(find.text('Scan').hitTestable(), findsOneWidget);
    await Scrollable.ensureVisible(tester.element(allActivity), alignment: .55);
    await tester.pumpAndSettle();
    expect(tester.getTopLeft(allActivity).dy, lessThan(tester.getTopLeft(nearbyHeading).dy));
    await tester.tap(allActivity);
    await tester.pumpAndSettle();
    expect(find.text('Bookings & Orders'), findsOneWidget);
    expect(find.text('Cafe result'), findsOneWidget);
    expect(find.text('Hotel result'), findsOneWidget);
    expect(find.text('Visit place'), findsOneWidget);
    await tester.tap(find.byTooltip('Back'));
    await tester.pumpAndSettle();
    tester.state<ScrollableState>(pageScroll).position.jumpTo(0);
    await tester.pumpAndSettle();
    await tester.tap(find.text('My Rewards'));
    await tester.pumpAndSettle();
    expect(find.text('Coffee gift'), findsOneWidget);
    expect(find.text('Available offer'), findsNothing);
    await tester.pageBack();
    await tester.pumpAndSettle();

    final stayFilter = find.widgetWithText(ChoiceChip, 'Stays');
    await tester.scrollUntilVisible(stayFilter, 220, scrollable: pageScroll);
    await Scrollable.ensureVisible(tester.element(stayFilter), alignment: .5);
    await tester.pumpAndSettle();
    expect(stayFilter.hitTestable(), findsOneWidget);
    await tester.tap(stayFilter);
    await tester.pumpAndSettle();
    expect(find.text('Around You'), findsOneWidget);
    final nearby = find.byType(HomeNearbySection);
    expect(find.descendant(of: nearby, matching: find.text('Hotel result')), findsOneWidget);
    expect(find.descendant(of: nearby, matching: find.byTooltip('Add to favorites')), findsOneWidget);
    final previous = AppShellController.onSelectTab;
    addTearDown(() => AppShellController.onSelectTab = previous);
    HeyLaneTab? selectedTab;
    AppShellController.onSelectTab = (tab, {categoryFilter, required focusLocation}) => selectedTab = tab;
    final viewMap = find.text('View on Map');
    await Scrollable.ensureVisible(tester.element(viewMap), alignment: .45);
    await tester.pumpAndSettle();
    await tester.tap(viewMap);
    expect(selectedTab, HeyLaneTab.laneMaps);

    final rewards = find.text('Lane Rewards');
    await tester.scrollUntilVisible(rewards, 160, scrollable: pageScroll);
    await Scrollable.ensureVisible(tester.element(rewards), alignment: .5);
    await tester.pumpAndSettle();
    expect(find.text('Your points & passes'), findsNothing);
    expect(find.text('Earn points at participating places and collect passes.'), findsOneWidget);
    await tester.tap(rewards);
    expect(selectedTab, HeyLaneTab.passes);
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox.shrink());
  });

  const directories = {
    'cafe': ('CAFE', HeyLaneIconName.catCafe),
    'stay': ('HOTEL', HeyLaneIconName.catStay),
    'grocery': ('KIRANA', HeyLaneIconName.catGrocery),
    'pharmacy': ('PHARMACY', HeyLaneIconName.catPharmacy),
    'clinic': ('CLINIC', HeyLaneIconName.catClinic),
    'salon': ('SALON', HeyLaneIconName.catSalon),
  };
  for (final entry in directories.entries) {
    testWidgets('${entry.key} lists only its registered category', (
      tester,
    ) async {
      final (registeredCategory, categoryIcon) = entry.value;
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            userLocationProvider.overrideWith(_Location.new),
            nearbyControllerProvider.overrideWith(_Nearby.new),
            categoryBannersProvider(entry.key).overrideWith((ref) async => []),
          ],
          child: MaterialApp(
            home: CategoryDirectoryScreen(
              categoryTitle: entry.key,
              categoryIcon: categoryIcon,
              categoryKey: entry.key,
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      for (final category in [
        ...directories.values.map((directory) => directory.$1),
        'RESTRO_CAFE',
        'Restro Hotel',
        'RESTAURANT',
        'OTHER',
      ]) {
        expect(
          find.byKey(ValueKey(category)),
          category == registeredCategory ? findsOneWidget : findsNothing,
        );
      }
      final card = find.byType(DirectoryBusinessCard);
      expect(card, findsOneWidget);
      final thumbnail = find.descendant(
        of: card,
        matching: find.byType(HeyLaneNetworkImage),
      );
      expect(tester.getSize(thumbnail), const Size(124, 116));
      expect(
        tester.widget<HeyLaneNetworkImage>(thumbnail).fallbackIcon,
        categoryIcon,
      );
      expect(find.text('07:00 – 23:00'), findsOneWidget);
      expect(find.text('1.5 km away'), findsOneWidget);
    });
  }
}
