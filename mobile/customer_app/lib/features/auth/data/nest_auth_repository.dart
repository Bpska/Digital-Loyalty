import 'dart:io' show Platform;
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:scanloyal_customer/core/api/api_client.dart';
import 'package:scanloyal_customer/core/auth/secure_session_store.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_models.dart';
import 'package:scanloyal_customer/features/auth/domain/auth_repository.dart';

final class NestAuthRepository implements AuthRepository {
  NestAuthRepository(this._api, this._sessionStore);

  final ApiClient _api;
  final SecureSessionStore _sessionStore;

  static String _detectPlatform() {
    if (kIsWeb) return 'WEB';
    try {
      if (Platform.isAndroid) return 'ANDROID';
      if (Platform.isIOS) return 'IOS';
      if (Platform.isWindows || Platform.isMacOS || Platform.isLinux) {
        return 'WEB';
      }
    } catch (_) {}
    return 'ANDROID';
  }

  @override
  Future<AuthSession> register({
    required String name,
    required String email,
    required String phone,
    required String password,
  }) async {
    final deviceId = await _sessionStore.readOrCreateDeviceId();
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/auth/register/customer',
      data: {
        'name': name.trim(),
        'email': email.trim().toLowerCase(),
        'phone': phone.trim().startsWith('+')
            ? phone.trim()
            : '+91${phone.replaceAll(RegExp(r'\D'), '')}',
        'password': password,
        'deviceId': deviceId,
        'platform': _detectPlatform(),
        'appVersion': '0.1.0',
      },
      options: Options(extra: {'skipAuth': true}),
    );
    final session = AuthSession.fromJson(response.data!);
    await _api.setTokens(session.tokens);
    await _sessionStore.saveUserProfile(
      name: session.user.name,
      phone: session.user.phone ?? '',
      id: session.user.id,
    );
    return session;
  }

  @override
  Future<AuthSession> login({
    required String email,
    required String password,
  }) async {
    final deviceId = await _sessionStore.readOrCreateDeviceId();
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/auth/login',
      data: {
        'email': email.trim().toLowerCase(),
        'password': password,
        'deviceId': deviceId,
        'platform': _detectPlatform(),
        'appVersion': '0.1.0',
      },
      options: Options(extra: {'skipAuth': true}),
    );
    final session = AuthSession.fromJson(response.data!);
    await _api.setTokens(session.tokens);
    await _sessionStore.saveUserProfile(
      name: session.user.name,
      phone: session.user.phone ?? '',
      id: session.user.id,
    );
    return session;
  }

  @override
  Future<TokenPair> refresh(String refreshToken) async {
    final response = await _api.dio.post<Map<String, dynamic>>(
      '/auth/refresh',
      data: {'refreshToken': refreshToken},
      options: Options(extra: {'skipAuth': true}),
    );
    final tokens = TokenPair.fromJson(response.data!);
    await _api.setTokens(tokens);
    return tokens;
  }

  @override
  Future<void> logoutEverywhere() async {
    try {
      await _api.dio.post<void>('/auth/logout-everywhere');
    } finally {
      await _api.clearSession();
    }
  }

  @override
  Future<String> forgotPassword(String email) async {
    final res = await _api.dio.post<Map<String, dynamic>>(
      '/auth/forgot-password',
      data: {'email': email.trim().toLowerCase()},
      options: Options(extra: {'skipAuth': true}),
    );
    return (res.data?['resetToken'] as String?) ?? '';
  }

  @override
  Future<void> resetPassword({
    required String resetToken,
    required String otp,
    required String newPassword,
  }) async {
    await _api.dio.post<Map<String, dynamic>>(
      '/auth/reset-password',
      data: {
        'resetToken': resetToken,
        'otp': otp.trim(),
        'newPassword': newPassword,
      },
      options: Options(extra: {'skipAuth': true}),
    );
  }

  @override
  Future<AuthUser?> restoreUser() async {
    final token = await _sessionStore.readRefreshToken();
    if (token == null || token.isEmpty) return null;
    try {
      final res = await _api.dio.get<Map<String, dynamic>>('/auth/me');
      final data = res.data;
      if (data == null) return null;
      return AuthUser(
        id: data['id'] as String,
        name: data['name'] as String? ?? 'Customer',
        email: data['email'] as String?,
        phone: data['phone'] as String?,
        platformRole: data['platformRole'] as String? ?? 'CUSTOMER',
      );
    } on DioException catch (error) {
      final status = error.response?.statusCode;
      final unavailable =
          error.type == DioExceptionType.connectionError ||
          error.type == DioExceptionType.connectionTimeout ||
          error.type == DioExceptionType.sendTimeout ||
          error.type == DioExceptionType.receiveTimeout ||
          (status != null && status >= 500);
      if (unavailable) {
        final id = await _sessionStore.readUserId();
        if (id != null && id.isNotEmpty) {
          return AuthUser(
            id: id,
            name: await _sessionStore.readUserName() ?? 'Customer',
            phone: await _sessionStore.readUserPhone(),
            platformRole: 'CUSTOMER',
          );
        }
      }
      return null;
    } catch (_) {
      return null;
    }
  }
}
