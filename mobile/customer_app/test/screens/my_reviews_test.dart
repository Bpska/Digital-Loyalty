import 'dart:async';
import 'dart:convert';
import 'dart:ui' as ui;
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:scanloyal_customer/core/preview/owner_preview_runtime.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/dashboard/presentation/dashboard_controller.dart';
import 'package:scanloyal_customer/features/profile/data/fake_profile_repository.dart';
import 'package:scanloyal_customer/features/profile/presentation/profile_controller.dart';
import 'package:scanloyal_customer/features/vibes/vibe_photo.dart';
import 'package:scanloyal_customer/widgets/heylane_image.dart';
import 'package:scanloyal_customer/screens/profile_screen.dart';
import 'package:scanloyal_customer/screens/vibes_screen.dart';

class _Session extends SessionController {
  AuthSession session(String id) => AuthSession(
    user: AuthUser(id: id, name: 'Dummy $id', platformRole: 'NONE'),
    tokens: TokenPair(
      accessToken: 'dummy',
      refreshToken: 'dummy',
      accessTokenExpiresIn: 900,
      refreshTokenExpiresAt: DateTime(2030),
    ),
  );
  @override
  AuthSession build() => session('account-a');
  void change(String? id) => state = AsyncData(id == null ? null : session(id));
}

