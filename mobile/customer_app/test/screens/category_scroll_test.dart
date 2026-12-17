import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:scanloyal_customer/screens/category/category_directory_screen.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';

const _categories = [
  'restaurant',
  'stay',
  'salon',
  'cafe',
  'grocery',
  'pharmacy',
  'clinic',
];

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

class _Nearby extends NearbyController {
  _Nearby(this.category);
  final String category;
  @override
  Future<NearbySnapshot> build() async => NearbySnapshot(
    updatedAt: DateTime(2026),
    branches: List.generate(
      60,
      (i) => NearbyBranch(
        id: 'branch-$i',
        businessId: 'business-$i',
        businessName: 'Business ${i.toString().padLeft(3, '0')}',
        branchName: '',
        category: category,
        address: 'Main Street',
        latitude: 12,
        longitude: 77,
        distanceKm: i.toDouble(),
      ),
    ),
  );
}

Future<void> _open(WidgetTester tester, String category) async {
  final id = {
    'restaurant': 'RESTAURANT',
    'stay': 'HOTEL',
    'salon': 'SALON',
    'cafe': 'CAFE',
    'grocery': 'GROCERY',
    'pharmacy': 'PHARMACY',
    'clinic': 'CLINIC',
  }[category]!;
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        userLocationProvider.overrideWith(_Location.new),
        nearbyControllerProvider.overrideWith(() => _Nearby(id)),
        categoryBannersProvider(category).overrideWith(
          (ref) async => [
            for (var i = 0; i < 3; i++)
              CategoryBannerImage('https://banner.test/$i.png', 'Banner $i'),
          ],
        ),
      ],
      child: MaterialApp(
        home: CategoryDirectoryScreen(
          categoryKey: category,
          categoryTitle: category,
          categoryIcon: HeyLaneIconName.catRestaurant,
        ),
      ),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  for (final category in _categories) {
    testWidgets('$category banner follows swipes in both directions', (
      tester,
    ) async {
      await _open(tester, category);
      final pager = find.byType(PageView);
      final controller = tester.widget<PageView>(pager).controller!;
      final initialPage = controller.page!;
      final banner = find
          .byKey(const ValueKey('https://banner.test/0.png'))
          .first;
      final origin = tester.getTopLeft(banner).dx;
      await tester.fling(banner, const Offset(-300, 0), 1000);
      await tester.pump(const Duration(milliseconds: 100));
      final incoming = find
          .byKey(const ValueKey('https://banner.test/1.png'))
          .first;
      expect(
        tester.getTopLeft(incoming).dx,
        greaterThan(origin),
        reason: 'A left swipe must bring the next banner in from the right',
      );
      await tester.pumpAndSettle();
      expect(controller.page, initialPage + 1);
      await tester.fling(pager, const Offset(300, 0), 1000);
      await tester.pumpAndSettle();
      expect(controller.page, initialPage);
      final gesture = await tester.startGesture(tester.getCenter(pager));
      await gesture.moveBy(const Offset(-25, 0));
      await gesture.moveBy(const Offset(-80, 0));
      await tester.pump(const Duration(milliseconds: 50));
      final duringDrag = controller.page!;
      expect(duringDrag, greaterThan(initialPage));
      await gesture.moveBy(const Offset(40, 0));
      await tester.pump(const Duration(milliseconds: 50));
      expect(controller.page, lessThan(duringDrag));
      await gesture.up();
      await tester.pumpAndSettle();
      await tester.pumpWidget(const SizedBox.shrink());
    });
  }

  for (final category in _categories) {
    testWidgets('$category vertical slow drags, flicks, reversals and edges', (
      tester,
    ) async {
      await _open(tester, category);
      final list = find.byType(CustomScrollView);
      final scroll = tester
          .state<ScrollableState>(
            find.descendant(of: list, matching: find.byType(Scrollable)).first,
          )
          .position;
      final header = find.byType(CategoryDirectoryHeader);
      final initialHeader = tester.getTopLeft(header).dy;
      final gesture = await tester.startGesture(const Offset(400, 480));
      await gesture.moveBy(const Offset(0, -25));
      await tester.pump();
      var previous = scroll.pixels;
      for (var i = 0; i < 3; i++) {
        await gesture.moveBy(const Offset(0, -35));
        await tester.pump(const Duration(milliseconds: 80));
        expect(scroll.pixels, greaterThan(previous));
        previous = scroll.pixels;
      }
      expect(tester.getTopLeft(header).dy, lessThan(initialHeader));
      await gesture.moveBy(const Offset(0, 45));
      await tester.pump(const Duration(milliseconds: 80));
      expect(scroll.pixels, lessThan(previous));
      await gesture.up();
      await tester.pumpAndSettle();

      previous = scroll.pixels;
      await tester.fling(list, const Offset(0, -450), 1800);
      await tester.pumpAndSettle();
      expect(scroll.pixels, greaterThan(previous));
      previous = scroll.pixels;
      await tester.fling(list, const Offset(0, 300), 1200);
      await tester.pumpAndSettle();
      expect(scroll.pixels, lessThan(previous));

      scroll.jumpTo(scroll.maxScrollExtent);
      await tester.pump();
      await tester.drag(list, const Offset(0, -80));
      await tester.pumpAndSettle();
      expect(scroll.pixels, closeTo(scroll.maxScrollExtent, 0.5));
      expect(find.text('Business 059').hitTestable(), findsOneWidget);
      expect(find.text('Business 000'), findsNothing);
      await tester.drag(list, const Offset(0, 160));
      await tester.pumpAndSettle();
      expect(scroll.pixels, lessThan(scroll.maxScrollExtent));

      scroll.jumpTo(scroll.minScrollExtent);
      await tester.pump();
      await tester.drag(list, const Offset(0, 80));
      await tester.pumpAndSettle();
      expect(scroll.pixels, closeTo(scroll.minScrollExtent, 0.5));
      expect(tester.getTopLeft(header).dy, closeTo(initialHeader, 0.5));
      expect(find.text('Business 059'), findsNothing);
      if (category == 'cafe') {
        scroll.jumpTo(160);
        await tester.pump();
      }
      await tester.scrollUntilVisible(
        find.text('Business 000'),
        80,
        scrollable: find
            .descendant(of: list, matching: find.byType(Scrollable))
            .first,
      );
      expect(find.text('Business 000'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
    });
  }
}
