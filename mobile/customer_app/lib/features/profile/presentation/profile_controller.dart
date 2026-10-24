import 'dart:typed_data';
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_models.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_repository.dart';
part 'profile_controller.g.dart';

@riverpod
class ProfileController extends _$ProfileController {
  bool _disposed = false;

  @override
  Future<CustomerProfile> build() {
    _disposed = false;
    ref.onDispose(() => _disposed = true);
    return ref.read(profileRepositoryProvider).load();
  }

  Future<void> updateProfile(String name, String email) async {
    final next = await AsyncValue.guard(
      () => ref
          .read(profileRepositoryProvider)
          .update(name: name, email: email),
    );
    if (!_disposed) {
      state = next;
    }
  }

  Future<void> upload(Uint8List bytes, String filename) async {
    final next = await AsyncValue.guard(
      () => ref.read(profileRepositoryProvider).uploadAvatar(bytes, filename),
    );
    if (!_disposed) {
      state = next;
    }
  }

  Future<void> refresh() async {
    final next = await AsyncValue.guard(
      () => ref.read(profileRepositoryProvider).load(forceRefresh: true),
    );
    if (!_disposed) {
      state = next;
    }
  }
}

@Riverpod(keepAlive: true)
ProfileRepository profileRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
