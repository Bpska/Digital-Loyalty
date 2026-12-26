import 'dart:async';

import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_validators.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_repository.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/shell/heylane_app_shell.dart';
import 'package:scanloyal_customer/screens/auth/location_permission_screen.dart';
import 'email_code_dialog.dart';

class AuthScreen extends ConsumerStatefulWidget {
  const AuthScreen({super.key, this.initialIsRegister = false});
  final bool initialIsRegister;
  @override
  ConsumerState<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends ConsumerState<AuthScreen> {
  var _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  late bool _isRegister;
  bool _busy = false;
  bool _emailOtpEnabled = false;
  bool _emailOtpStatusFailed = false;
  final ValueNotifier<bool> _hidePassword = ValueNotifier<bool>(true);
  final ValueNotifier<bool> _hideConfirmation = ValueNotifier<bool>(true);
  String? _error;
  AutovalidateMode _validation = AutovalidateMode.disabled;

  @override
  void initState() {
    super.initState();
    _isRegister = widget.initialIsRegister;
    unawaited(_loadEmailOtpStatus());
  }

  Future<void> _loadEmailOtpStatus() async {
    try {
      final enabled = await ref.read(sessionControllerProvider.notifier).emailOtpEnabled();
      if (mounted) setState(() {
        _emailOtpEnabled = enabled;
        _emailOtpStatusFailed = false;
      });
    } catch (_) {
      if (mounted) setState(() => _emailOtpStatusFailed = true);
    }
  }

  @override
  void dispose() {
    for (final controller in [_name, _email, _phone, _password, _confirm]) {
      controller.dispose();
    }
    _hidePassword.dispose();
    _hideConfirmation.dispose();
    super.dispose();
  }

  void _switchMode(bool register) {
    if (_busy || register == _isRegister) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _isRegister = register;
      _error = null;
      _validation = AutovalidateMode.disabled;
      _formKey = GlobalKey<FormState>();
    });
  }

  Future<void> _handleAuth() async {
    if (_busy) return;
    setState(() {
      _validation = AutovalidateMode.onUserInteraction;
      _error = null;
    });
    if (!(_formKey.currentState?.validate() ?? false)) return;
    FocusScope.of(context).unfocus();
    final registering = _isRegister;
    setState(() => _busy = true);
    try {
      final notifier = ref.read(sessionControllerProvider.notifier);
      final email = _email.text.trim().toLowerCase();
      Future<bool> register([String? challengeId, String? code]) => notifier.register(
        name: _name.text.trim(), email: email, phone: _phone.text.trim(), password: _password.text,
        emailChallengeId: challengeId, emailCode: code,
      );
      bool success;
      if (registering) {
        if (await notifier.emailOtpEnabled()) {
          Future<EmailOtpChallenge> request() => notifier.requestEmailOtp(email, registering: true);
          success = await _confirmEmail(email, await request(), request, (id, code) async {
            return await register(id, code) ? null : notifier.errorMessage ?? 'Could not create your account.';
          }, recoveryHint: 'Already registered? Cancel and log in.');
          if (!success) return;
        } else {
          success = await register();
        }
      } else {
        success = await notifier.login(email: email, password: _password.text);
        final challenge = notifier.emailVerificationChallenge;
        if (!success && challenge != null) {
          success = await _confirmEmail(email, challenge, () async {
            final signedIn = await notifier.login(email: email, password: _password.text);
            if (signedIn) return null;
            return notifier.emailVerificationChallenge ?? (throw StateError(notifier.errorMessage ?? 'Could not request another email code.'));
          }, (id, code) async {
            return await notifier.verifyEmailSignIn(id, code) ? null : notifier.errorMessage ?? 'Could not verify the code.';
          });
          if (!success) return;
        }
      }
      if (!mounted) return;
      if (!success) {
        setState(
          () => _error =
              notifier.errorMessage ?? context.tr('Could not sign in. Please try again.'),
        );
        return;
      }
      _openSession(registering: registering);
    } catch (error) {
      if (mounted) {
        setState(
          () => _error = emailCodeError(error,
              context.tr('Could not connect. Please check your connection and try again.')),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _signInWithEmailCode() async {
    if (_busy) return;
    final email = _email.text.trim();
    if (AuthValidators.email(email) != null) {
      setState(() => _error = context.tr('Enter a valid email address.'));
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() { _busy = true; _error = null; });
    try {
      final notifier = ref.read(sessionControllerProvider.notifier);
      Future<EmailOtpChallenge> request() => notifier.requestEmailOtp(email, registering: false);
      final success = await _confirmEmail(email, await request(), request, (id, code) async {
        return await notifier.verifyEmailSignIn(id, code) ? null : notifier.errorMessage ?? 'Could not sign in.';
      }, recoveryHint: 'First time using email? Cancel and sign in with your password to verify it.');
      if (success && mounted) _openSession(registering: false);
    } catch (error) {
      if (mounted) setState(() => _error = emailCodeError(error, context.tr('Could not request an email code. Try again shortly.')));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<bool> _confirmEmail(String email, EmailOtpChallenge initial,
      Future<EmailOtpChallenge?> Function() resend, Future<String?> Function(String, String) verify,
      {String? recoveryHint}) async {
    if (!mounted) return false;
    return showEmailCodeDialog(context, email: email, initial: initial,
      resend: resend, verify: verify, recoveryHint: recoveryHint);
  }

  void _openSession({required bool registering}) {
    TextInput.finishAutofillContext();
    Navigator.of(context).pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => registering
          ? LocationPermissionScreen(phoneNumber: _phone.text.trim())
          : const HeyLaneAppShell()),
      (_) => false,
    );
  }

  InputDecoration _decoration(
    String label,
    String hint,
    IconData icon, {
    Widget? suffix,
    String? prefix,
    String? helper,
  }) => InputDecoration(
    labelText: label,
    hintText: hint,
    prefixIcon: Icon(icon, size: 20),
    prefixText: prefix,
    suffixIcon: suffix,
    helperText: helper,
    helperMaxLines: 3,
    filled: true,
    fillColor: context.heyLane.background,
    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 17),
    border: OutlineInputBorder(
      borderRadius: BorderRadius.circular(15),
      borderSide: BorderSide(color: context.heyLane.divider),
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(15),
      borderSide: BorderSide(color: context.heyLane.divider),
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(15),
      borderSide: const BorderSide(color: HeyLaneColors.emerald, width: 1.5),
    ),
    errorMaxLines: 2,
  );

  Widget _visibilityButton({
    required bool hidden,
    required VoidCallback onPressed,
  }) => IconButton(
    tooltip: hidden ? context.tr('Show password') : context.tr('Hide password'),
    onPressed: _busy ? null : onPressed,
    icon: Icon(
      hidden ? Icons.visibility_off_outlined : Icons.visibility_outlined,
      size: 20,
    ),
  );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.heyLane.background,
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) => SingleChildScrollView(
            keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 520),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(18, 14, 18, 28),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      RepaintBoundary(
                        child: Container(
                          padding: const EdgeInsets.fromLTRB(22, 18, 22, 34),
                          decoration: BoxDecoration(
                            color: HeyLaneColors.night,
                            borderRadius: BorderRadius.circular(28),
                          ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                if (Navigator.of(context).canPop()) ...[
                                  IconButton(
                                    tooltip: context.tr('Back'),
                                    onPressed: _busy
                                        ? null
                                        : () =>
                                              Navigator.of(context).maybePop(),
                                    icon: const Icon(
                                      Icons.arrow_back_rounded,
                                      color: HeyLaneColors.textOnDark,
                                    ),
                                  ),
                                  const SizedBox(width: 4),
                                ],
                                Container(
                                  width: 38,
                                  height: 38,
                                  padding: const EdgeInsets.all(8),
                                  decoration: BoxDecoration(
                                    color: context.heyLane.background,
                                    shape: BoxShape.circle,
                                  ),
                                  child: SvgPicture.asset(
                                    'assets/logo-layers/ribbon-symbol-emerald.svg',
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Flexible(
                                  child: Text(
                                    'HeyLane',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: HeyLaneType.title2(
                                      color: HeyLaneColors.textOnDark,
                                    ),
                                  ),
                                ),
                                const Spacer(),
                                const Icon(
                                  Icons.near_me_outlined,
                                  color: HeyLaneColors.gold,
                                  size: 23,
                                ),
                              ],
                            ),
                            const SizedBox(height: 25),
                            Text(
                              _isRegister
                                  ? context.tr('Make yourself\nat home.')
                                  : context.tr('Good to have\nyou back.'),
                              style: HeyLaneType.displayL(
                                color: HeyLaneColors.textOnDark,
                              ).copyWith(fontSize: 32, height: 1.12),
                            ),
                            const SizedBox(height: 10),
                            Text(
                              _isRegister
                                  ? context.tr('Your local places, favourite finds and rewards, all together.')
                                  : context.tr('Your neighbourhood, orders and rewards are waiting for you.'),
                              style: HeyLaneType.body(
                                color: HeyLaneColors.textSoftOnDark,
                              ).copyWith(fontSize: 13, height: 1.5),
                            ),
                          ],
                        ),
                      ),
                      ),
                      const SizedBox(height: 16),
                      Container(
                        padding: const EdgeInsets.all(22),
                        decoration: BoxDecoration(
                          color: context.heyLane.surface,
                          borderRadius: BorderRadius.circular(26),
                          border: Border.all(color: context.heyLane.divider),
                        ),
                        child: AutofillGroup(
                          child: Form(
                            key: _formKey,
                            autovalidateMode: _validation,
                            onChanged: () {
                              if (_error != null) setState(() => _error = null);
                            },
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                Container(
                                  padding: const EdgeInsets.all(4),
                                  decoration: BoxDecoration(
                                    color: context.heyLane.surfaceMuted,
                                    borderRadius: BorderRadius.circular(14),
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: TextButton(
                                          style: TextButton.styleFrom(
                                            backgroundColor: !_isRegister
                                                ? HeyLaneColors.white
                                                : Colors.transparent,
                                            foregroundColor: !_isRegister
                                                ? HeyLaneColors.emeraldDark
                                                : context.heyLane.muted,
                                            shape: RoundedRectangleBorder(
                                              borderRadius:
                                                  BorderRadius.circular(11),
                                            ),
                                          ),
                                          onPressed: _busy
                                              ? null
                                              : () => _switchMode(false),
                                          child:  Text(context.tr('Log in')),
                                        ),
                                      ),
                                      Expanded(
                                        child: TextButton(
                                          style: TextButton.styleFrom(
                                            backgroundColor: _isRegister
                                                ? HeyLaneColors.white
                                                : Colors.transparent,
                                            foregroundColor: _isRegister
                                                ? HeyLaneColors.emeraldDark
                                                : context.heyLane.muted,
                                            shape: RoundedRectangleBorder(
                                              borderRadius:
                                                  BorderRadius.circular(11),
                                            ),
                                          ),
                                          onPressed: _busy
                                              ? null
                                              : () => _switchMode(true),
                                          child:  Text(context.tr('Register')),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(height: 22),
                                Text(
                                  _isRegister
                                      ? context.tr('Create your account')
                                      : context.tr('Log in to HeyLane'),
                                  style: HeyLaneType.title2(color: context.heyLane.text),
                                ),
                                const SizedBox(height: 5),
                                Text(
                                  _isRegister
                                      ? context.tr('A few details and you’re ready to explore.')
                                      : context.tr('Enter your email and password to continue.'),
                                  style: HeyLaneType.caption(
                                    color: context.heyLane.muted,
                                  ),
                                ),
                                const SizedBox(height: 22),
                                if (_isRegister) ...[
                                  TextFormField(
                                    key: const ValueKey('auth-name'),
                                    controller: _name,
                                    enabled: !_busy,
                                    textCapitalization:
                                        TextCapitalization.words,
                                    autofillHints: const [AutofillHints.name],
                                    textInputAction: TextInputAction.next,
                                    maxLength: 160,
                                    decoration: _decoration(
                                      context.tr('Full name'),
                                      context.tr('Your full name'),
                                      Icons.person_outline_rounded,
                                    ).copyWith(counterText: ''),
                                    validator: (value) =>
                                        (value?.trim().length ?? 0) < 2
                                        ? context.tr('Enter your full name (at least 2 characters).')
                                        : null,
                                  ),
                                  const SizedBox(height: 16),
                                ],
                                TextFormField(
                                  key: const ValueKey('auth-email'),
                                  controller: _email,
                                  enabled: !_busy,
                                  keyboardType: TextInputType.emailAddress,
                                  autofillHints: const [AutofillHints.email],
                                  autocorrect: false,
                                  textInputAction: TextInputAction.next,
                                  decoration: _decoration(
                                    context.tr('Email address'),
                                    'you@example.com',
                                    Icons.mail_outline_rounded,
                                  ),
                                  validator: (value) =>
                                      AuthValidators.email(value) == null
                                      ? null
                                      : context.tr('Enter a valid email address.'),
                                ),
                                const SizedBox(height: 16),
                                if (_isRegister) ...[
                                  TextFormField(
                                    key: const ValueKey('auth-phone'),
                                    controller: _phone,
                                    enabled: !_busy,
                                    keyboardType: TextInputType.phone,
                                    autofillHints: const [
                                      AutofillHints.telephoneNumberNational,
                                    ],
                                    inputFormatters: [
                                      FilteringTextInputFormatter.digitsOnly,
                                      LengthLimitingTextInputFormatter(10),
                                    ],
                                    textInputAction: TextInputAction.next,
                                    decoration: _decoration(
                                      context.tr('Mobile number'),
                                      context.tr('10-digit mobile number'),
                                      Icons.phone_outlined,
                                      prefix: '+91 ',
                                    ),
                                    validator: (value) =>
                                        RegExp(
                                          r'^[6-9]\d{9}$',
                                        ).hasMatch(value ?? '')
                                        ? null
                                        : context.tr('Enter a valid 10-digit Indian mobile number.'),
                                  ),
                                  const SizedBox(height: 16),
                                ],
                                ValueListenableBuilder<bool>(
                                  valueListenable: _hidePassword,
                                  builder: (_, hidden, __) => TextFormField(
                                    key: const ValueKey('auth-password'),
                                    controller: _password,
                                    enabled: !_busy,
                                    obscureText: hidden,
                                    enableSuggestions: false,
                                    autocorrect: false,
                                    autofillHints: [
                                      _isRegister
                                          ? AutofillHints.newPassword
                                          : AutofillHints.password,
                                    ],
                                    textInputAction: _isRegister
                                        ? TextInputAction.next
                                        : TextInputAction.done,
                                    onFieldSubmitted: _isRegister
                                        ? null
                                        : (_) => _handleAuth(),
                                    decoration: _decoration(
                                      context.tr('Password'),
                                      _isRegister
                                          ? context.tr('At least 8 characters')
                                          : context.tr('Enter your password'),
                                      Icons.lock_outline_rounded,
                                      helper: _isRegister
                                          ? context.tr(AuthValidators.passwordRequirements)
                                          : null,
                                      suffix: _visibilityButton(
                                        hidden: hidden,
                                        onPressed: () => _hidePassword.value = !hidden,
                                      ),
                                    ),
                                    validator: (value) {
                                      final message = _isRegister
                                          ? AuthValidators.passwordMessage(value)
                                          : AuthValidators.loginPasswordMessage(value);
                                      return message == null ? null : context.tr(message);
                                    },
                                  ),
                                ),
                                if (_isRegister) ...[
                                  const SizedBox(height: 16),
                                  ValueListenableBuilder<bool>(
                                    valueListenable: _hideConfirmation,
                                    builder: (_, hidden, __) => TextFormField(
                                      key: const ValueKey(
                                        'auth-confirm-password',
                                      ),
                                      controller: _confirm,
                                      enabled: !_busy,
                                      obscureText: hidden,
                                      enableSuggestions: false,
                                      autocorrect: false,
                                      autofillHints: const [
                                        AutofillHints.newPassword,
                                      ],
                                      textInputAction: TextInputAction.done,
                                      onFieldSubmitted: (_) => _handleAuth(),
                                      decoration: _decoration(
                                        context.tr('Confirm password'),
                                        context.tr('Enter your password again'),
                                        Icons.lock_outline_rounded,
                                        suffix: _visibilityButton(
                                          hidden: hidden,
                                          onPressed: () =>
                                              _hideConfirmation.value = !hidden,
                                        ),
                                      ),
                                      validator: (value) =>
                                          value == _password.text &&
                                              (value?.isNotEmpty ?? false)
                                          ? null
                                          : context.tr('Passwords do not match.'),
                                    ),
                                  ),
                                ],
                                if (_error != null) ...[
                                  const SizedBox(height: 16),
                                  Semantics(
                                    liveRegion: true,
                                    child: Container(
                                      padding: const EdgeInsets.all(12),
                                      decoration: BoxDecoration(
                                        color: HeyLaneColors.danger.withValues(
                                          alpha: 0.07,
                                        ),
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                      child: Text(
                                        context.tr(_error!),
                                        style: HeyLaneType.caption(
                                          color: HeyLaneColors.danger,
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                                const SizedBox(height: 22),
                                ConstrainedBox(
                                  constraints: const BoxConstraints(minHeight: 54),
                                  child: FilledButton(
                                    key: const ValueKey('auth-submit'),
                                    onPressed: _busy ? null : _handleAuth,
                                    style: FilledButton.styleFrom(
                                      backgroundColor: HeyLaneColors.emerald,
                                      foregroundColor: HeyLaneColors.white,
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(15),
                                      ),
                                    ),
                                    child: _busy
                                        ? const SizedBox(
                                            width: 22,
                                            height: 22,
                                            child: CircularProgressIndicator(
                                              strokeWidth: 2,
                                              color: HeyLaneColors.white,
                                            ),
                                          )
                                        : Row(
                                            mainAxisAlignment:
                                                MainAxisAlignment.center,
                                            children: [
                                              Flexible(
                                                child: Text(
                                                  _isRegister
                                                      ? context.tr('Create account')
                                                      : context.tr('Log in'),
                                                  textAlign: TextAlign.center,
                                                  style: const TextStyle(
                                                    fontWeight: FontWeight.w700,
                                                    fontSize: 15,
                                                  ),
                                                ),
                                              ),
                                              const SizedBox(width: 9),
                                              const Icon(
                                                Icons.arrow_forward_rounded,
                                                size: 18,
                                              ),
                                            ],
                                          ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                      if (!_isRegister && _emailOtpEnabled)
                        TextButton(
                          onPressed: _busy ? null : _signInWithEmailCode,
                          child: Text(context.tr('Sign in with an email code')),
                        ),
                      if (!_isRegister && _emailOtpStatusFailed)
                        TextButton(
                          onPressed: _busy ? null : () {
                            setState(() => _emailOtpStatusFailed = false);
                            unawaited(_loadEmailOtpStatus());
                          },
                          child: Text(context.tr('Email code sign-in unavailable. Retry')),
                        ),
                      Center(
                        child: TextButton(
                          onPressed: _busy
                              ? null
                              : () => _switchMode(!_isRegister),
                          child: Text(
                            _isRegister
                                ? context.tr('Already a member? Log in')
                                : context.tr('New to HeyLane? Create an account'),
                            style: HeyLaneType.caption(
                              color: HeyLaneColors.emeraldDark,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
