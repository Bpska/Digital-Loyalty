import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/core/analytics/customer_activity_tracker.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/main_heylane.dart';
import 'package:scanloyal_customer/screens/onboarding/opening_animation_screen.dart';
import 'package:scanloyal_customer/widgets/lazy_tab_stack.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() async {
    // Decode the real launch assets outside the fake animation clock.
    await Future.wait([
      SvgAssetLoader('assets/logo-layers/ribbon.svg').loadBytes(null),
      for (var i = 0; i < 7; i++)
        SvgAssetLoader('assets/logo-layers/l$i.svg').loadBytes(null),
    ]);
  });

  testWidgets('later auth loading does not restart the opening screen', (
    tester,
  ) async {
    final container = ProviderContainer(
      overrides: [
        sessionControllerProvider.overrideWith(_StartupSession.new),
        customerActivityTrackerProvider.overrideWithValue(_StartupTracker()),
      ],
    );
    addTearDown(container.dispose);
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const HeyLaneApp(),
      ),
    );
    await tester.pump();
    final openingState = tester.state(find.byType(OpeningAnimationScreen));
    expect(
      tester
          .widget<OpeningAnimationScreen>(find.byType(OpeningAnimationScreen))
          .isSessionReady,
      isTrue,
    );
    (container.read(sessionControllerProvider.notifier) as _StartupSession)
        .reload();
    await tester.pump();
    expect(
      tester.state(find.byType(OpeningAnimationScreen)),
      same(openingState),
    );
    expect(
      tester
          .widget<OpeningAnimationScreen>(find.byType(OpeningAnimationScreen))
          .isSessionReady,
      isTrue,
    );
    await tester.pumpWidget(const SizedBox.shrink());
  });

  testWidgets('returning launch fades without remounting the destination', (
    tester,
  ) async {
    var mounts = 0;
    final destination = _MountProbe(onMount: () => mounts++);
    await tester.pumpWidget(
      MaterialApp(
        home: OpeningAnimationScreen(
          isReturningUser: true,
          destination: destination,
        ),
      ),
    );
    await tester.pump();
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 1100));
    await tester.pump();
    // The first test also warms the SVG renderer. Wait for the first destination
    // frame without assuming that asset work completed in a fake-clock tick.
    for (var i = 0; i < 20 && mounts == 0; i++) {
      await tester.pump(const Duration(milliseconds: 100));
    }
    expect(mounts, 1);
    final fade = find.descendant(
      of: find.byType(OpeningAnimationScreen),
      matching: find.byType(FadeTransition),
    );
    expect(fade, findsOneWidget);
    await tester.pump(const Duration(milliseconds: 140));
    expect(mounts, 1);
    await tester.pumpAndSettle();
    expect(fade, findsNothing);
    expect(mounts, 1);
    expect(find.text('Ready'), findsOneWidget);
  });

  testWidgets(
    'session restoration holds the assembled logo instead of replaying it',
    (tester) async {
      Widget app(bool ready) => MaterialApp(
        home: OpeningAnimationScreen(
          isReturningUser: ready,
          isSessionReady: ready,
          destination: const Scaffold(body: Text('Ready')),
        ),
      );
      await tester.pumpWidget(app(false));
      await tester.pump();
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 1100));
      await tester.pump(const Duration(seconds: 2));
      expect(find.text('Ready'), findsNothing);
      final openingState = tester.state(find.byType(OpeningAnimationScreen));
      await tester.pumpWidget(app(true));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      await tester.pump();
      expect(
        tester.state(find.byType(OpeningAnimationScreen)),
        same(openingState),
      );
      expect(find.text('Ready'), findsOneWidget);
      expect(
        find.descendant(
          of: find.byType(OpeningAnimationScreen),
          matching: find.byType(FadeTransition),
        ),
        findsNothing,
      );
    },
  );

  testWidgets(
    'reduced motion reaches the destination without an animation delay',
    (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: MediaQuery(
            data: MediaQueryData(disableAnimations: true),
            child: OpeningAnimationScreen(
              destination: Scaffold(body: Text('Ready')),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Ready'), findsOneWidget);
      expect(
        find.descendant(
          of: find.byType(OpeningAnimationScreen),
          matching: find.byType(FadeTransition),
        ),
        findsNothing,
      );
      expect(tester.hasRunningAnimations, isFalse);
    },
  );

  testWidgets('disposing the opening cancels its pending animation safely', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: OpeningAnimationScreen(
          destination: Scaffold(body: Text('Ready')),
        ),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pump(const Duration(seconds: 5));
    expect(tester.takeException(), isNull);
  });

  testWidgets('new-user reveal completes before the destination is mounted', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: OpeningAnimationScreen(
          destination: Scaffold(body: Text('Ready')),
        ),
      ),
    );
    await tester.pump();
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 1100));
    await tester.pump(const Duration(milliseconds: 2000));
    expect(find.text('Ready'), findsNothing);
    await tester.pump(const Duration(milliseconds: 400));
    await tester.pumpAndSettle();
    expect(find.text('Ready'), findsOneWidget);
    expect(
      find.descendant(
        of: find.byType(OpeningAnimationScreen),
        matching: find.byType(FadeTransition),
      ),
      findsNothing,
    );
  });

  testWidgets(
    'tabs mount only when visited and keep state with hidden tickers paused',
    (tester) async {
      final mounts = <String>[];
      Widget app(int index) => MaterialApp(
        home: LazyTabStack(
          index: index,
          children: [
            _CounterTab(name: 'Home', onMount: mounts.add),
            _CounterTab(name: 'Maps', onMount: mounts.add),
            _CounterTab(name: 'Passes', onMount: mounts.add),
          ],
        ),
      );
      await tester.pumpWidget(app(0));
      expect(mounts, ['Home']);
      await tester.tap(find.text('Home:0:active'));
      await tester.pump();
      await tester.pumpWidget(app(1));
      expect(mounts, ['Home', 'Maps']);
      expect(find.text('Home:1:paused', skipOffstage: false), findsOneWidget);
      expect(find.text('Maps:0:active'), findsOneWidget);
      await tester.pumpWidget(app(0));
      expect(mounts, ['Home', 'Maps']);
      expect(find.text('Home:1:active'), findsOneWidget);
      expect(find.text('Maps:0:paused', skipOffstage: false), findsOneWidget);
    },
  );
}

