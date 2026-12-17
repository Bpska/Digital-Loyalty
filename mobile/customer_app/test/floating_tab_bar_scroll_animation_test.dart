// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

void main() {
  testWidgets(
    'HeyLaneFloatingTabBar slides off to the left while scrolling down and smoothly returns from left when scroll stops',
    (tester) async {
      final controller = TabBarScrollVisibilityController();
      addTearDown(controller.dispose);

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Stack(
              children: [
                NotificationListener<ScrollNotification>(
                  onNotification: controller.handleNotification,
                  child: ListView.builder(
                    itemCount: 50,
                    itemBuilder: (_, idx) => SizedBox(
                      height: 70,
                      child: Text('Row $idx'),
                    ),
                  ),
                ),
                ValueListenableBuilder<bool>(
                  valueListenable: controller.visibility,
                  builder: (_, visible, __) => HeyLaneFloatingTabBar(
                    activeTab: HeyLaneTab.home,
                    visible: visible,
                    onTabSelected: (_) {},
                  ),
                ),
              ],
            ),
          ),
        ),
      );

      final restingDx = tester.getTopLeft(find.text('Home')).dx;
      expect(restingDx, greaterThanOrEqualTo(0));
      expect(controller.visible, isTrue);

      // Start scrolling down: bar hides smoothly off to the left side
      await tester.drag(find.byType(ListView), const Offset(0, -250));
      await tester.pump(const Duration(milliseconds: 50));
      expect(controller.visible, isFalse);

      // Pump through exit transition to verify leftward slide
      await tester.pump(const Duration(milliseconds: 280));
      final hiddenDx = tester.getTopLeft(find.text('Home')).dx;
      expect(hiddenDx, lessThan(restingDx - 100));

      // Wait for scroll stop + reveal timer + entrance animation to settle
      await tester.pump(const Duration(milliseconds: 500));
      await tester.pumpAndSettle();
      expect(controller.visible, isTrue);
      final restoredDx = tester.getTopLeft(find.text('Home')).dx;
      expect(restoredDx, closeTo(restingDx, 0.5));
    },
  );
}
