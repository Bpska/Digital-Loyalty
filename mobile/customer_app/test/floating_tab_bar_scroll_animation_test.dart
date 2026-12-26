// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/theme/heylane_glass.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

void main() {
  testWidgets(
    'HeyLaneFloatingTabBar collapses secondary tabs left into Home while scrolling down and smoothly restores when scroll stops',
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

      expect(tester.takeException(), isNull);
      final restingHomeDx = tester.getTopLeft(find.text('Home')).dx;
      final restingPassesDx = tester.getTopLeft(find.text('Passes')).dx;
      final restingBarSize = tester.getSize(find.byType(GlassContainer));
      final restingHomeRect = tester.getRect(find.text('Home'));
      expect(restingHomeDx, greaterThanOrEqualTo(0));
      expect(restingHomeRect.width, greaterThan(0));
      expect(restingHomeRect.height, greaterThan(0));
      expect(controller.visible, isTrue);

      // Start scrolling down: secondary tabs slide left into the anchored Home pill
      await tester.drag(find.byType(ListView), const Offset(0, -250));
      await tester.pump(const Duration(milliseconds: 50));
      expect(controller.visible, isFalse);

      await tester.pump(const Duration(milliseconds: 220));
      expect(tester.takeException(), isNull);
      final collapsedHomeRect = tester.getRect(find.text('Home'));
      final collapsedPassesDx = tester.getTopLeft(find.text('Passes')).dx;
      expect(collapsedHomeRect.left, greaterThanOrEqualTo(16.0));
      expect(collapsedPassesDx, lessThan(restingPassesDx - 50));

      // Wait for scroll stop + reveal timer + expand animation to settle
      await tester.pump(const Duration(milliseconds: 500));
      await tester.pumpAndSettle();
      expect(controller.visible, isTrue);
      expect(tester.getTopLeft(find.text('Home')).dx, closeTo(restingHomeDx, 0.5));
      expect(tester.getTopLeft(find.text('Passes')).dx, closeTo(restingPassesDx, 0.5));
      expect(tester.getSize(find.byType(GlassContainer)).width, closeTo(restingBarSize.width, 0.5));

      // The collapsed Home pill is square at the current text scale.
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: Stack(
              children: [
                HeyLaneFloatingTabBar(
                  activeTab: HeyLaneTab.home,
                  visible: false,
                  onTabSelected: (_) {},
                ),
              ],
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      final glassSize = tester.getSize(find.byType(GlassContainer));
      expect(glassSize.width, closeTo(restingBarSize.height, 0.5));
      expect(glassSize.height, closeTo(restingBarSize.height, 0.5));
      final collapsedHomeCenterDx = tester.getCenter(find.text('Home')).dx;
      final glassCenterDx = tester.getCenter(find.byType(GlassContainer)).dx;
      expect(collapsedHomeCenterDx, closeTo(glassCenterDx, 1.0));
    },
  );

  testWidgets(
    'HeyLaneFloatingTabBar selector pill smoothly slides both from Home and back to Home even when glass variant toggles',
    (tester) async {
      HeyLaneTab currentTab = HeyLaneTab.home;
      late StateSetter setHostState;

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, setState) {
                setHostState = setState;
                return Stack(
                  children: [
                    HeyLaneFloatingTabBar(
                      activeTab: currentTab,
                      variant: currentTab == HeyLaneTab.home
                          ? TabBarGlassVariant.fallback
                          : TabBarGlassVariant.day,
                      onTabSelected: (tab) => setState(() => currentTab = tab),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      );

      final pillFinder = find.byKey(const ValueKey('floating-tab-pill'));
      final homeDx = tester.getTopLeft(pillFinder).dx;

      // Move from Home -> Passes
      setHostState(() => currentTab = HeyLaneTab.passes);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 120));
      final midToPassesDx = tester.getTopLeft(pillFinder).dx;

      await tester.pumpAndSettle();
      final passesDx = tester.getTopLeft(pillFinder).dx;

      expect(passesDx, greaterThan(homeDx + 100));
      expect(midToPassesDx, greaterThan(homeDx + 10));
      expect(midToPassesDx, lessThan(passesDx - 10));

      // Move back Passes -> Home
      setHostState(() => currentTab = HeyLaneTab.home);
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 120));
      final midToHomeDx = tester.getTopLeft(pillFinder).dx;

      await tester.pumpAndSettle();
      final settledHomeDx = tester.getTopLeft(pillFinder).dx;

      expect(settledHomeDx, closeTo(homeDx, 0.5));
      expect(midToHomeDx, lessThan(passesDx - 10));
      expect(midToHomeDx, greaterThan(homeDx + 10));
    },
  );
}
