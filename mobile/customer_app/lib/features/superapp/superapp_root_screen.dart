import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/superapp/screens/super_home_screen.dart';
import 'package:scanloyal_customer/features/superapp/screens/super_welcome_screen.dart';

class IsUserLoggedInNotifier extends Notifier<bool> {
  @override
  bool build() => true;
  @override
  set state(bool val) => super.state = val;
}

final isUserLoggedInProvider =
    NotifierProvider<IsUserLoggedInNotifier, bool>(IsUserLoggedInNotifier.new);

class SuperAppRootScreen extends ConsumerWidget {
  const SuperAppRootScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final sessionUser = ref.watch(sessionControllerProvider).value?.user;
    final isLoggedIn = ref.watch(isUserLoggedInProvider) || sessionUser != null;

    if (!isLoggedIn) {
      return SuperWelcomeScreen(
        onAuthenticated: () {
          ref.read(isUserLoggedInProvider.notifier).state = true;
        },
      );
    }

    return const SuperHomeScreen();
  }
}