class _StartupTracker implements CustomerActivityTracker {
  @override
  late final navigatorObserver = ActivityNavigatorObserver(this);

  @override
  void onScreenChanged(
    String screenName, {
    String? routePath,
    String? businessId,
    String? businessCode,
  }) {}

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class _StartupSession extends SessionController {
  @override
  AuthSession? build() => null;
  void reload() => state = const AsyncLoading();
}

class _MountProbe extends StatefulWidget {
  const _MountProbe({required this.onMount});
  final VoidCallback onMount;
  @override
  State<_MountProbe> createState() => _MountProbeState();
}

class _MountProbeState extends State<_MountProbe> {
  @override
  void initState() {
    super.initState();
    widget.onMount();
  }

  @override
  Widget build(BuildContext context) => const Scaffold(body: Text('Ready'));
}

class _CounterTab extends StatefulWidget {
  const _CounterTab({required this.name, required this.onMount});
  final String name;
  final ValueChanged<String> onMount;
  @override
  State<_CounterTab> createState() => _CounterTabState();
}

class _CounterTabState extends State<_CounterTab> {
  var count = 0;
  @override
  void initState() {
    super.initState();
    widget.onMount(widget.name);
  }

  @override
  Widget build(BuildContext context) => GestureDetector(
    onTap: () => setState(() => count++),
    child: Text(
      '${widget.name}:$count:${TickerMode.valuesOf(context).enabled ? 'active' : 'paused'}',
    ),
  );
}
