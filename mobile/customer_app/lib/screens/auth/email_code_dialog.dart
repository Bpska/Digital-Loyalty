import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_repository.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_validators.dart';

String emailCodeError(Object error, String fallback) {
  final data = error is DioException ? error.response?.data : null;
  final detail = data is Map ? data['error'] : null;
  final message = detail is Map ? detail['message'] : null;
  return message is String && message.isNotEmpty ? message : fallback;
}

EmailOtpChallenge? emailVerificationChallenge(Object error) {
  final data = error is DioException ? error.response?.data : null;
  final detail = data is Map ? data['error'] : null;
  final challenge = detail is Map ? detail['details'] : null;
  if (detail is Map &&
      detail['code'] == 'AUTH_EMAIL_VERIFICATION_REQUIRED' &&
      challenge is Map &&
      challenge['challengeId'] is String) {
    return EmailOtpChallenge.fromJson(challenge);
  }
  return null;
}

Future<bool> showEmailCodeDialog(
  BuildContext context, {
  required String email,
  required EmailOtpChallenge initial,
  required Future<EmailOtpChallenge?> Function() resend,
  required Future<String?> Function(String, String) verify,
  String? recoveryHint,
}) async {
  return await showDialog<bool>(
        context: context,
        barrierDismissible: false,
        builder: (_) => _EmailCodeDialog(
          email: email,
          initial: initial,
          resend: resend,
          verify: verify,
          recoveryHint: recoveryHint,
        ),
      ) ??
      false;
}

class _EmailCodeDialog extends StatefulWidget {
  const _EmailCodeDialog({
    required this.email,
    required this.initial,
    required this.resend,
    required this.verify,
    this.recoveryHint,
  });

  final String email;
  final EmailOtpChallenge initial;
  final Future<EmailOtpChallenge?> Function() resend;
  final Future<String?> Function(String, String) verify;
  final String? recoveryHint;

  @override
  State<_EmailCodeDialog> createState() => _EmailCodeDialogState();
}

class _EmailCodeDialogState extends State<_EmailCodeDialog> {
  final _code = TextEditingController();
  late EmailOtpChallenge _challenge;
  late DateTime _resendAt;
  late Timer _clock;
  bool _busy = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _setChallenge(widget.initial);
    _clock = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  void _setChallenge(EmailOtpChallenge challenge) {
    _challenge = challenge;
    _resendAt = DateTime.now().add(
      Duration(seconds: challenge.resendAfterSeconds),
    );
    _code.clear();
  }

  @override
  void dispose() {
    _clock.cancel();
    _code.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_busy || AuthValidators.otp(_code.text) != null) return;
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final error = await widget.verify(_challenge.id, _code.text);
      if (!mounted) return;
      if (error == null) {
        Navigator.of(context).pop(true);
      } else {
        setState(() => _error = error);
      }
    } catch (error) {
      if (mounted)
        setState(
          () => _error = emailCodeError(
            error,
            context.tr('Could not verify the code. Try again.'),
          ),
        );
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _resend() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final challenge = await widget.resend();
      if (!mounted) return;
      if (challenge == null) {
        Navigator.of(context).pop(true);
      } else {
        setState(() => _setChallenge(challenge));
      }
    } catch (error) {
      if (mounted)
        setState(
          () => _error = emailCodeError(
            error,
            context.tr('Could not request a new code. Try again shortly.'),
          ),
        );
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final remaining =
        (_resendAt.difference(DateTime.now()).inMilliseconds / 1000).ceil();
    return PopScope(
      canPop: !_busy,
      child: AlertDialog(
        scrollable: true,
        title: Text(context.tr('Enter your email code')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${context.tr('If this email is eligible, a code will arrive at')} ${widget.email}.',
            ),
            if (widget.recoveryHint case final hint?) Text(context.tr(hint)),
            const SizedBox(height: 12),
            TextField(
              controller: _code,
              enabled: !_busy,
              autofocus: true,
              autofillHints: const [AutofillHints.oneTimeCode],
              keyboardType: TextInputType.number,
              inputFormatters: [
                FilteringTextInputFormatter.digitsOnly,
                LengthLimitingTextInputFormatter(6),
              ],
              decoration: InputDecoration(
                labelText: context.tr('6-digit code'),
                errorText: _error,
              ),
              onChanged: (_) => setState(() {}),
              onSubmitted: (_) => _submit(),
            ),
            TextButton(
              onPressed: _busy || remaining > 0 ? null : _resend,
              child: Text(
                remaining > 0
                    ? '${context.tr('Resend in')} ${remaining}s'
                    : context.tr('Send a new code'),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: _busy ? null : () => Navigator.of(context).pop(false),
            child: Text(context.tr('Cancel')),
          ),
          FilledButton(
            onPressed: _busy || AuthValidators.otp(_code.text) != null
                ? null
                : _submit,
            child: Text(context.tr('Verify')),
          ),
        ],
      ),
    );
  }
}
