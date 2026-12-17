import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/category/cafe_directory_screen.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';

class _Nearby extends NearbyController {
  @override
  Future<NearbySnapshot> build() async =>
      NearbySnapshot(branches: [], updatedAt: DateTime(2026));
}

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

void main() {
  testWidgets(
    'cached category banners advance every three seconds with animations disabled',
    (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            nearbyControllerProvider.overrideWith(_Nearby.new),
            userLocationProvider.overrideWith(_Location.new),
            categoryBannersProvider('cafe').overrideWith(
              (ref) async => [
                for (var index = 1; index <= 4; index++)
                  CategoryBannerImage(
                    'https://images.example/banner-$index.png',
                    'Banner $index',
                  ),
              ],
            ),
          ],
          child: MaterialApp(
            builder: (context, child) => MediaQuery(
              data: MediaQuery.of(context).copyWith(disableAnimations: true),
              child: child!,
            ),
            home: const CafeDirectoryScreen(),
          ),
        ),
      );
      await tester.pump();
      await tester.pump();
      HeyLaneNetworkImage activeBanner() {
        final pager = tester.widget<PageView>(find.byType(PageView));
        final index = pager.controller!.page!.round() % 4 + 1;
        return tester.widget<HeyLaneNetworkImage>(
          find.byWidgetPredicate(
            (widget) =>
                widget is HeyLaneNetworkImage &&
                widget.url == 'https://images.example/banner-$index.png',
          ),
        );
      }

      expect(activeBanner().url, 'https://images.example/banner-1.png');
      await tester.pump(const Duration(milliseconds: 2999));
      expect(activeBanner().url, 'https://images.example/banner-1.png');
      for (var tick = 1; tick <= 5; tick++) {
        await tester.pump(Duration(milliseconds: tick == 1 ? 1 : 3000));
        await tester.pump();
        expect(
          activeBanner().url,
          'https://images.example/banner-${tick % 4 + 1}.png',
        );
      }
      await tester.pumpWidget(const SizedBox());
    },
  );
}
