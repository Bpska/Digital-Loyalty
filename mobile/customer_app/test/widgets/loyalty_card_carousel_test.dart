import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/widgets/loyalty_card_carousel.dart';

void main() {
  final binding = TestWidgetsFlutterBinding.ensureInitialized();
  late List<MethodCall> feedback;
  setUp(() {
    feedback = [];
    binding.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        if (call.method == 'HapticFeedback.vibrate' ||
            call.method == 'SystemSound.play') {
          feedback.add(call);
        }
        return null;
      },
    );
  });
  tearDown(() {
    binding.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      null,
    );
  });

  Widget app(
    List<String> ids, {
    bool reducedMotion = false,
    ValueChanged<String>? onTap,
  }) => MaterialApp(
    home: MediaQuery(
      data: MediaQueryData(disableAnimations: reducedMotion),
      child: Scaffold(
        body: Center(
          child: SizedBox(
            width: 360,
            child: LoyaltyCardCarousel(
              cardIds: ids,
              itemBuilder: (context, index) => GestureDetector(
                onTap: () => onTap?.call(ids[index]),
                child: Container(
                  width: 343,
                  height: 216,
                  color: Colors.green,
                  child: Center(child: Text('Card ${ids[index]}')),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
  Finder getPager() => find.byKey(const ValueKey('loyalty-card-pages'));

  void expectOneFeedbackPair() {
    expect(feedback.map((call) => call.method), [
      'HapticFeedback.vibrate',
      'SystemSound.play',
    ]);
    expect(feedback[0].arguments, 'HapticFeedbackType.lightImpact');
    expect(feedback[1].arguments, 'SystemSoundType.click');
  }

  testWidgets(
    'swipes one card forward and back with one feedback pair per change',
    (tester) async {
      await tester.pumpWidget(app(['a', 'b', 'c', 'd']));
      await tester.pumpAndSettle();
      expect(find.text('1 of 4'), findsOneWidget);
      final pager = tester.getRect(getPager());
      final next = tester.getRect(
        find
            .ancestor(
              of: find.text('Card b'),
              matching: find.byType(GestureDetector),
            )
            .first,
      );
      expect(next.left, lessThan(pager.right));
      expect(next.center.dx, greaterThan(pager.right));
      expect(feedback, isEmpty);
      await tester.drag(getPager(), const Offset(-300, 0));
      await tester.pumpAndSettle();
      expect(find.text('2 of 4'), findsOneWidget);
      expect(find.text('Card b').hitTestable(), findsOneWidget);
      expect(find.text('Card a').hitTestable(), findsNothing);
      expectOneFeedbackPair();
      feedback.clear();
      await tester.drag(getPager(), const Offset(300, 0));
      await tester.pumpAndSettle();
      expect(find.text('1 of 4'), findsOneWidget);
      expectOneFeedbackPair();
    },
  );

  testWidgets(
    'cancelled swipes, rebuilds and first-card boundary stay silent',
    (tester) async {
      await tester.pumpWidget(app(['a', 'b']));
      await tester.pumpAndSettle();
      await tester.drag(getPager(), const Offset(-30, 0));
      await tester.pumpAndSettle();
      await tester.drag(getPager(), const Offset(100, 0));
      await tester.pumpAndSettle();
      await tester.pumpWidget(app(['a', 'b']));
      await tester.pumpAndSettle();
      expect(find.text('1 of 2'), findsOneWidget);
      expect(feedback, isEmpty);
    },
  );

  testWidgets('refresh and reorder preserve the selected business silently', (
    tester,
  ) async {
    await tester.pumpWidget(app(['a', 'b', 'c']));
    await tester.tap(find.byTooltip('Next loyalty card'));
    await tester.pumpAndSettle();
    feedback.clear();
    await tester.pumpWidget(app(['x', 'c', 'a', 'b']));
    await tester.pumpAndSettle();
    expect(find.text('4 of 4'), findsOneWidget);
    expect(find.text('Card b').hitTestable(), findsOneWidget);
    expect(feedback, isEmpty);
    await tester.pumpWidget(app(['x']));
    await tester.pumpAndSettle();
    expect(find.text('1 of 1'), findsOneWidget);
    expect(find.text('Card x').hitTestable(), findsOneWidget);
    expect(feedback, isEmpty);
    expect(tester.takeException(), isNull);
  });

  testWidgets('empty and single-card wallets do not generate swipe feedback', (
    tester,
  ) async {
    await tester.pumpWidget(app([]));
    expect(getPager(), findsNothing);
    await tester.pumpWidget(app(['only']));
    await tester.pumpAndSettle();
    await tester.drag(getPager(), const Offset(-300, 0));
    await tester.pumpAndSettle();
    expect(find.text('1 of 1'), findsOneWidget);
    expect(find.byTooltip('Next loyalty card'), findsNothing);
    expect(feedback, isEmpty);
    await tester.pumpWidget(app([]));
    await tester.pumpAndSettle();
    expect(getPager(), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'accessible next control supports reduced motion and the selected-card action',
    (tester) async {
      String? opened;
      await tester.pumpWidget(
        app(['a', 'b'], reducedMotion: true, onTap: (id) => opened = id),
      );
      await tester.tap(find.byTooltip('Next loyalty card'));
      await tester.pumpAndSettle();
      expect(find.text('2 of 2'), findsOneWidget);
      expectOneFeedbackPair();
      await tester.tap(find.text('Card b'));
      expect(opened, 'b');
      feedback.clear();
      expect(
        tester
            .widget<IconButton>(
              find.byWidgetPredicate(
                (widget) =>
                    widget is IconButton &&
                    widget.tooltip == 'Next loyalty card',
              ),
            )
            .onPressed,
        isNull,
      );
      expect(feedback, isEmpty);
    },
  );
}
