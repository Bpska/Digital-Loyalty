import 'dart:developer' as developer;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:uuid/uuid.dart';

final class SecureSessionStore {
  SecureSessionStore(this._storage);

  static const _refreshTokenKey = 'refresh_token';
  static const _deviceIdKey = 'device_id';
  static const _userNameKey = 'user_name';
  static const _userPhoneKey = 'user_phone';
  static const _userIdKey = 'user_id';
  final FlutterSecureStorage _storage;

  Future<void> saveUserProfile({required String name, required String phone, String? id}) async {
    try {
      if (name.isNotEmpty) await _storage.write(key: _userNameKey, value: name);
      if (phone.isNotEmpty) await _storage.write(key: _userPhoneKey, value: phone);
      if (id != null && id.isNotEmpty) await _storage.write(key: _userIdKey, value: id);
    } catch (e, st) {
      developer.log('Failed to save user profile in secure storage: $e', stackTrace: st, error: e);
    }
  }

  Future<String?> readUserName() async {
    try {
      return await _storage.read(key: _userNameKey);
    } catch (_) {
      return null;
    }
  }

  Future<String?> readUserPhone() async {
    try {
      return await _storage.read(key: _userPhoneKey);
    } catch (_) {
      return null;
    }
  }

  Future<String?> readUserId() async {
    try {
      return await _storage.read(key: _userIdKey);
    } catch (_) {
      return null;
    }
  }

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
      await _storage.delete(key: _userNameKey);
      await _storage.delete(key: _userPhoneKey);
      await _storage.delete(key: _userIdKey);
    } catch (e, st) {
      developer.log('Failed to clear session in secure storage: $e', stackTrace: st, error: e);
    }
  }
}
