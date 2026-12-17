import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/widgets/fixed_hero_sheet.dart';

void main() {
  testWidgets(
    'photo slider keeps moving inside its fixed frame under the sheet',
    (tester) async {
      final controller = PageController();
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: FixedHeroSheet(
              heroHeight: 400,
              hero: SizedBox(
                key: const ValueKey('frame'),
                child: PageView(
                  controller: controller,
                  children: const [
                    ColoredBox(color: Colors.green),
                    ColoredBox(color: Colors.orange),
                  ],
                ),
              ),
              child: const SizedBox(key: ValueKey('sheet'), height: 1400),
            ),
          ),
        ),
      );
      final position = tester.getTopLeft(find.byKey(const ValueKey('frame')));
      // Horizontal swipes still reach the carousel through the transparent gap.
      await tester.dragFrom(const Offset(600, 150), const Offset(-500, 0));
      await tester.pumpAndSettle();
      expect(controller.page, 1);
      await tester.drag(
        find.byType(SingleChildScrollView),
        const Offset(0, -200),
      );
      await tester.pumpAndSettle();
      // Programmatic autoplay is independent of the foreground sheet scroll.
      controller.animateToPage(
        0,
        duration: const Duration(milliseconds: 450),
        curve: Curves.easeInOut,
      );
      await tester.pumpAndSettle();
      expect(controller.page, 0);
      expect(tester.getTopLeft(find.byKey(const ValueKey('frame'))), position);
      await tester.pumpWidget(const SizedBox());
      controller.dispose();
    },
  );

  testWidgets(
    'hero stays fixed while content moves over it and remains tappable',
    (tester) async {
      var taps = 0;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: FixedHeroSheet(
              heroHeight: 400,
              hero: GestureDetector(
                onTap: () => taps++,
                behavior: HitTestBehavior.opaque,
                child: const ColoredBox(
                  key: ValueKey('photo'),
                  color: Colors.green,
                ),
              ),
              child: const SizedBox(key: ValueKey('details'), height: 1400),
            ),
          ),
        ),
      );
      final heroBefore = tester.getTopLeft(find.byKey(const ValueKey('photo')));
      final detailsBefore = tester.getTopLeft(
        find.byKey(const ValueKey('details')),
      );
      await tester.tapAt(const Offset(100, 100));
      expect(taps, 1);
      await tester.drag(
        find.byType(SingleChildScrollView),
        const Offset(0, -250),
      );
      await tester.pumpAndSettle();
      expect(
        tester.getTopLeft(find.byKey(const ValueKey('photo'))),
        heroBefore,
      );
      expect(
        tester.getTopLeft(find.byKey(const ValueKey('details'))).dy,
        lessThan(detailsBefore.dy - 200),
      );
    },
  );
}
