import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_repository.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/category/cafe_directory_screen.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:scanloyal_customer/screens/category/directory_business_card.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();

  @override
  Future<bool> locate({bool requestPermission = true}) async => throw StateError('Must not request location');
}

class _Photos implements NearbyRepository {
  int version = 0;
  bool fail = false;
  final requests = <bool>[];

  @override
  Future<NearbySnapshot> load({double? latitude, double? longitude,
    double? north, double? south, double? east, double? west,
    bool forceRefresh = false}) async {
    requests.add(forceRefresh);
    if (fail) throw StateError('Dummy offline connection');
    return NearbySnapshot(updatedAt: DateTime(2026), branches: [
      for (final id in ['published', 'legacy', 'empty'])
        NearbyBranch(id: id, businessId: 'business-$id',
          businessName: 'Cafe $id', branchName: '', category: 'CAFE',
          address: 'Dummy Street', latitude: 12, longitude: 77,
          distanceKm: id == 'published' ? 0 : id == 'legacy' ? 1 : 2,
          coverUrl: id == 'published' ? 'https://dummy.invalid/photo-$version.jpg'
            : id == 'legacy' ? 'https://dummy.invalid/old.jpg' : null,
          logoUrl: id == 'published' ? 'https://dummy.invalid/logo.png' : null),
    ]);
  }
}

void main() {
  testWidgets('business cards slide through only their own cover photos', (
    tester,
  ) async {
    const restaurant = NearbyBranch(
      id: 'restaurant',
      businessId: 'restaurant',
      businessName: 'Restaurant',
      branchName: 'Main branch',
      address: '',
      latitude: 0,
      longitude: 0,
      category: 'RESTAURANT',
      coverUrl: 'https://dummy.invalid/front.jpg',
      coverPhotos: [
        'https://dummy.invalid/front.jpg',
        'https://dummy.invalid/patio.jpg',
      ],
      logoUrl: 'https://dummy.invalid/logo.jpg',
    );
    const stay = NearbyBranch(
      id: 'stay',
      businessId: 'stay',
      businessName: 'Stay',
      branchName: 'Main branch',
      address: '',
      latitude: 0,
      longitude: 0,
      category: 'HOTEL',
      coverPhotos: [
        'https://dummy.invalid/lobby.jpg',
        'https://dummy.invalid/room.jpg',
      ],
    );
    var opens = 0;
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    Widget directory({required bool reduceMotion}) => MaterialApp(
      home: MediaQuery(
        data: MediaQueryData(disableAnimations: reduceMotion),
        child: Scaffold(
          body: ListView(
            children: [
              DirectoryBusinessCard(
                key: const ValueKey('restaurant'),
                branch: restaurant,
                categoryIcon: HeyLaneIconName.catRestaurant,
                onTap: () => opens++,
              ),
              DirectoryBusinessCard(
                key: const ValueKey('stay'),
                branch: stay,
                categoryIcon: HeyLaneIconName.catStay,
                onTap: () => opens++,
              ),
            ],
          ),
        ),
      ),
    );

    Finder card(String id) => find.byKey(ValueKey(id));
    void expectPhoto(String id, String file, String count) {
      final image = find.descendant(
        of: card(id),
        matching: find.byType(HeyLaneNetworkImage),
      );
      expect(
        tester.widget<HeyLaneNetworkImage>(image).url,
        'https://dummy.invalid/$file.jpg',
      );
      expect(
        find.descendant(of: card(id), matching: find.text(count)),
        findsOneWidget,
      );
    }

    await tester.pumpWidget(directory(reduceMotion: false));
    expectPhoto('restaurant', 'front', '1/2');
    expectPhoto('stay', 'lobby', '1/2');
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();
    expectPhoto('restaurant', 'patio', '2/2');
    expectPhoto('stay', 'room', '2/2');
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();
    expectPhoto('restaurant', 'front', '1/2');

    await tester.pumpWidget(directory(reduceMotion: true));
    await tester.pump(const Duration(seconds: 4));
    expectPhoto('restaurant', 'front', '1/2');
    final pages = find.descendant(
      of: card('restaurant'),
      matching: find.byType(PageView),
    );
    await tester.drag(pages, const Offset(-110, 0));
    await tester.pumpAndSettle();
    expectPhoto('restaurant', 'patio', '2/2');
    expectPhoto('stay', 'lobby', '1/2');
    expect(opens, 0);
    await tester.tap(find.text('Restaurant'));
    expect(opens, 1);
    await tester.pumpWidget(const SizedBox.shrink());
  });

  for (final width in [320.0, 390.0]) {
    testWidgets('Cafe photo refresh, legacy and empty slots at width $width', (tester) async {
      tester.view.physicalSize = Size(width, 1500);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final repo = _Photos();
      final container = ProviderContainer(overrides: [
        userLocationProvider.overrideWith(_Location.new),
        nearbyRepositoryProvider.overrideWithValue(repo),
        categoryBannersProvider('cafe').overrideWith((ref) async => []),
      ]);
      addTearDown(container.dispose);
      final subscription = container.listen(nearbyControllerProvider, (_, _) {});
      addTearDown(subscription.close);
      await container.read(nearbyControllerProvider.future);
      repo.version = 1;
      await tester.pumpWidget(UncontrolledProviderScope(container: container,
        child: const MaterialApp(home: CafeDirectoryScreen())));
      await tester.pumpAndSettle();

      Finder slot(String id) => find.descendant(of: find.byKey(ValueKey(id)),
        matching: find.byType(HeyLaneNetworkImage));
      expect(tester.widget<HeyLaneNetworkImage>(slot('published')).url,
        'https://dummy.invalid/photo-1.jpg');
      expect(tester.widget<HeyLaneNetworkImage>(slot('legacy')).url,
        'https://dummy.invalid/old.jpg');
      expect(tester.widget<HeyLaneNetworkImage>(slot('empty')).url, isNull);
      final image = tester.widget<HeyLaneNetworkImage>(slot('published'));
      expect(image.fit, BoxFit.cover);
      expect(tester.getSize(slot('published')), Size(width < 360 ? 100 : 124, 116));
      expect(repo.requests, [false, true]);

      repo.version = 2;
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.paused);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
      tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
      await tester.pumpAndSettle();
      expect(tester.widget<HeyLaneNetworkImage>(slot('published')).url,
        'https://dummy.invalid/photo-2.jpg');

      repo.fail = true;
      await container.read(nearbyControllerProvider.notifier).refreshFromSavedLocation();
      await tester.pump();
      expect(tester.widget<HeyLaneNetworkImage>(slot('published')).url,
        'https://dummy.invalid/photo-2.jpg');
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    });
  }
}
