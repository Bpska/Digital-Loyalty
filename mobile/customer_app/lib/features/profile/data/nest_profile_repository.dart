import 'dart:convert';
import 'dart:typed_data';
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_models.dart';
import 'package:scanloyal_customer/features/profile/domain/profile_repository.dart';

final class NestProfileRepository implements ProfileRepository {
  NestProfileRepository(this._api);
  final ApiClient _api;
  @override
  Future<CustomerProfile> load({bool forceRefresh = false}) async {
    final res = await _api.dio.get<Map<String, dynamic>>('/customer/profile');
    return CustomerProfile.fromJson(res.data!);
  }
  @override
  Future<CustomerProfile> update({
    required String name,
    required String email,
    String? phone,
    String? emailChallengeId,
    String? emailCode,
  }) async => CustomerProfile.fromJson(
    (await _api.dio.patch<Map<String, dynamic>>(
      '/customer/profile',
      data: {
        'name': name,
        'email': email,
        if (phone != null && phone.trim().isNotEmpty) 'phone': phone.trim(),
        if (emailChallengeId != null) 'emailChallengeId': emailChallengeId,
        if (emailCode != null) 'emailCode': emailCode,
      },
    )).data!,
  );
  @override
  Future<CustomerProfile> uploadAvatar(
    Uint8List bytes,
    String filename,
  ) async {
    final ext = filename.toLowerCase().endsWith('.png')
        ? 'png'
        : filename.toLowerCase().endsWith('.webp')
            ? 'webp'
            : 'jpeg';
    final dataUrl = 'data:image/$ext;base64,${base64Encode(bytes)}';
    final res = await _api.dio.post<Map<String, dynamic>>(
      '/customer/profile/avatar',
      data: {'avatarUrl': dataUrl},
    );
    return CustomerProfile.fromJson(res.data!);
  }
  @override
  Future<void> sendSupport(String message) =>
      _api.dio.post('/customer/support', data: {'message': message});
  @override
  Future<void> changePassword(String current, String next) => _api.dio.post(
    '/customer/change-password',
    data: {'currentPassword': current, 'newPassword': next},
  );
  @override
  Future<void> deleteAccount() => _api.dio.delete('/customer/privacy/erasure');

  Future<Map<String, dynamic>> getPrivacyCenter() async {
    final res = await _api.dio.get<Map<String, dynamic>>('/customer/privacy/center');
    return res.data ?? <String, dynamic>{};
  }

  Future<Map<String, dynamic>> updatePrivacyConsents(Map<String, bool> consents) async {
    final res = await _api.dio.put<Map<String, dynamic>>(
      '/customer/privacy/consents',
      data: {'consents': consents, 'source': 'MOBILE'},
    );
    return res.data ?? <String, dynamic>{};
  }

  Future<Map<String, dynamic>> exportPrivacyData() async {
    final res = await _api.dio.get<Map<String, dynamic>>('/customer/privacy/export');
    return res.data ?? <String, dynamic>{};
  }

  Future<void> submitPrivacyGrievance(String details) => _api.dio.post(
        '/customer/privacy/grievance',
        data: {'details': details, 'requestType': 'GRIEVANCE'},
      );
}
