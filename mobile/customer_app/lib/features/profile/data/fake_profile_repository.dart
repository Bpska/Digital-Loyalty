import 'dart:typed_data';
import 'package:scanloyal_customer/features/profile/domain/profile_models.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_repository.dart';

final class FakeProfileRepository implements ProfileRepository {
  CustomerProfile _profile = CustomerProfile(
    id: 'customer-1',
    name: 'Demo Customer',
    email: 'customer@example.com',
    phone: '+918018640398',
    createdAt: DateTime(2026, 7, 5),
  );
  @override
  Future<CustomerProfile> load({bool forceRefresh = false}) async => _profile;
  @override
  Future<CustomerProfile> update({
    required String name,
    required String email,
    String? phone,
    String? emailChallengeId,
    String? emailCode,
  }) async => _profile = _profile.copyWith(
    name: name,
    email: email,
    phone: (phone != null && phone.trim().isNotEmpty) ? phone.trim() : _profile.phone,
  );
  @override
  Future<CustomerProfile> uploadAvatar(
    Uint8List bytes,
    String filename,
  ) async {
    final extension = filename.split('.').last.toLowerCase();
    final mimeType = switch (extension) {
      'png' => 'image/png',
      'webp' => 'image/webp',
      _ => 'image/jpeg',
    };
    return _profile = _profile.copyWith(
      avatarUrl: Uri.dataFromBytes(bytes, mimeType: mimeType).toString(),
    );
  }
  @override
  Future<void> sendSupport(String message) async {}
  @override
  Future<void> changePassword(String current, String next) async {}
  @override
  Future<void> deleteAccount() async {}
}
