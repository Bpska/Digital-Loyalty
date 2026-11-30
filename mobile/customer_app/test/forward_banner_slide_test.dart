import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/screens/category/forward_banner_slide.dart';

void main() {
  testWidgets('all transitions including 4 to 1 move left to right', (
    tester,
  ) async {
    Widget banner(int index) => MaterialApp(
      home: Center(
        child: SizedBox(
          width: 300,
          height: 100,
          child: ForwardBannerSlide(
            child: SizedBox.expand(
              key: ValueKey(index),
              child: Text('Banner ${index % 4 + 1}'),
            ),
          ),
        ),
      ),
    );

    await tester.pumpWidget(banner(0));
    for (var index = 1; index <= 5; index++) {
      await tester.pumpWidget(banner(index));
      await tester.pump(const Duration(milliseconds: 175));
      final incoming = find.byKey(ValueKey(index));
      final outgoing = find.byKey(ValueKey(index - 1));
      expect(tester.getTopLeft(incoming).dx, lessThan(250));
      expect(tester.getTopLeft(outgoing).dx, greaterThan(250));
      await tester.pumpAndSettle();
      expect(outgoing, findsNothing);
      expect(find.text('Banner ${index % 4 + 1}'), findsOneWidget);
    }
  });
}
