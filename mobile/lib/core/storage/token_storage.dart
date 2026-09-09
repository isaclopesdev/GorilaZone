import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class TokenStorage {
  TokenStorage({FlutterSecureStorage? secureStorage})
    : _secureStorage =
          secureStorage ?? FlutterSecureStorage(aOptions: AndroidOptions());

  static const String _accessTokenKey = 'gorilazone.auth.access_token';

  static const String _refreshTokenKey = 'gorilazone.auth.refresh_token';

  final FlutterSecureStorage _secureStorage;

  Future<void> salvarTokens({
    required String accessToken,
    required String refreshToken,
  }) async {
    await Future.wait([
      _secureStorage.write(key: _accessTokenKey, value: accessToken),
      _secureStorage.write(key: _refreshTokenKey, value: refreshToken),
    ]);
  }

  Future<String?> lerAccessToken() {
    return _secureStorage.read(key: _accessTokenKey);
  }

  Future<String?> lerRefreshToken() {
    return _secureStorage.read(key: _refreshTokenKey);
  }

  Future<void> removerTokens() async {
    await Future.wait([
      _secureStorage.delete(key: _accessTokenKey),
      _secureStorage.delete(key: _refreshTokenKey),
    ]);
  }
}
