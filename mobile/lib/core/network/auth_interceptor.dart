import 'package:dio/dio.dart';
import 'package:gorilazone_app/core/storage/token_storage.dart';

class AuthInterceptor extends Interceptor {
  AuthInterceptor({
    required this.dioRenovacao,
    required this.tokenStorage,
    this.onSessaoExpirada,
  });

  static const _versaoKey = 'gorilazone.auth.versao';
  static const _rotasPublicas = {
    '/auth/login',
    '/auth/refresh',
    '/auth/logout',
    '/auth/cadastro-academia',
    '/public/alunos/ativar',
    '/conta/recuperacao',
    '/conta/recuperacao/confirmar',
    '/health',
  };
  static const _errosDeVinculo = {
    'VINCULO_NAO_ATIVO',
    'PAPEL_DESATUALIZADO',
    'USUARIO_NAO_ATIVO',
  };

  final Dio dioRenovacao;
  final TokenStorage tokenStorage;
  final void Function()? onSessaoExpirada;
  Future<TokensArmazenados?>? _renovacao;
  int? _versaoRenovando;

  @override
  void onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    if (_rotasPublicas.contains(options.path)) {
      handler.next(options);
      return;
    }
    final versao = tokenStorage.versao;
    options.extra[_versaoKey] = versao;
    try {
      final tokens = await tokenStorage.lerTokens();
      if (tokenStorage.versao != versao) {
        handler.reject(_sessaoAlterada(options));
        return;
      }
      if (tokens != null) {
        options.headers['Authorization'] = 'Bearer ${tokens.accessToken}';
      }
      handler.next(options);
    } catch (_) {
      handler.reject(
        DioException(
          requestOptions: options,
          message: 'Não foi possível acessar a sessão armazenada.',
        ),
      );
    }
  }

  @override
  void onResponse(
    Response<dynamic> response,
    ResponseInterceptorHandler handler,
  ) {
    final versao = response.requestOptions.extra[_versaoKey];
    if (versao != null && versao != tokenStorage.versao) {
      handler.reject(_sessaoAlterada(response.requestOptions));
      return;
    }
    handler.next(response);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    final options = err.requestOptions;
    final versao = options.extra[_versaoKey];
    if (versao is! int) {
      handler.next(err);
      return;
    }
    if (versao != tokenStorage.versao) {
      handler.next(_sessaoAlterada(options));
      return;
    }

    if (err.response?.statusCode == 403 && _vinculoInvalidado(err)) {
      await _expirarSessao(versao);
      handler.next(err);
      return;
    }

    if (err.response?.statusCode != 401 ||
        options.cancelToken?.isCancelled == true) {
      handler.next(err);
      return;
    }

    try {
      final atuais = await tokenStorage.lerTokens();
      if (atuais == null || versao != tokenStorage.versao) {
        handler.next(err);
        return;
      }

      final tokenAtual = 'Bearer ${atuais.accessToken}';
      final tokens = options.headers['Authorization'] == tokenAtual
          ? await _renovarUmaVez(atuais, versao)
          : atuais;
      if (tokens == null || versao != tokenStorage.versao) {
        handler.next(_sessaoAlterada(options));
        return;
      }

      // A separate client retries once. A second 401 cannot re-enter renewal.
      final repeticao = options.copyWith(
        headers: {
          ...options.headers,
          'Authorization': 'Bearer ${tokens.accessToken}',
        },
      );
      final response = await dioRenovacao.fetch<dynamic>(repeticao);
      if (versao != tokenStorage.versao) {
        handler.next(_sessaoAlterada(options));
        return;
      }
      handler.resolve(response);
    } on DioException catch (falha) {
      final status = falha.response?.statusCode;
      if (status == 401 ||
          (falha.requestOptions.path == '/auth/refresh' &&
              (status == 400 || status == 403)) ||
          (status == 403 && _vinculoInvalidado(falha))) {
        await _expirarSessao(versao);
      }
      // Preserve the session if refreshing failed because the server is offline.
      handler.next(falha);
    } catch (_) {
      handler.next(
        DioException(
          requestOptions: options,
          message: 'Não foi possível renovar sua sessão.',
        ),
      );
    }
  }

  Future<TokensArmazenados?> _renovarUmaVez(
    TokensArmazenados tokens,
    int versao,
  ) async {
    final pendente = _renovacao;
    if (pendente != null && _versaoRenovando == versao) return pendente;
    final atual = _renovar(tokens, versao);
    _renovacao = atual;
    _versaoRenovando = versao;
    try {
      return await atual;
    } finally {
      if (identical(_renovacao, atual)) {
        _renovacao = null;
        _versaoRenovando = null;
      }
    }
  }

  Future<TokensArmazenados?> _renovar(
    TokensArmazenados tokens,
    int versao,
  ) async {
    final atuais = await tokenStorage.lerTokens();
    if (atuais == null || versao != tokenStorage.versao) return null;
    if (atuais.refreshToken != tokens.refreshToken) return atuais;

    final response = await dioRenovacao.post<Map<String, dynamic>>(
      '/auth/refresh',
      data: {'cliente': 'MOBILE', 'refreshToken': tokens.refreshToken},
    );
    final data = response.data?['data'];
    if (data is! Map<String, dynamic>) throw const FormatException();
    final access = data['accessToken'];
    final refresh = data['refreshToken'];
    if (access is! String ||
        refresh is! String ||
        access.isEmpty ||
        refresh.isEmpty) {
      throw const FormatException();
    }
    final novos = TokensArmazenados(accessToken: access, refreshToken: refresh);
    return await tokenStorage.salvarRenovacao(novos, versao) ? novos : null;
  }

  bool _vinculoInvalidado(DioException error) {
    final response = error.response?.data;
    final detalhe = response is Map ? response['error'] : null;
    return detalhe is Map && _errosDeVinculo.contains(detalhe['code']);
  }

  Future<void> _expirarSessao(int versao) async {
    try {
      if (await tokenStorage.removerTokens(versaoEsperada: versao)) {
        onSessaoExpirada?.call();
      }
    } catch (_) {
      // Do not replace the server error with a storage failure.
    }
  }

  DioException _sessaoAlterada(RequestOptions options) {
    return DioException(
      requestOptions: options,
      type: DioExceptionType.cancel,
      message: 'A sessão mudou durante a solicitação.',
    );
  }
}
