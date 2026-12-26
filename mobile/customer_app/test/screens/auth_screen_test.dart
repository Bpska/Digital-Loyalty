import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_repository.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/screens/auth/auth_screen.dart';
import 'package:scanloyal_customer/screens/auth/profile_setup_screen.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_validators.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    await SvgAssetLoader(
      'assets/logo-layers/ribbon-symbol-emerald.svg',
    ).loadBytes(null);
  });

  Future<_Session> show(WidgetTester tester, {
    bool register = false, bool emailOtp = false, bool failStatusOnce = false,
  }) async {
    final container = ProviderContainer(
      overrides: [sessionControllerProvider.overrideWith(
        () => _Session(emailOtp: emailOtp, failStatusOnce: failStatusOnce),
      )],
    );
    addTearDown(container.dispose);
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: MaterialApp(home: AuthScreen(initialIsRegister: register)),
      ),
    );
    await tester.pumpAndSettle();
    return container.read(sessionControllerProvider.notifier) as _Session;
  }

  Future<void> submit(WidgetTester tester) async {
    final button = find.byKey(const ValueKey('auth-submit'));
    await tester.ensureVisible(button);
    await tester.tap(button);
    await tester.pumpAndSettle();
  }

  testWidgets('login displays required validation without sending a request', (
    tester,
  ) async {
    final session = await show(tester);
    await submit(tester);
    expect(find.text('Enter a valid email address.'), findsOneWidget);
    expect(find.text('Enter your password.'), findsOneWidget);
    expect(session.calls, 0);
    expect(tester.takeException(), isNull);
  });

  testWidgets('email code sign-in requests and verifies without a password', (tester) async {
    final session = await show(tester, emailOtp: true);
    await tester.enterText(find.byKey(const ValueKey('auth-email')), 'tester@example.com');
    final button = find.text('Sign in with an email code');
    await tester.ensureVisible(button);
    await tester.tap(button);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 400));
    expect(session.requestedPurpose, 'login');
    final dialog = find.byType(AlertDialog);
    expect(dialog, findsOneWidget);
    expect(find.text('First time using email? Cancel and sign in with your password to verify it.'), findsOneWidget);
    await tester.enterText(find.descendant(of: dialog, matching: find.byType(EditableText)), '654321');
    await tester.pump();
    final verifyButton = find.widgetWithText(FilledButton, 'Verify');
    expect(tester.widget<FilledButton>(verifyButton).onPressed, isNotNull);
    await tester.tap(verifyButton);
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 200));
    expect(session.verifiedChallenge, 'test-challenge');
    expect(session.verifiedCode, '654321');
    expect(session.password, isNull);
    expect(find.text('Invalid email or password.'), findsOneWidget);
    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();
  });

  testWidgets('email OTP status can recover without restarting the app', (tester) async {
    await show(tester, emailOtp: true, failStatusOnce: true);
    expect(find.text('Sign in with an email code'), findsNothing);
    final retry = find.text('Email code sign-in unavailable. Retry');
    await tester.ensureVisible(retry);
    await tester.tap(retry);
    await tester.pumpAndSettle();
    expect(find.text('Sign in with an email code'), findsOneWidget);
  });

  testWidgets(
    'registration validates confirmation before creating an account',
    (tester) async {
      final session = await show(tester, register: true);
      for (final field in {
        'auth-name': 'Ananya Rao',
        'auth-email': 'ananya@example.com',
        'auth-phone': '9876543210',
        'auth-password': 'A valid password',
        'auth-confirm-password': 'Different password',
      }.entries) {
        await tester.ensureVisible(find.byKey(ValueKey(field.key)));
        await tester.enterText(find.byKey(ValueKey(field.key)), field.value);
      }
      await submit(tester);
      expect(find.text('Passwords do not match.'), findsOneWidget);
      expect(session.calls, 0);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'login preserves password spaces and displays server errors inline',
    (tester) async {
      final session = await show(tester);
      await tester.enterText(
        find.byKey(const ValueKey('auth-email')),
        ' User@Example.com ',
      );
      await tester.enterText(
        find.byKey(const ValueKey('auth-password')),
        '  secret password  ',
      );
      await submit(tester);
      expect(session.email, 'user@example.com');
      expect(session.password, '  secret password  ');
      expect(session.calls, 1);
      expect(find.text('Invalid email or password.'), findsOneWidget);
      expect(find.byType(AuthScreen), findsOneWidget);
    },
  );

  testWidgets('password visibility and mode switching preserve input', (
    tester,
  ) async {
    await show(tester);
    final password = find.byKey(const ValueKey('auth-password'));
    await tester.enterText(
      find.byKey(const ValueKey('auth-email')),
      'user@example.com',
    );
    await tester.ensureVisible(password);
    await tester.tap(find.byTooltip('Show password'));
    await tester.pumpAndSettle();
    expect(
      tester
          .widget<EditableText>(
            find.descendant(of: password, matching: find.byType(EditableText)),
          )
          .obscureText,
      isFalse,
    );
    await tester.ensureVisible(find.text('Register'));
    await tester.tap(find.text('Register'));
    await tester.pumpAndSettle();
    expect(find.byKey(const ValueKey('auth-confirm-password')), findsOneWidget);
    expect(
      tester
          .widget<TextFormField>(find.byKey(const ValueKey('auth-email')))
          .controller!
          .text,
      'user@example.com',
    );
  });

  testWidgets(
    'registration stays scrollable on a small phone with keyboard open',
    (tester) async {
      tester.view.physicalSize = const Size(320, 640);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await show(tester, register: true);
      final confirm = find.byKey(const ValueKey('auth-confirm-password'));
      await tester.ensureVisible(confirm);
      await tester.tap(confirm);
      tester.view.viewInsets = const FakeViewPadding(bottom: 280);
      addTearDown(tester.view.resetViewInsets);
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.byKey(const ValueKey('auth-submit')));
      await tester.pumpAndSettle();
      expect(
        find.byKey(const ValueKey('auth-submit')).hitTestable(),
        findsOneWidget,
      );
      expect(tester.takeException(), isNull);
    },
  );

  for (final sample in [
    (label: 'required', value: '', message: 'Enter a password.'),
    (
      label: 'minimum length',
      value: 'abcdefg',
      message: 'Use at least 8 characters.',
    ),
    (
      label: 'maximum length',
      value: List.filled(129, 'a').join(),
      message: 'Use no more than 128 characters.',
    ),
    (
      label: 'Unicode minimum length',
      value: List.filled(7, '😀').join(),
      message: 'Use at least 8 characters.',
    ),
  ]) {
    testWidgets(
      'Sign Up explains ${sample.label} and clears the error after correction',
      (tester) async {
        final session = await show(tester, register: true);
        expect(find.text(AuthValidators.passwordRequirements), findsOneWidget);
        for (final field in {
          'auth-name': 'Dummy Customer',
          'auth-email': 'dummy@example.test',
          'auth-phone': '9876543210',
          'auth-password': sample.value,
          'auth-confirm-password': sample.value,
        }.entries) {
          final input = find.byKey(ValueKey(field.key));
          await tester.ensureVisible(input);
          await tester.enterText(input, field.value);
        }
        await submit(tester);
        expect(find.text(sample.message), findsOneWidget);
        expect(session.calls, 0);
        for (final key in ['auth-password', 'auth-confirm-password']) {
          final input = find.byKey(ValueKey(key));
          await tester.ensureVisible(input);
          await tester.enterText(input, 'demopass');
        }
        await tester.pumpAndSettle();
        expect(find.text(sample.message), findsNothing);
        await submit(tester);
        expect(session.calls, 1);
        expect(session.password == 'demopass', isTrue);
      },
    );
  }

  testWidgets('Sign Up accepts Unicode within backend limits', (tester) async {
    final session = await show(tester, register: true);
    final dummy = List.filled(65, '😀').join();
    for (final field in {
      'auth-name': 'Dummy Customer',
      'auth-email': 'dummy@example.test',
      'auth-phone': '9876543210',
      'auth-password': dummy,
      'auth-confirm-password': dummy,
    }.entries) {
      final input = find.byKey(ValueKey(field.key));
      await tester.ensureVisible(input);
      await tester.enterText(input, field.value);
    }
    await submit(tester);
    expect(session.calls, 1);
    expect(session.password == dummy, isTrue);
  });

  testWidgets(
    'Login permits a legacy credential and clears stale server errors on edit',
    (tester) async {
      final session = await show(tester);
      await tester.enterText(
        find.byKey(const ValueKey('auth-email')),
        'dummy@example.test',
      );
      final input = find.byKey(const ValueKey('auth-password'));
      await tester.enterText(input, 'old123');
      await submit(tester);
      expect(session.calls, 1);
      expect(session.password == 'old123', isTrue);
      expect(find.text('Invalid email or password.'), findsOneWidget);
      await tester.ensureVisible(input);
      await tester.enterText(input, '  old123  ');
      await tester.pumpAndSettle();
      expect(find.text('Invalid email or password.'), findsNothing);
      await submit(tester);
      expect(session.password == '  old123  ', isTrue);
    },
  );

  testWidgets(
    'legacy Profile Setup requires a password and preserves typed spaces',
    (tester) async {
      final container = ProviderContainer(
        overrides: [sessionControllerProvider.overrideWith(_Session.new)],
      );
      addTearDown(container.dispose);
      await tester.pumpWidget(
        UncontrolledProviderScope(
          container: container,
          child: const MaterialApp(
            home: ProfileSetupScreen(phoneNumber: '9876543210'),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final session =
          container.read(sessionControllerProvider.notifier) as _Session;
      final passwordField = find.descendant(
        of: find.byKey(const ValueKey('profile-setup-password')),
        matching: find.byType(TextField),
      );
      await tester.enterText(find.byType(TextField).first, 'Dummy Customer');
      final button = find.text('Start exploring');
      final scrollable = find
          .descendant(
            of: find.byType(ListView),
            matching: find.byType(Scrollable),
          )
          .first;
      await tester.scrollUntilVisible(button, 200, scrollable: scrollable);
      await tester.tap(button);
      await tester.pumpAndSettle();
      expect(session.calls, 0);
      await tester.scrollUntilVisible(
        passwordField,
        -200,
        scrollable: scrollable,
      );
      expect(find.text('Enter a password.'), findsOneWidget);
      await tester.ensureVisible(passwordField);
      await tester.enterText(passwordField, '  demo  ');
      await tester.pumpAndSettle();
      expect(find.text('Enter a password.'), findsNothing);
      final field = tester.widget<TextField>(passwordField);
      expect(field.autocorrect, isFalse);
      expect(field.enableSuggestions, isFalse);
      await tester.tap(find.byTooltip('Show password'));
      await tester.pumpAndSettle();
      expect(tester.widget<TextField>(passwordField).obscureText, isFalse);
      await tester.scrollUntilVisible(button, 200, scrollable: scrollable);
      await tester.tap(button);
      await tester.pumpAndSettle();
      expect(session.calls, 1);
      expect(session.password == '  demo  ', isTrue);
    },
  );
}

class _Session extends SessionController {
  _Session({this.emailOtp = false, this.failStatusOnce = false});

  final bool emailOtp;
  bool failStatusOnce;
  int calls = 0;
  String? email, password;
  String? requestedPurpose, verifiedChallenge, verifiedCode;
  @override
  AuthSession? build() => null;
  @override
  String? get errorMessage => 'Invalid email or password.';

  @override
  Future<bool> emailOtpEnabled() async {
    if (failStatusOnce) {
      failStatusOnce = false;
      throw StateError('Simulated status timeout');
    }
    return emailOtp;
  }

  @override
  Future<EmailOtpChallenge> requestEmailOtp(String email, {required bool registering}) async {
    requestedPurpose = registering ? 'register' : 'login';
    return const EmailOtpChallenge('test-challenge', 60);
  }

  @override
  Future<bool> verifyEmailSignIn(String challengeId, String code) async {
    verifiedChallenge = challengeId;
    verifiedCode = code;
    return false;
  }

  @override
  Future<bool> login({required String email, required String password}) async {
    calls++;
    this.email = email;
    this.password = password;
    return false;
  }

  @override
  Future<bool> register({
    required String name,
    required String email,
    required String phone,
    required String password,
    String? emailChallengeId,
    String? emailCode,
  }) async {
    calls++;
    this.password = password;
    return false;
  }
}
