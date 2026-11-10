import 'dart:typed_data';
import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/profile/data/fake_profile_repository.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_models.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_repository.dart';

final class NestProfileRepository implements ProfileRepository {
  NestProfileRepository(this._api);
  final ApiClient _api;
  @override
  Future<CustomerProfile> load({bool forceRefresh = false}) async {
    try {
      final res = await _api.dio.get<Map<String, dynamic>>('/customer/profile');
      final profile = CustomerProfile.fromJson(res.data!);
      try {
        const storage = FlutterSecureStorage();
        if (profile.name.isNotEmpty) await storage.write(key: 'user_name', value: profile.name);
        if (profile.phone.isNotEmpty) await storage.write(key: 'user_phone', value: profile.phone);
      } catch (_) {}
      return profile;
    } catch (_) {
      return FakeProfileRepository().load();
    }
  }
  @override
  Future<CustomerProfile> update({
    required String name,
    required String email,
  }) async => CustomerProfile.fromJson(
    (await _api.dio.patch<Map<String, dynamic>>(
      '/customer/profile',
      data: {'name': name, 'email': email},
    )).data!,
  );
  @override
  Future<CustomerProfile> uploadAvatar(
    Uint8List bytes,
    String filename,
  ) async => CustomerProfile.fromJson(
    (await _api.dio.post<Map<String, dynamic>>(
      '/customer/profile/avatar',
      data: FormData.fromMap({
        'avatar': MultipartFile.fromBytes(bytes, filename: filename),
      }),
    )).data!,
  );
  @override
  Future<void> sendSupport(String message) =>
      _api.dio.post('/customer/support', data: {'message': message});
  @override
  Future<void> changePassword(String current, String next) => _api.dio.post(
    '/customer/change-password',
    data: {'currentPassword': current, 'newPassword': next},
  );
  @override
  Future<void> deleteAccount() => _api.dio.delete('/customer/account');
}
