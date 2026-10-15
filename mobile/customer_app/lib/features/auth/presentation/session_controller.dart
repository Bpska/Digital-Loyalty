import 'dart:async';

import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_repository.dart';

part 'session_controller.g.dart';

@riverpod
class SessionController extends _$SessionController {
  @override
  FutureOr<AuthSession?> build() => null;

  Future<bool> login({required String email, required String password}) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(
      () => ref
          .read(authRepositoryProvider)
          .login(email: email, password: password),
    );
    return !state.hasError;
  }

  Future<bool> register({
    required String name,
    required String email,
    required String phone,
    required String password,
  }) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(
      () => ref.read(authRepositoryProvider).register(
        name: name,
        email: email,
        phone: phone,
        password: password,
      ),
    );
    return !state.hasError;
  }

  Future<void> logout() async {
    state = const AsyncLoading();
    await ref.read(authRepositoryProvider).logoutEverywhere();
    state = const AsyncData(null);
  }
}

@Riverpod(keepAlive: true)
AuthRepository authRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
