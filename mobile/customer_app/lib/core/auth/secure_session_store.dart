import 'dart:developer' as developer;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:uuid/uuid.dart';

final class SecureSessionStore {
  SecureSessionStore(this._storage);

  static const _refreshTokenKey = 'refresh_token';
  static const _deviceIdKey = 'device_id';
  final FlutterSecureStorage _storage;

  Future<String?> readRefreshToken() async {
    try {
      return await _storage.read(key: _refreshTokenKey);
    } catch (e, st) {
      developer.log('Failed to read refresh token from secure storage: $e', stackTrace: st, error: e);
      return null;
    }
  }

  Future<void> writeRefreshToken(String token) async {
    try {
      await _storage.write(key: _refreshTokenKey, value: token);
    } catch (e, st) {
      developer.log('Failed to write refresh token to secure storage: $e', stackTrace: st, error: e);
    }
  }

  Future<String> readOrCreateDeviceId() async {
    try {
      final existing = await _storage.read(key: _deviceIdKey);
      if (existing != null && existing.isNotEmpty) return existing;
      final value = const Uuid().v4();
      await _storage.write(key: _deviceIdKey, value: value);
      return value;
    } catch (e, st) {
      developer.log('Failed to access deviceId in secure storage: $e', stackTrace: st, error: e);
      return const Uuid().v4();
    }
  }

  Future<void> clearSession() async {
    try {
      await _storage.delete(key: _refreshTokenKey);
    } catch (e, st) {
      developer.log('Failed to clear session in secure storage: $e', stackTrace: st, error: e);
    }
  }
}
