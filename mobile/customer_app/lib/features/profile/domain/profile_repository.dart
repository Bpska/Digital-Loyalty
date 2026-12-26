import 'dart:typed_data';
import 'package:scanloyal_customer/features/profile/domain/profile_models.dart';

abstract interface class ProfileRepository {
  Future<CustomerProfile> load({bool forceRefresh = false});
  Future<CustomerProfile> update({
    required String name, required String email, String? phone,
    String? emailChallengeId, String? emailCode,
  });
  Future<CustomerProfile> uploadAvatar(Uint8List bytes, String filename);
  Future<void> sendSupport(String message);
  Future<void> changePassword(String current, String next);
  Future<void> deleteAccount();
}
