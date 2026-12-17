// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/core/utils/time_format.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/category/cafe_directory_screen.dart';
import 'package:scanloyal_customer/screens/category/directory_filter_bar.dart';

class _TestNearby extends NearbyController {
  @override
  Future<NearbySnapshot> build() async => NearbySnapshot(
    branches: [
      const NearbyBranch(
        id: 'branch-1',
        businessId: 'biz-1',
        businessName: 'sibus Caffe',
        branchName: 'Main Branch',
        address: 'Chandaka, Bhubaneswar',
        latitude: 20.3,
        longitude: 85.8,
        category: 'CAFE',
        isOpen: true,
        openingHours: '07:00 – 23:00',
        openingHoursTimeFormat: '12h',
        distanceKm: 4.5,
        tagline: 'Your daily ritual, brewed to perfection.',
        description: 'Warm sunlit cafe serving handcrafted specialty coffee and pastries.',
      ),
      const NearbyBranch(
        id: 'branch-2',
        businessId: 'biz-2',
        businessName: 'Kalinga Cafe',
        branchName: 'Puri',
        address: 'VIP Road, Puri',
        latitude: 19.8,
        longitude: 85.8,
        category: 'CAFE',
        isOpen: false,
        openingHours: '08:00 – 22:00',
        openingHoursTimeFormat: '24h',
        distanceKm: 1.2,
      ),
    ],
    updatedAt: DateTime(2026),
  );
}

class _TestLocation extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets('renders title count, filter bar, open/saved filters, sort, and bookmark toggle', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          nearbyControllerProvider.overrideWith(_TestNearby.new),
          userLocationProvider.overrideWith(_TestLocation.new),
        ],
        child: const MaterialApp(
          home: CafeDirectoryScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Cafés (2)'), findsOneWidget);
    expect(find.text('Great coffee, good vibes!'), findsOneWidget);
    expect(find.text('Filters'), findsOneWidget);
    expect(tester.getTopLeft(find.text('Filters')).dx, lessThan(80));
    expect(find.text('Your daily ritual, brewed to perfection.'), findsOneWidget);
    expect(find.text('Warm sunlit cafe serving handcrafted specialty coffee and pastries.'), findsOneWidget);
    // Respects owner-selected 12h vs 24h time format on cards
    expect(find.text('7:00 AM – 11:00 PM'), findsOneWidget);
    expect(find.text('08:00 – 22:00'), findsOneWidget);
    // Bookmark button sits at top-right, chevron arrow sits below it at bottom-right
    final bookmarkTopRight = tester.getTopRight(find.byType(DirectoryBookmarkButton).first);
    final chevronBottomRight = tester.getBottomRight(find.byIcon(Icons.chevron_right).first);
    expect(bookmarkTopRight.dy, lessThan(chevronBottomRight.dy));
    expect((bookmarkTopRight.dx - chevronBottomRight.dx).abs(), lessThanOrEqualTo(6.0));
    // Auto-open on first load
    expect(find.text('Sort: Distance'), findsOneWidget);
    expect(find.text('Open Now'), findsOneWidget);
    expect(find.text('Saved'), findsOneWidget);

    // Filter Open Now -> only sibus Caffe remains
    await tester.tap(find.text('Open Now'));
    await tester.pumpAndSettle();
    expect(find.text('Cafés (1)'), findsOneWidget);
    expect(find.text('sibus Caffe'), findsOneWidget);
    expect(find.text('Kalinga Cafe'), findsNothing);
    expect(find.text('1'), findsOneWidget); // active filter badge

    // Tap Filters -> smoothly retracts inside Filters while staying left-aligned
    await tester.tap(find.text('Filters'));
    await tester.pumpAndSettle();
    expect(find.text('Sort: Distance'), findsNothing);
    expect(find.text('Open Now'), findsNothing);
    expect(find.text('Saved'), findsNothing);
    expect(find.text('1'), findsOneWidget);
    expect(tester.getTopLeft(find.text('Filters')).dx, lessThan(80));

    // Tap Filters again -> smoothly re-expands Sort, Open Now, Saved
    await tester.tap(find.text('Filters'));
    await tester.pumpAndSettle();
    expect(find.text('Sort: Distance'), findsOneWidget);
    expect(find.text('Open Now'), findsOneWidget);
    expect(find.text('Saved'), findsOneWidget);
    await tester.tap(find.text('Open Now'));
    await tester.pumpAndSettle();
    expect(find.text('Cafés (2)'), findsOneWidget);

    // Kalinga Cafe is nearest (1.2 km) so its bookmark button is first
    await tester.tap(find.byType(DirectoryBookmarkButton).first);
    await tester.pumpAndSettle();

    await tester.tap(find.text('Saved'));
    await tester.pumpAndSettle();
    expect(find.text('Cafés (1)'), findsOneWidget);
    expect(find.text('Kalinga Cafe'), findsOneWidget);
    expect(find.text('sibus Caffe'), findsNothing);
  });

  test('formatBusinessHours respects 12h and 24h owner format settings', () {
    expect(formatBusinessHours('07:00 – 23:00', timeFormat: '12h'), '7:00 AM – 11:00 PM');
    expect(formatBusinessHours('07:00 – 23:00', timeFormat: '24h'), '07:00 – 23:00');
    expect(formatBusinessHours('7:00 AM – 11:00 PM', timeFormat: '24h'), '07:00 – 23:00');
    expect(formatBusinessHours('7:00 AM – 11:00 PM', timeFormat: '12h'), '7:00 AM – 11:00 PM');
    expect(formatBusinessHours('Closed today', timeFormat: '24h'), 'Closed today');
    expect(formatBusinessHours('Open 24 hours', timeFormat: '24h'), 'Open 24 hours');
  });
}
