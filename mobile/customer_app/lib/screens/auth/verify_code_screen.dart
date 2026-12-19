import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'dart:async';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:scanloyal_customer/core/layout/responsive_layout.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_input.dart';
import 'package:scanloyal_customer/screens/auth/location_permission_screen.dart';

/// VerifyCodeScreen (04-verify-code.png):
/// - CodeInput (6 boxes)
/// - "Reading the code from SMS…" with a spinner
/// - "Resend in 0:24" countdown, then "Resend" text button
/// - "Verify" primary button
/// - Auto-verify once 6 digits entered
/// - Tab bar HIDDEN
class VerifyCodeScreen extends StatefulWidget {
  final String phoneNumber;

  const VerifyCodeScreen({
    super.key,
    required this.phoneNumber,
  });

  @override
  State<VerifyCodeScreen> createState() => _VerifyCodeScreenState();
}

class _VerifyCodeScreenState extends State<VerifyCodeScreen> {
  int _countdown = 24;
  Timer? _timer;
  String _code = '';
  bool _isVerifying = false;

  @override
  void initState() {
    super.initState();
    _startTimer();
  }

  void _startTimer() {
    _countdown = 24;
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (_countdown > 0) {
        setState(() => _countdown--);
      } else {
        timer.cancel();
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _onVerify() {
    if (_code.isNotEmpty && !_isVerifying) {
      setState(() => _isVerifying = true);
      Future.delayed(const Duration(milliseconds: 400), () {
        if (mounted) {
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(
              builder: (_) => LocationPermissionScreen(phoneNumber: widget.phoneNumber),
            ),
          );
        }
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
      ),
      body: SafeArea(
        child: ResponsiveFormScroll(
          padding: const EdgeInsets.symmetric(
            horizontal: HeyLaneSpacing.screenMargin,
            vertical: HeyLaneSpacing.s4,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(context.tr('Enter 6-digit code'), style: HeyLaneType.title1(color: context.heyLane.text)),
              const SizedBox(height: 8),
              Text(
                context.tr("Sent via SMS to +91 {0}", {'0': widget.phoneNumber}),
                style: HeyLaneType.body(color: context.heyLane.muted),
              ),

              const SizedBox(height: 32),

              HeyLaneCodeInput(
                length: 6,
                onChanged: (val) {
                  _code = val;
                  if (val.length == 6) {
                    _onVerify();
                  }
                },
                onCompleted: (val) {
                  _code = val;
                  _onVerify();
                },
              ),

              const SizedBox(height: 20),

              // Auto-fill reading status indicator
              Row(
                children: [
                  const SizedBox(
                    width: 14,
                    height: 14,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      valueColor: AlwaysStoppedAnimation<Color>(HeyLaneColors.emerald),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Flexible(child: Text(
                    context.tr('Reading the code from SMS…'),
                    style: HeyLaneType.caption(color: context.heyLane.muted),
                  )),
                ],
              ),

              const SizedBox(height: 24),

              // Resend countdown or button
              if (_countdown > 0)
                Text(
                  context.tr("Resend code in 0:{0}", {'0': _countdown.toString().padLeft(2, '0')}),
                  style: HeyLaneType.caption(color: context.heyLane.subtle),
                )
              else
                HeyLaneButton.text(
                  label: context.tr('Resend verification code'),
                  onPressed: _startTimer,
                ),

              const SizedBox(height: 24),

              HeyLaneButton.primary(
                label: context.tr('Verify and proceed'),
                isLoading: _isVerifying,
                onPressed: _code.isNotEmpty ? _onVerify : null,
              ),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}
