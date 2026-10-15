import 'dart:typed_data';
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_models.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_repository.dart';
part 'profile_controller.g.dart';

@riverpod
class ProfileController extends _$ProfileController {
  @override
  Future<CustomerProfile> build() => ref.read(profileRepositoryProvider).load();
  Future<void> updateProfile(String name, String email) async =>
      state = await AsyncValue.guard(
        () => ref
            .read(profileRepositoryProvider)
            .update(name: name, email: email),
      );
  Future<void> upload(Uint8List bytes, String filename) async =>
      state = await AsyncValue.guard(
        () => ref.read(profileRepositoryProvider).uploadAvatar(bytes, filename),
      );
  Future<void> refresh() async => state = await AsyncValue.guard(
    () => ref.read(profileRepositoryProvider).load(forceRefresh: true),
  );
}

@Riverpod(keepAlive: true)
ProfileRepository profileRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
