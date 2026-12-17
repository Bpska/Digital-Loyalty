import 'package:scanloyal_customer/theme/heylane_appearance.dart';
import 'package:scanloyal_customer/core/l10n/app_strings.dart';
import 'package:scanloyal_customer/core/theme/flutter_material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_validators.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/theme/heylane_radius.dart';
import 'package:scanloyal_customer/widgets/heylane_icon.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_input.dart';
import 'package:scanloyal_customer/widgets/heylane_progress_and_badges.dart';
import 'package:scanloyal_customer/screens/auth/location_permission_screen.dart';

/// ProfileSetupScreen (06-profile-setup.png):
/// - Progress indicator
/// - Name field, photo picker, area dropdown
/// - Optional "Find friends on HeyLane" switch (contacts permission) with reason text
/// - "Start exploring" primary button
/// - Tab bar HIDDEN
class ProfileSetupScreen extends ConsumerStatefulWidget {
  final String? phoneNumber;

  const ProfileSetupScreen({super.key, this.phoneNumber});

  @override
  ConsumerState<ProfileSetupScreen> createState() => _ProfileSetupScreenState();
}

class _ProfileSetupScreenState extends ConsumerState<ProfileSetupScreen> {
  final TextEditingController _nameController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();
  final String _selectedArea = 'Patia, Bhubaneswar';
  bool _findFriends = true;
  bool _isLoading = false;
  bool _validatePassword = false;
  bool _hidePassword = true;

  @override
  void dispose() {
    _nameController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _onComplete() async {
    if (_isLoading) return;
    setState(() => _validatePassword = true);
    if (AuthValidators.password(_passwordController.text) != null) return;
    final name = _nameController.text.trim();
    if (name.isEmpty) return;

    setState(() => _isLoading = true);

    final phone = widget.phoneNumber ?? '9876543210';
    final cleanDigits = phone.replaceAll(RegExp(r'\D'), '');
    final uniqueSuffix = cleanDigits.length >= 6
        ? cleanDigits.substring(cleanDigits.length - 6)
        : '${DateTime.now().millisecondsSinceEpoch % 1000000}';
    final email =
        '${name.toLowerCase().replaceAll(' ', '_')}_$uniqueSuffix@heylane.customer.local';
    final password = _passwordController.text;
    final fullPhone =
        '+91$uniqueSuffix${DateTime.now().millisecondsSinceEpoch % 10000}'
            .padRight(13, '0')
            .substring(0, 13);

    final notifier = ref.read(sessionControllerProvider.notifier);

    bool ok = await notifier.register(
      name: name,
      email: email,
      phone: fullPhone,
      password: password,
    );

    if (!ok) {
      final msg = notifier.errorMessage ?? '';
      if (msg.toLowerCase().contains('already registered')) {
        // Returning user — log in with the same synthesized credentials
        ok = await notifier.login(email: email, password: password);
      }
    }

    if (!mounted) return;
    setState(() => _isLoading = false);

    if (!ok) {
      final error = notifier.errorMessage ?? context.tr('Could not sign in. Please try again.');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error), behavior: SnackBarBehavior.floating),
      );
      return;
    }

    Navigator.of(context).pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => const LocationPermissionScreen()),
      (route) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: context.heyLane.background,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        title: const HeyLaneProgressBar(value: 0.85, height: 4),
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.symmetric(
            horizontal: HeyLaneSpacing.screenMargin,
            vertical: HeyLaneSpacing.s3,
          ),
          children: [
            Text(context.tr('Set up your profile'), style: HeyLaneType.title1(color: context.heyLane.text)),
            const SizedBox(height: 6),
            Text(
              context.tr('Store owners and friends will recognize your pass and recommendations.'),
              style: HeyLaneType.body(color: context.heyLane.muted),
            ),

            const SizedBox(height: 28),

            // Avatar photo picker
            Center(
              child: Stack(
                children: [
                  Container(
                    width: 88,
                    height: 88,
                    decoration: const BoxDecoration(
                      color: HeyLaneColors.emerald,
                      shape: BoxShape.circle,
                    ),
                    alignment: Alignment.center,
                    child: const Text(
                      'RP',
                      style: TextStyle(
                        fontFamily: 'Geist',
                        fontSize: 28,
                        fontWeight: FontWeight.w700,
                        color: HeyLaneColors.white,
                      ),
                    ),
                  ),
                  Positioned(
                    bottom: 0,
                    right: 0,
                    child: Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: HeyLaneColors.night,
                        shape: BoxShape.circle,
                        border: Border.all(color: HeyLaneColors.white, width: 2),
                      ),
                      child: const Center(
                        child: HeyLaneIcon(
                          HeyLaneIconName.uiCamera,
                          size: 14,
                          color: HeyLaneColors.white,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 28),

            HeyLaneTextInput(
              label: context.tr('Your Name'),
              hint: context.tr('Full name'),
              controller: _nameController,
            ),

            const SizedBox(height: 16),

            HeyLaneTextInput(
              key: const ValueKey('profile-setup-password'),
              label: context.tr('Account Password'),
              hint: context.tr('Choose a password'),
              controller: _passwordController,
              obscureText: _hidePassword,
              keyboardType: TextInputType.visiblePassword,
              isPassword: true,
              onChanged: (_) => setState(() {}),
              errorText: _validatePassword
                  ? AuthValidators.passwordMessage(_passwordController.text)
                  : null,
              suffix: IconButton(
                tooltip: context.tr(_hidePassword ? 'Show password' : 'Hide password'),
                icon: Icon(_hidePassword ? Icons.visibility_off_outlined : Icons.visibility_outlined),
                onPressed: () => setState(() => _hidePassword = !_hidePassword),
              ),
            ),
            const SizedBox(height: 6),
            Text(
              context.tr(AuthValidators.passwordRequirements),
              style: HeyLaneType.caption(color: context.heyLane.secondaryText),
            ),

            const SizedBox(height: 20),

            // Area dropdown
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(context.tr('Neighborhood Area'), style: HeyLaneType.label(color: context.heyLane.secondaryText)),
                const SizedBox(height: 6),
                Container(
                  height: 54,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  decoration: BoxDecoration(
                    color: context.heyLane.surface,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: context.heyLane.border),
                  ),
                  child: Row(
                    children: [
                      const HeyLaneIcon(HeyLaneIconName.uiPlace, size: 20, color: HeyLaneColors.emerald),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(_selectedArea, style: HeyLaneType.body(color: context.heyLane.text)),
                      ),
                      HeyLaneIcon(HeyLaneIconName.uiChevronDown, size: 16, color: context.heyLane.subtle),
                    ],
                  ),
                ),
              ],
            ),

            const SizedBox(height: 24),

            // Optional "Find friends on HeyLane" switch
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: context.heyLane.surface,
                borderRadius: HeyLaneRadius.borderL,
                border: Border.all(color: context.heyLane.border),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(context.tr('Find friends on HeyLane'), style: HeyLaneType.label(color: context.heyLane.text)),
                        const SizedBox(height: 4),
                        Text(
                          context.tr('See honest quotes and favorite spots from people in your contacts list.'),
                          style: HeyLaneType.caption(color: context.heyLane.muted),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Switch.adaptive(
                    value: _findFriends,
                    activeThumbColor: HeyLaneColors.emerald,
                    activeTrackColor: context.heyLane.selection,
                    onChanged: (val) => setState(() => _findFriends = val),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 36),

            HeyLaneButton.primary(
              label: context.tr('Start exploring'),
              isLoading: _isLoading,
              onPressed: _onComplete,
            ),

            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}
