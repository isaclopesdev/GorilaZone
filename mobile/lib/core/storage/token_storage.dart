import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class TokensArmazenados {
  const TokensArmazenados({
    required this.accessToken,
    required this.refreshToken,
  });

  final String accessToken;
  final String refreshToken;
}

class TokenStorage {
  TokenStorage({FlutterSecureStorage? secureStorage})
    : _secureStorage = secureStorage ?? const FlutterSecureStorage();

  static const _sessaoKey = 'gorilazone.auth.session.v2';
  static const _accessTokenKey = 'gorilazone.auth.access_token';
  static const _refreshTokenKey = 'gorilazone.auth.refresh_token';

  final FlutterSecureStorage _secureStorage;
  Future<void> _fila = Future<void>.value();
  int _versao = 0;

  int get versao => _versao;

  Future<T> _serializar<T>(Future<T> Function() acao) {
    final resultado = _fila.then((_) => acao());
    _fila = resultado.then<void>((_) {}, onError: (Object _, StackTrace _) {});
    return resultado;
  }

  Future<void> _gravar(TokensArmazenados tokens) {
    return _secureStorage.write(
      key: _sessaoKey,
      value: jsonEncode({
        'accessToken': tokens.accessToken,
        'refreshToken': tokens.refreshToken,
      }),
    );
  }

  Future<void> salvarTokens({
    required String accessToken,
    required String refreshToken,
  }) {
    return _serializar(() async {
      await _gravar(
        TokensArmazenados(accessToken: accessToken, refreshToken: refreshToken),
      );
      _versao++;
    });
  }

  Future<bool> salvarRenovacao(TokensArmazenados tokens, int versaoEsperada) {
    return _serializar(() async {
      if (_versao != versaoEsperada) return false;
      await _gravar(tokens);
      return true;
    });
  }

  Future<TokensArmazenados?> lerTokens() => _serializar(_ler);

  Future<TokensArmazenados?> _ler() async {
    final gravados = await _secureStorage.read(key: _sessaoKey);
    if (gravados != null) {
      final dados = jsonDecode(gravados) as Map<String, dynamic>;
      return _validar(dados['accessToken'], dados['refreshToken']);
    }

    // Read the legacy keys when an installation is updated.
    final access = await _secureStorage.read(key: _accessTokenKey);
    final refresh = await _secureStorage.read(key: _refreshTokenKey);
    return _validar(access, refresh);
  }

  TokensArmazenados? _validar(Object? access, Object? refresh) {
    if (access is! String ||
        refresh is! String ||
        access.trim().isEmpty ||
        refresh.trim().isEmpty) {
      return null;
    }
    return TokensArmazenados(accessToken: access, refreshToken: refresh);
  }

  Future<TokensArmazenados?> encerrarSessaoLocal() {
    return _serializar(() async {
      TokensArmazenados? tokens;
      try {
        tokens = await _ler();
      } on FormatException {
        // Even malformed credentials must be removable.
      } on TypeError {
        // Even malformed credentials must be removable.
      }
      await _remover();
      return tokens;
    });
  }

  Future<bool> removerTokens({int? versaoEsperada}) {
    return _serializar(() async {
      if (versaoEsperada != null && _versao != versaoEsperada) return false;
      await _remover();
      return true;
    });
  }

  Future<void> _remover() async {
    _versao++;
    // Delete legacy keys first so a logout cannot restore an old session.
    await _secureStorage.delete(key: _accessTokenKey);
    await _secureStorage.delete(key: _refreshTokenKey);
    await _secureStorage.delete(key: _sessaoKey);
  }
}
