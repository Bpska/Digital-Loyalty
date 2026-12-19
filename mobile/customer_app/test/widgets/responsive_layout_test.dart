import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_floating_tab_bar.dart';

void main() {
  const sizes = [
    Size(320, 568),
    Size(360, 640),
    Size(360, 800),
    Size(375, 812),
    Size(390, 844),
    Size(393, 873),
    Size(412, 915),
    Size(430, 932),
    Size(600, 960),
    Size(800, 1280),
    Size(960, 600),
    Size(840, 900),
    Size(300, 480),
  ];

  for (final size in sizes) {
    testWidgets('navigation and text at ${size.width} × ${size.height}', (
      tester,
    ) async {
      tester.view.devicePixelRatio = 2;
      tester.view.physicalSize = size * 2;
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.view.resetPhysicalSize);
      const safe = EdgeInsets.fromLTRB(8, 24, 12, 32);
      HeyLaneTab? selected;
      await tester.pumpWidget(
        MaterialApp(
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(context).copyWith(
              viewPadding: safe,
              padding: safe,
              textScaler: const TextScaler.linear(2),
            ),
            child: child!,
          ),
          home: Scaffold(
            body: Stack(
              children: [
                HeyLaneFloatingTabBar(
                  activeTab: HeyLaneTab.chat,
                  onTabSelected: (tab) => selected = tab,
                  unreadChatCount: 123,
                ),
              ],
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      for (final tab in HeyLaneTab.values) {
        final label = find.text(tab.label);
        expect(label.hitTestable(), findsOneWidget);
        final rect = tester.getRect(label);
        expect(rect.left, greaterThanOrEqualTo(safe.left));
        expect(rect.right, lessThanOrEqualTo(size.width - safe.right));
        expect(rect.bottom, lessThan(size.height - safe.bottom));
        await tester.tap(label);
        expect(selected, tab);
      }
      expect(find.text('99+'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  }

  testWidgets(
    'long primary action fits and remains tappable above a keyboard',
    (tester) async {
      tester.view.devicePixelRatio = 1;
      tester.view.physicalSize = const Size(320, 568);
      tester.view.viewInsets = const FakeViewPadding(bottom: 280);
      addTearDown(tester.view.resetDevicePixelRatio);
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetViewInsets);
      const label = 'Review your details and continue to the next step';
      var submitted = false;
      await tester.pumpWidget(
        MaterialApp(
          builder: (context, child) => MediaQuery(
            data: MediaQuery.of(
              context,
            ).copyWith(textScaler: const TextScaler.linear(2)),
            child: child!,
          ),
          home: Scaffold(
            body: ResponsiveFormScroll(
              child: Column(
                children: [
                  const SizedBox(height: 200),
                  const TextField(),
                  HeyLaneButton.primary(
                    label: label,
                    onPressed: () => submitted = true,
                  ),
                ],
              ),
            ),
          ),
        ),
      );
      final action = find.text(label);
      await Scrollable.ensureVisible(tester.element(action), alignment: 1);
      await tester.pumpAndSettle();
      expect(tester.getSize(action).height, greaterThan(48));
      expect(tester.getBottomLeft(action).dy, lessThanOrEqualTo(288));
      await tester.tap(action);
      expect(submitted, isTrue);
      expect(tester.takeException(), isNull);
    },
  );
}
