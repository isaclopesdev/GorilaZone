import 'package:dio/dio.dart';
import 'package:gorilazone_app/core/storage/token_storage.dart';

class AuthInterceptor extends QueuedInterceptor {
  AuthInterceptor({
    required Dio dio,
    required Dio dioRenovacao,
    required TokenStorage tokenStorage,
  }) : this._(dio, dioRenovacao, tokenStorage);

  AuthInterceptor._(this._dio, this._dioRenovacao, this._tokenStorage);
  static const String _requisicaoRepetidaKey =
      'gorilazone.auth.requisicao_repetida';

  static const Set<String> _rotasPublicas = {
    '/auth/login',
    '/auth/refresh',
    '/auth/logout',
    '/auth/cadastro-academia',
    '/health',
  };

  final Dio _dio;
  final Dio _dioRenovacao;
  final TokenStorage _tokenStorage;

  @override
  void onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (_ehRotaPublica(options.path)) {
      handler.next(options);
      return;
    }

    try {
      final accessToken = await _tokenStorage.lerAccessToken();

      if (accessToken != null && accessToken.trim().isNotEmpty) {
        options.headers['Authorization'] = 'Bearer $accessToken';
      }

      handler.next(options);
    } catch (error) {
      handler.reject(
        DioException(
          requestOptions: options,
          type: DioExceptionType.unknown,
          error: error,
          message: 'Não foi possível acessar a sessão armazenada.',
        ),
      );
    }
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    final requestOptions = err.requestOptions;

    if (err.response?.statusCode != 401 ||
        _ehRotaPublica(requestOptions.path) ||
        requestOptions.extra[_requisicaoRepetidaKey] == true) {
      handler.next(err);
      return;
    }

    try {
      final tokens = await _tokenStorage.lerTokens();

      if (tokens == null) {
        handler.next(err);
        return;
      }

      final tokenUsadoNaRequisicao = _extrairBearerToken(
        requestOptions.headers['Authorization'],
      );

      if (tokenUsadoNaRequisicao != null &&
          tokenUsadoNaRequisicao != tokens.accessToken) {
        await _repetirRequisicao(
          requestOptions: requestOptions,
          accessToken: tokens.accessToken,
          handler: handler,
        );
        return;
      }

      final novosTokens = await _renovarTokens(tokens.refreshToken);

      await _tokenStorage.salvarTokens(
        accessToken: novosTokens.accessToken,
        refreshToken: novosTokens.refreshToken,
      );

      await _repetirRequisicao(
        requestOptions: requestOptions,
        accessToken: novosTokens.accessToken,
        handler: handler,
      );
    } on DioException catch (erroRenovacao) {
      final statusCode = erroRenovacao.response?.statusCode;

      if (statusCode == 400 || statusCode == 401 || statusCode == 403) {
        await _removerTokensSemFalhar();
      }

      handler.next(err);
    } catch (_) {
      handler.next(err);
    }
  }

  Future<TokensArmazenados> _renovarTokens(String refreshToken) async {
    final response = await _dioRenovacao.post<Map<String, dynamic>>(
      '/auth/refresh',
      data: {'cliente': 'MOBILE', 'refreshToken': refreshToken},
    );

    final corpo = response.data;
    final data = corpo?['data'];

    if (data is! Map<String, dynamic>) {
      throw const FormatException('Resposta inválida ao renovar a sessão.');
    }

    final novoAccessToken = data['accessToken'];
    final novoRefreshToken = data['refreshToken'];

    if (novoAccessToken is! String ||
        novoAccessToken.trim().isEmpty ||
        novoRefreshToken is! String ||
        novoRefreshToken.trim().isEmpty) {
      throw const FormatException('Tokens inválidos ao renovar a sessão.');
    }

    return TokensArmazenados(
      accessToken: novoAccessToken,
      refreshToken: novoRefreshToken,
    );
  }

  Future<void> _repetirRequisicao({
    required RequestOptions requestOptions,
    required String accessToken,
    required ErrorInterceptorHandler handler,
  }) async {
    requestOptions.headers['Authorization'] = 'Bearer $accessToken';
    requestOptions.extra[_requisicaoRepetidaKey] = true;

    try {
      final response = await _dio.fetch<dynamic>(requestOptions);
      handler.resolve(response);
    } on DioException catch (novoErro) {
      handler.next(novoErro);
    }
  }

  String? _extrairBearerToken(Object? authorizationHeader) {
    if (authorizationHeader is! String) {
      return null;
    }

    const prefixo = 'Bearer ';

    if (!authorizationHeader.startsWith(prefixo)) {
      return null;
    }

    final token = authorizationHeader.substring(prefixo.length).trim();

    return token.isEmpty ? null : token;
  }

  bool _ehRotaPublica(String path) {
    return _rotasPublicas.contains(path);
  }

  Future<void> _removerTokensSemFalhar() async {
    try {
      await _tokenStorage.removerTokens();
    } catch (_) {}
  }
}
