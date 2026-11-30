import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/features/nearby/domain/nearby_models.dart';
import 'package:scanloyal_customer/features/nearby/presentation/nearby_controller.dart';
import 'package:scanloyal_customer/screens/category/cafe_directory_screen.dart';
import 'package:scanloyal_customer/screens/category/forward_banner_slide.dart';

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
    'autoplay advances every two seconds even with animations disabled',
    (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            nearbyControllerProvider.overrideWith(_Nearby.new),
            userLocationProvider.overrideWith(_Location.new),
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
      Image activeBanner() {
        final slide = tester.widget<ForwardBannerSlide>(
          find.byType(ForwardBannerSlide),
        );
        return (slide.child as SizedBox).child! as Image;
      }

      expect(
        (activeBanner().image as AssetImage).assetName,
        'assets/cafe/banner-1.png',
      );
      await tester.pump(const Duration(milliseconds: 1999));
      expect(
        (activeBanner().image as AssetImage).assetName,
        'assets/cafe/banner-1.png',
      );
      for (var tick = 1; tick <= 5; tick++) {
        await tester.pump(Duration(milliseconds: tick == 1 ? 1 : 2000));
        await tester.pump();
        expect(
          (activeBanner().image as AssetImage).assetName,
          'assets/cafe/banner-${tick % 4 + 1}.png',
        );
      }
      await tester.pumpWidget(const SizedBox());
    },
  );
}
