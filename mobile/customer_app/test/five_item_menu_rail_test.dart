import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/ordering/presentation/five_item_menu_rail.dart';

void main() {
  testWidgets('shows five thumbnails and snaps swiped items into the center', (
    tester,
  ) async {
    var selected = 4;
    final items = List.generate(
      9,
      (i) => <String, dynamic>{'id': '$i', 'name': 'Dish $i'},
    );
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Center(
            child: SizedBox(
              width: 390,
              child: StatefulBuilder(
                builder: (_, update) => FiveItemMenuRail(
                  items: items,
                  selectedIndex: selected,
                  onSelected: (index) async => update(() => selected = index),
                ),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    final rail = find.byKey(const ValueKey('five-item-menu-rail'));
    final bounds = tester.getRect(rail);
    final visible = items.where((item) {
      final finder = find.byKey(ValueKey('menu-thumb-${item['id']}'));
      return finder.evaluate().isNotEmpty &&
          tester.getRect(finder).overlaps(bounds);
    }).length;
    expect(visible, 5);
    expect(
      tester.getCenter(find.byKey(const ValueKey('menu-thumb-4'))).dx,
      closeTo(bounds.center.dx, 1),
    );
    await tester.timedDrag(
      rail,
      const Offset(-78, 0),
      const Duration(seconds: 1),
    );
    await tester.pumpAndSettle();
    expect(selected, 5);
    expect(
      tester.getCenter(find.byKey(const ValueKey('menu-thumb-5'))).dx,
      closeTo(bounds.center.dx, 1),
    );
    expect(tester.takeException(), isNull);
    await tester.pumpWidget(const SizedBox());
  });
}
