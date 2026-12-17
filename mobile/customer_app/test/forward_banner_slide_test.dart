import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/location/user_location_provider.dart';
import 'package:scanloyal_customer/screens/category/category_directory_header.dart';

class _Location extends UserLocationController {
  @override
  UserLocationState build() => const UserLocationState();
}

void main() {
  testWidgets(
    'banner autoplay wraps forward and yields to an interrupted drag',
    (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            userLocationProvider.overrideWith(_Location.new),
            categoryBannersProvider('restaurant').overrideWith(
              (ref) async => [
                for (var i = 0; i < 4; i++)
                  CategoryBannerImage(
                    'https://banner.test/$i.png',
                    'Banner $i',
                  ),
              ],
            ),
          ],
          child: const MaterialApp(
            home: Scaffold(
              body: CategoryDirectoryHeader(category: 'restaurant'),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final pager = find.byType(PageView);
      final controller = tester.widget<PageView>(pager).controller!;
      final initial = controller.page!;
      for (var i = 1; i <= 5; i++) {
        await tester.pump(const Duration(seconds: 3));
        await tester.pump(const Duration(milliseconds: 175));
        expect(controller.page, greaterThan(initial + i - 1));
        expect(controller.page, lessThan(initial + i));
        await tester.pumpAndSettle();
        expect(controller.page, initial + i);
      }
      // Autoplay must wait while the finger is down, including at a wrap.
      final gesture = await tester.startGesture(tester.getCenter(pager));
      await gesture.moveBy(const Offset(25, 0));
      await gesture.moveBy(const Offset(90, 0));
      await tester.pump(const Duration(milliseconds: 50));
      final duringDrag = controller.page!;
      expect(duringDrag, lessThan(initial + 5));
      await tester.pump(const Duration(seconds: 4));
      expect(controller.page, duringDrag);
      await gesture.moveBy(const Offset(-40, 0));
      await tester.pump(const Duration(milliseconds: 50));
      expect(controller.page, greaterThan(duringDrag));
      await gesture.up();
      await tester.pumpAndSettle();
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );
}
