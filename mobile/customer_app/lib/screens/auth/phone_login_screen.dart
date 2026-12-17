import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_input.dart';
import 'package:scanloyal_customer/screens/auth/verify_code_screen.dart';

/// PhoneLoginScreen (03-login-phone.png):
/// - Symbol, "What's your number?"
/// - PhoneInput with IN +91 picker
/// - "Send code" primary button
/// - "Continue with Google" secondary button
/// - Terms & Privacy link
/// - Tab bar HIDDEN
class PhoneLoginScreen extends StatefulWidget {
  const PhoneLoginScreen({super.key});

  @override
  State<PhoneLoginScreen> createState() => _PhoneLoginScreenState();
}

class _PhoneLoginScreenState extends State<PhoneLoginScreen> {
  final TextEditingController _phoneController = TextEditingController();
  bool _canSubmit = false;

  @override
  void initState() {
    super.initState();
    _phoneController.addListener(() {
      setState(() {
        _canSubmit = _phoneController.text.trim().length >= 10;
      });
    });
  }

  @override
  void dispose() {
    _phoneController.dispose();
    super.dispose();
  }

  void _onSendCode() {
    final phone = _phoneController.text.trim();
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => VerifyCodeScreen(phoneNumber: phone.isEmpty ? '98765 43210' : phone),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(
            horizontal: HeyLaneSpacing.screenMargin,
            vertical: HeyLaneSpacing.s4,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // HeyLane ribbon symbol
              SvgPicture.asset(
                'assets/logo-layers/ribbon.svg',
                width: 48,
                height: 48,
              ),
              const SizedBox(height: 24),

              Text(context.tr("What's your number?"), style: HeyLaneType.title1(color: context.heyLane.text)),
              const SizedBox(height: 8),
              Text(
                context.tr("We'll send a 6-digit verification code to sign you in or set up your local account."),
                style: HeyLaneType.body(color: context.heyLane.muted),
              ),

              const SizedBox(height: 32),

              HeyLanePhoneInput(
                controller: _phoneController,
              ),

              const SizedBox(height: 24),

              HeyLaneButton.primary(
                label: context.tr('Send code'),
                onPressed: _canSubmit ? _onSendCode : null,
              ),

              const SizedBox(height: 16),

              HeyLaneButton.secondary(
                label: context.tr('Continue with Google'),
                onPressed: () {
                  // Fallback direct verify
                  _onSendCode();
                },
              ),

              const SizedBox(height: 32),

              Center(
                child: Text(
                  context.tr('By continuing, you agree to HeyLane’s Terms of Service and Privacy Policy.'),
                  textAlign: TextAlign.center,
                  style: HeyLaneType.caption(color: context.heyLane.subtle),
                ),
              ),
              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }
}
