import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:uuid/uuid.dart';

final class SecureSessionStore {
  SecureSessionStore(this._storage);

  static const _refreshTokenKey = 'refresh_token';
  static const _deviceIdKey = 'device_id';
  final FlutterSecureStorage _storage;

  Future<String?> readRefreshToken() => _storage.read(key: _refreshTokenKey);

  Future<void> writeRefreshToken(String token) =>
      _storage.write(key: _refreshTokenKey, value: token);

  Future<String> readOrCreateDeviceId() async {
    final existing = await _storage.read(key: _deviceIdKey);
    if (existing != null && existing.isNotEmpty) return existing;
    final value = const Uuid().v4();
    await _storage.write(key: _deviceIdKey, value: value);
    return value;
  }

  Future<void> clearSession() => _storage.delete(key: _refreshTokenKey);
}