void main() {
  late ProviderContainer container;
  late String photo;
  late Map<String, List<Map<String, dynamic>>> stored;
  late List<String> calls;
  late bool fail;
  late bool nearbyFail;
  late Completer<Map<String, dynamic>>? pending;

  setUpAll(() async {
    await initializeDateFormatting();
    final recorder = ui.PictureRecorder();
    Canvas(recorder).drawPaint(Paint()..color = Colors.blue);
    final picture = recorder.endRecording();
    final image = await picture.toImage(4, 4);
    photo =
        'data:image/png;base64,${base64Encode((await image.toByteData(format: ui.ImageByteFormat.png))!.buffer.asUint8List())}';
    image.dispose();
    picture.dispose();
  });

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(
          const MethodChannel('flutter.baseflow.com/permissions/methods'),
          (_) async => 1,
        );
    container = ProviderContainer(
      overrides: [
        sessionControllerProvider.overrideWith(_Session.new),
        profileRepositoryProvider.overrideWithValue(FakeProfileRepository()),
        dashboardResourceProvider.overrideWith((ref) => const Stream.empty()),
      ],
    );
    stored = {
      'account-a': [
        {
          'id': 'new-a',
          'comment': 'Newest A review',
          'guestName': 'Dummy A',
          'rating': 5,
          'createdAt': '2026-12-12T10:00:00Z',
          'businessId': 'dummy-business',
          'businessName': 'Dummy Cafe',
          'photos': [photo],
        },
        {
          'id': 'old-a',
          'comment': 'Earlier A review',
          'rating': 4,
          'createdAt': '2026-12-11T10:00:00Z',
          'businessName': 'Dummy Cafe',
        },
      ],
      'account-b': [
        {
          'id': 'only-b',
          'comment': 'Only B review',
          'rating': 3,
          'businessName': 'Dummy Hotel',
        },
      ],
    };
    calls = [];
    fail = false;
    nearbyFail = false;
    pending = null;
    final runtime = OwnerPreviewRuntime();
    runtime.transport = (method, path, query, data) async {
      calls.add('$method $path');
      final id = container.read(sessionControllerProvider).value?.user.id;
      if (path == '/customer/nearby-branches') {
        if (nearbyFail) throw StateError('Nearby unavailable');
        return {
          'items': [
            {
              'businessId': 'dummy-business',
              'branchId': 'dummy-branch',
              'businessName': 'Dummy Cafe',
            },
          ],
        };
      }
      if (method == 'POST') {
        expect(path, '/customer/vibe/my-reviews');
        stored[id!]!.insert(0, {
          'id': 'submitted',
          'comment': (data as Map)['comment'],
          'rating': 5,
          'businessName': 'Dummy Cafe',
        });
        return {'success': true};
      }
      expect(path, '/customer/vibe/my-reviews');
      if (fail) throw StateError('Reviews unavailable');
      if (pending != null && id == 'account-a') return pending!.future;
      return {'reviews': stored[id] ?? []};
    };
    OwnerPreviewRuntime.current = runtime;
  });

  tearDown(() {
    container.dispose();
    OwnerPreviewRuntime.current = null;
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(
          const MethodChannel('flutter.baseflow.com/permissions/methods'),
          null,
        );
  });

  Future<void> mount(
    WidgetTester tester, {
    bool profile = false,
    bool settle = true,
  }) async {
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: MaterialApp(
          home: profile
              ? const ProfileScreen()
              : const VibesScreen(myReviewsOnly: true),
        ),
      ),
    );
    if (settle) {
      await tester.pumpAndSettle();
    } else {
      await tester.pump();
    }
  }

  testWidgets(
    'Profile Your vibes opens personal history; returning and reopening fetches new reviews',
    (tester) async {
      await mount(tester, profile: true);
      final link = find.text('Your vibes');
      await tester.ensureVisible(link);
      await tester.tap(link);
      await tester.pumpAndSettle();
      expect(
        tester.widget<VibesScreen>(find.byType(VibesScreen)).myReviewsOnly,
        isTrue,
      );
      expect(find.text('My Reviews'), findsOneWidget);
      expect(find.text('Newest A review'), findsOneWidget);
      await tester.tap(find.byTooltip('Back'));
      await tester.pumpAndSettle();
      stored['account-a']!.insert(0, {
        'id': 'external-new',
        'comment': 'Submitted while away',
        'rating': 5,
      });
      await tester.ensureVisible(link);
      await tester.tap(link);
      await tester.pumpAndSettle();
      expect(find.text('Submitted while away'), findsOneWidget);
      expect(
        calls.where((call) => call == 'GET /customer/vibe/my-reviews').length,
        2,
      );
      expect(calls.any((call) => call == 'GET /customer/vibe'), isFalse);
    },
  );

  testWidgets('two accounts and logout never retain another account history', (
    tester,
  ) async {
    await mount(tester);
    expect(find.text('Newest A review'), findsOneWidget);
    (container.read(sessionControllerProvider.notifier) as _Session).change(
      'account-b',
    );
    await tester.pumpAndSettle();
    expect(find.text('Only B review'), findsOneWidget);
    expect(find.text('Newest A review'), findsNothing);
    (container.read(sessionControllerProvider.notifier) as _Session).change(
      null,
    );
    await tester.pumpAndSettle();
    expect(find.text('Only B review'), findsNothing);
    expect(find.text('Sign in to see your reviews.'), findsOneWidget);
  });

  testWidgets('stale in-flight responses cannot overwrite the next account', (
    tester,
  ) async {
    pending = Completer<Map<String, dynamic>>();
    await mount(tester, settle: false);
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    (container.read(sessionControllerProvider.notifier) as _Session).change(
      'account-b',
    );
    await tester.pumpAndSettle();
    expect(find.text('Only B review'), findsOneWidget);
    pending!.complete({'reviews': stored['account-a']});
    await tester.pumpAndSettle();
    expect(find.text('Newest A review'), findsNothing);
    expect(find.text('Only B review'), findsOneWidget);
  });

  testWidgets('loading, empty, error and retry have distinct states', (
    tester,
  ) async {
    pending = Completer<Map<String, dynamic>>();
    await mount(tester, settle: false);
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
    pending!.completeError(StateError('Simulated read failure'));
    await tester.pumpAndSettle();
    expect(
      find.text('Could not load reviews. Please try again.'),
      findsOneWidget,
    );
    expect(find.text('No reviews yet'), findsNothing);
    pending = null;
    stored['account-a'] = [];
    await tester.tap(find.text('Retry'));
    await tester.pumpAndSettle();
    expect(find.text('No reviews yet'), findsOneWidget);
  });

  testWidgets(
    'details, photos and newest-first response survive missing nearby data',
    (tester) async {
      nearbyFail = true;
      await mount(tester);
      expect(
        tester.getTopLeft(find.text('Newest A review')).dy,
        lessThan(tester.getTopLeft(find.text('Earlier A review')).dy),
      );
      expect(find.textContaining('Dummy Cafe'), findsWidgets);
      expect(find.text('5.0'), findsOneWidget);
      final image = find.descendant(
        of: find.byType(VibeReviewPhoto).first,
        matching: find.byType(HeyLaneNetworkImage),
      );
      expect(tester.widget<HeyLaneNetworkImage>(image).url == photo, isTrue);
    },
  );

  testWidgets(
    'submission refreshes personal history using the existing draft flow',
    (tester) async {
      await mount(tester);
      await tester.tap(find.text('Share'));
      await tester.pumpAndSettle();
      final comment = find.byWidgetPredicate(
        (widget) => widget is TextField && widget.maxLines == 3,
      );
      await tester.ensureVisible(comment);
      await tester.enterText(comment, 'Newly submitted personal review');
      final submit = find.text('Submit your vibe');
      await tester.ensureVisible(submit);
      await tester.tap(submit);
      await tester.pumpAndSettle();
      expect(find.text('Newly submitted personal review'), findsOneWidget);
      expect(calls, contains('POST /customer/vibe/my-reviews'));
      expect(
        calls.where((call) => call == 'GET /customer/vibe/my-reviews').length,
        2,
      );
    },
  );
}
