import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';

class LoginBottomSheet extends ConsumerStatefulWidget {
  const LoginBottomSheet({super.key, required this.onLoginSuccess});
  final VoidCallback onLoginSuccess;
  static Future<void> show(BuildContext context, {required VoidCallback onLoginSuccess}) => showModalBottomSheet(
    context: context, isScrollControlled: true, builder: (_) => LoginBottomSheet(onLoginSuccess: onLoginSuccess));
  @override
  ConsumerState<LoginBottomSheet> createState() => _LoginBottomSheetState();
}
class _LoginBottomSheetState extends ConsumerState<LoginBottomSheet> {
  final email = TextEditingController();
  final password = TextEditingController();
  final form = GlobalKey<FormState>();
  bool busy = false;
  String? error;
  @override
  void dispose() { email.dispose(); password.dispose(); super.dispose(); }
  Future<void> login() async {
    if (busy || !form.currentState!.validate()) return;
    setState(() { busy = true; error = null; });
    final controller = ref.read(sessionControllerProvider.notifier);
    final success = await controller.login(email: email.text.trim(), password: password.text);
    if (!mounted) return;
    if (success) {
      Navigator.of(context).pop();
      widget.onLoginSuccess();
    } else { setState(() { busy = false; error = controller.errorMessage ?? 'Unable to sign in. Please retry.'; }); }
  }
  @override
  Widget build(BuildContext context) => Padding(padding: EdgeInsets.fromLTRB(24, 24, 24, MediaQuery.viewInsetsOf(context).bottom + 24), child: Form(key: form, child: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [
    Text('Sign in to HeyLane', style: Theme.of(context).textTheme.headlineSmall),
    TextFormField(controller: email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email'), validator: (v) => v != null && v.contains('@') ? null : 'Enter your email'),
    TextFormField(controller: password, obscureText: true, decoration: const InputDecoration(labelText: 'Password'), validator: (v) => v != null && v.isNotEmpty ? null : 'Enter your password', onFieldSubmitted: (_) => login()),
    if (error != null) Padding(padding: const EdgeInsets.all(8), child: Text(error!, style: const TextStyle(color: Colors.red))),
    const SizedBox(height: 16), FilledButton(onPressed: busy ? null : login, child: Text(busy ? 'Signing in…' : 'Sign in')),
    TextButton(onPressed: busy ? null : () { Navigator.of(context).pop(); context.push('/register'); }, child: const Text('Create an account')),
  ]))));
}
