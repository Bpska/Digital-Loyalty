import 'dart:ui' as ui;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/widgets/fixed_hero_sheet.dart';
import 'package:scanloyal_customer/widgets/scroll_title_reveal.dart';

void main() {
  testWidgets('white title becomes a photo cutout where the sheet crosses it', (
    tester,
  ) async {
    final reveal = ScrollTitleReveal(
      text: 'MMMM',
      style: const TextStyle(
        fontSize: 60,
        fontWeight: FontWeight.bold,
        color: Colors.white,
      ),
    );
    final capture = GlobalKey();
    await tester.pumpWidget(
      MaterialApp(
        home: RepaintBoundary(
          key: capture,
          child: FixedHeroSheet(
            heroHeight: 400,
            titleReveal: reveal,
            hero: Stack(
              children: [
                const Positioned.fill(child: ColoredBox(color: Colors.green)),
                Positioned(
                  top: 220,
                  left: 20,
                  width: 300,
                  child: RevealingHeroTitle(
                    key: reveal.titleKey,
                    reveal: reveal,
                    child: Text(reveal.text, style: reveal.style),
                  ),
                ),
              ],
            ),
            child: const SizedBox(height: 1400),
          ),
        ),
      ),
    );
    await tester.pump();
    Future<int> countWhitePixels({bool green = false}) async {
      final boundary =
          capture.currentContext!.findRenderObject()! as RenderRepaintBoundary;
      final image = await boundary.toImage(pixelRatio: 1);
      final data = (await image.toByteData(
        format: ui.ImageByteFormat.rawRgba,
      ))!;
      var count = 0;
      for (var y = 220; y < 290; y++) {
        for (var x = 20; x < 320; x++) {
          final i = (y * image.width + x) * 4;
          if (green
              ? data.getUint8(i) == 76 &&
                    data.getUint8(i + 1) == 175 &&
                    data.getUint8(i + 2) == 80
              : data.getUint8(i) > 250 &&
                    data.getUint8(i + 1) > 250 &&
                    data.getUint8(i + 2) > 250) {
            count++;
          }
        }
      }
      image.dispose();
      return count;
    }

    final before = await tester.runAsync(countWhitePixels);
    expect(before, greaterThan(100));
    await tester.drag(
      find.byType(SingleChildScrollView),
      const Offset(0, -230),
    );
    await tester.pumpAndSettle();
    expect(find.byType(TitleCutoutSheet), findsOneWidget);
    final after = await tester.runAsync(countWhitePixels);
    expect(after, lessThan(10));
    expect(
      await tester.runAsync(() => countWhitePixels(green: true)),
      greaterThan(100),
    );
    expect(tester.takeException(), isNull);
    // Scrolling back restores the white title, rather than leaving it cleared.
    await tester.drag(find.byType(SingleChildScrollView), const Offset(0, 230));
    await tester.pumpAndSettle();
    expect(await tester.runAsync(countWhitePixels), greaterThan(100));
    await tester.pumpWidget(const SizedBox());
    reveal.dispose();
  });
}
