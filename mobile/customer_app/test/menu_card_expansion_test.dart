import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/ordering/presentation/menu_card_expansion.dart';

void main() {
  testWidgets('zoom keeps details at a stable layout size in both directions', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final content = GlobalKey();
    final sizes = <Size>[];
    final details = LayoutBuilder(
      builder: (_, constraints) {
        sizes.add(constraints.biggest);
        return SizedBox.expand(
          key: content,
          child: const ColoredBox(color: Colors.white),
        );
      },
    );
    for (final progress in [0.0, .15, .4, .75, 1.0, .75, .4, .15, 0.0]) {
      await tester.pumpWidget(
        MaterialApp(
          home: MenuCardExpansion(
            source: const Rect.fromLTWH(20, 110, 350, 600),
            progress: progress,
            child: details,
          ),
        ),
      );
      expect(tester.getSize(find.byKey(content)), const Size(390, 844));
      expect(tester.takeException(), isNull);
    }
    expect(sizes.every((size) => size == const Size(390, 844)), isTrue);
    // The expensive detail subtree lays out once, rather than at every zoom step.
    expect(sizes.length, 1);
  });
}
