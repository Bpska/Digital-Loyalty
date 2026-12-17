import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:scanloyal_customer/screens/category/category_directory_screen.dart';
import 'package:scanloyal_customer/screens/category/directory_business_card.dart';
import 'package:scanloyal_customer/screens/home_screen.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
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

Future<void> _pumpHome(WidgetTester tester) async {
  final scroll = ScrollController();
  addTearDown(scroll.dispose);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        userLocationProvider.overrideWith(_Location.new),
        nearbyControllerProvider.overrideWith(_Nearby.new),
        categoryBannersProvider('restaurant').overrideWith((ref) async => []),
      ],
      child: MaterialApp(
        home: Scaffold(
          body: Stack(
            children: [
              Navigator(
                onGenerateRoute: (_) => MaterialPageRoute<void>(
                  builder: (_) => HomeScreen(scrollController: scroll),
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
  testWidgets('Restaurants opens the full directory on the first tap', (
    tester,
  ) async {
    await _pumpHome(tester);
    await tester.tap(find.text('Restaurants'));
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
    expect(find.text('Restaurants'), findsOneWidget);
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
