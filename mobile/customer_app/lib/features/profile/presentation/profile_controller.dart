import 'dart:typed_data';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:scanloyal_customer/features/auth/presentation/session_controller.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_models.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_repository.dart';
part 'profile_controller.g.dart';

@riverpod
class ProfileController extends _$ProfileController {
  int _revision = 0;

  @override
  Future<CustomerProfile> build() {
    ref.watch(
      sessionControllerProvider.select((session) => session.value?.user.id),
    );
    _revision++;
    return ref.read(profileRepositoryProvider).load();
  }

  Future<void> updateProfile(String name, String email, {
    String? phone, String? emailChallengeId, String? emailCode,
  }) async {
    final revision = ++_revision;
    final profile = await ref
        .read(profileRepositoryProvider)
        .update(name: name, email: email, phone: phone,
          emailChallengeId: emailChallengeId, emailCode: emailCode);
    if (ref.mounted && revision == _revision) state = AsyncData(profile);
  }

  Future<void> upload(Uint8List bytes, String filename) async {
    final revision = ++_revision;
    final profile = await ref
        .read(profileRepositoryProvider)
        .uploadAvatar(bytes, filename);
    if (ref.mounted && revision == _revision) state = AsyncData(profile);
  }

  Future<void> refresh() async {
    final revision = ++_revision;
    final next = await AsyncValue.guard(
      () => ref.read(profileRepositoryProvider).load(forceRefresh: true),
    );
    if (ref.mounted &&
        revision == _revision &&
        (next.hasValue || !state.hasValue)) {
      state = next;
    }
  }
}

@Riverpod(keepAlive: true)
ProfileRepository profileRepository(Ref ref) =>
    throw UnimplementedError('Overridden in bootstrap.');
