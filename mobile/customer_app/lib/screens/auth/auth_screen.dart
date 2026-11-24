import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/theme/heylane_colors.dart';
import 'package:scanloyal_customer/theme/heylane_type.dart';
import 'package:scanloyal_customer/theme/heylane_spacing.dart';
import 'package:scanloyal_customer/widgets/heylane_button.dart';
import 'package:scanloyal_customer/widgets/heylane_input.dart';
import 'package:scanloyal_customer/shell/heylane_app_shell.dart';
import 'package:scanloyal_customer/screens/auth/location_permission_screen.dart';

/// Real, complete Authentication Screen (Sign In & Full Registration)
/// Supports:
/// - Log In with Email & Password
/// - Register with Name, Email, Password, Phone Number, and Age
/// - Connects to real NestJS backend endpoints via SessionController
class AuthScreen extends ConsumerStatefulWidget {
  final bool initialIsRegister;

  const AuthScreen({
    super.key,
    this.initialIsRegister = false,
  });

  @override
  ConsumerState<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends ConsumerState<AuthScreen> {
  late bool _isRegister;

  // Controllers
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _ageController = TextEditingController();
  final _passwordController = TextEditingController();

  bool _isLoading = false;
  bool _obscurePassword = true;

  @override
  void initState() {
    super.initState();
    _isRegister = widget.initialIsRegister;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _ageController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _handleAuth() async {
    final email = _emailController.text.trim();
    final password = _passwordController.text.trim();

    if (email.isEmpty || !email.contains('@')) {
      _showToast('Please enter a valid email address.');
      return;
    }

    if (password.length < 8) {
      _showToast('Password must be at least 8 characters.');
      return;
    }

    final notifier = ref.read(sessionControllerProvider.notifier);

    setState(() => _isLoading = true);

    if (_isRegister) {
      final name = _nameController.text.trim();
      final phone = _phoneController.text.trim();
      final ageText = _ageController.text.trim();

      if (name.isEmpty) {
        setState(() => _isLoading = false);
        _showToast('Please enter your full name.');
        return;
      }

      if (phone.replaceAll(RegExp(r'\D'), '').length < 10) {
        setState(() => _isLoading = false);
        _showToast('Please enter a valid 10-digit phone number.');
        return;
      }

      final age = int.tryParse(ageText);
      if (age == null || age < 12 || age > 120) {
        setState(() => _isLoading = false);
        _showToast('Please enter a valid age (12+).');
        return;
      }

      final success = await notifier.register(
        name: name,
        email: email,
        phone: phone,
        password: password,
      );

      if (!mounted) return;
      setState(() => _isLoading = false);

      if (success) {
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(
            builder: (_) => LocationPermissionScreen(phoneNumber: phone),
          ),
          (_) => false,
        );
      } else {
        final err = notifier.errorMessage ?? 'Registration failed. Please try again.';
        _showToast(err);
      }
    } else {
      // Login flow
      final success = await notifier.login(
        email: email,
        password: password,
      );

      if (!mounted) return;
      setState(() => _isLoading = false);

      if (success) {
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const HeyLaneAppShell()),
          (_) => false,
        );
      } else {
        final err = notifier.errorMessage ?? 'Invalid email or password.';
        _showToast(err);
      }
    }
  }

  void _showToast(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: HeyLaneColors.ink,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HeyLaneColors.paper,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new, size: 20, color: HeyLaneColors.ink),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(
            horizontal: HeyLaneSpacing.screenMargin,
            vertical: HeyLaneSpacing.s2,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // HeyLane ribbon brand symbol
              SvgPicture.asset(
                'assets/logo-layers/ribbon.svg',
                width: 44,
                height: 44,
              ),
              const SizedBox(height: 20),

              Text(
                _isRegister ? 'Create Account' : 'Welcome Back',
                style: HeyLaneType.title1(color: HeyLaneColors.ink),
              ),
              const SizedBox(height: 6),
              Text(
                _isRegister
                    ? 'Join HeyLane to discover verified neighborhood gems and unlock exclusive perks.'
                    : 'Sign in to access your loyalty passes, active orders, and neighborhood vibes.',
                style: HeyLaneType.body(color: HeyLaneColors.ink3),
              ),

              const SizedBox(height: 24),

              // Segment Switcher (Sign In vs Register)
              Container(
                decoration: BoxDecoration(
                  color: HeyLaneColors.track,
                  borderRadius: BorderRadius.circular(12),
                ),
                padding: const EdgeInsets.all(4),
                child: Row(
                  children: [
                    Expanded(
                      child: GestureDetector(
                        onTap: () {
                          if (_isRegister) setState(() => _isRegister = false);
                        },
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          decoration: BoxDecoration(
                            color: !_isRegister ? HeyLaneColors.white : Colors.transparent,
                            borderRadius: BorderRadius.circular(8),
                            boxShadow: !_isRegister
                                ? [
                                    BoxShadow(
                                      color: Colors.black.withOpacity(0.06),
                                      blurRadius: 4,
                                      offset: const Offset(0, 2),
                                    )
                                  ]
                                : null,
                          ),
                          child: Center(
                            child: Text(
                              'Sign In',
                              style: HeyLaneType.label().copyWith(
                                fontWeight: !_isRegister ? FontWeight.w700 : FontWeight.w500,
                                color: !_isRegister ? HeyLaneColors.ink : HeyLaneColors.ink3,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    Expanded(
                      child: GestureDetector(
                        onTap: () {
                          if (!_isRegister) setState(() => _isRegister = true);
                        },
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          decoration: BoxDecoration(
                            color: _isRegister ? HeyLaneColors.white : Colors.transparent,
                            borderRadius: BorderRadius.circular(8),
                            boxShadow: _isRegister
                                ? [
                                    BoxShadow(
                                      color: Colors.black.withOpacity(0.06),
                                      blurRadius: 4,
                                      offset: const Offset(0, 2),
                                    )
                                  ]
                                : null,
                          ),
                          child: Center(
                            child: Text(
                              'Register',
                              style: HeyLaneType.label().copyWith(
                                fontWeight: _isRegister ? FontWeight.w700 : FontWeight.w500,
                                color: _isRegister ? HeyLaneColors.ink : HeyLaneColors.ink3,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 24),

              // Fields
              if (_isRegister) ...[
                HeyLaneTextInput(
                  label: 'Full Name',
                  hint: 'e.g. Ramesh Chandra',
                  controller: _nameController,
                  keyboardType: TextInputType.name,
                ),
                const SizedBox(height: 16),
              ],

              HeyLaneTextInput(
                label: 'Email ID',
                hint: 'name@example.com',
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
              ),
              const SizedBox(height: 16),

              if (_isRegister) ...[
                HeyLaneTextInput(
                  label: 'Phone Number',
                  hint: '10-digit mobile number',
                  controller: _phoneController,
                  keyboardType: TextInputType.phone,
                ),
                const SizedBox(height: 16),
                HeyLaneTextInput(
                  label: 'Age',
                  hint: 'e.g. 24',
                  controller: _ageController,
                  keyboardType: TextInputType.number,
                ),
                const SizedBox(height: 16),
              ],

              HeyLaneTextInput(
                label: 'Password',
                hint: 'Min. 8 characters',
                controller: _passwordController,
                obscureText: _obscurePassword,
                suffix: IconButton(
                  icon: Icon(
                    _obscurePassword ? Icons.visibility_off_outlined : Icons.visibility_outlined,
                    color: HeyLaneColors.ink3,
                    size: 20,
                  ),
                  onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
                ),
              ),

              const SizedBox(height: 28),

              // Primary Action Button
              HeyLaneButton.primary(
                label: _isLoading
                    ? 'Processing…'
                    : (_isRegister ? 'Create Account' : 'Sign In'),
                onPressed: _isLoading ? null : _handleAuth,
              ),

              const SizedBox(height: 20),

              // Switch Link
              Center(
                child: GestureDetector(
                  onTap: () => setState(() => _isRegister = !_isRegister),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    child: RichText(
                      text: TextSpan(
                        style: HeyLaneType.body(color: HeyLaneColors.ink3),
                        children: [
                          TextSpan(
                            text: _isRegister
                                ? 'Already have an account? '
                                : "Don't have an account? ",
                          ),
                          TextSpan(
                            text: _isRegister ? 'Sign In' : 'Register Now',
                            style: const TextStyle(
                              color: HeyLaneColors.emerald,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),

              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }
}
