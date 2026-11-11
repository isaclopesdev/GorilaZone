import 'package:dio/dio.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/core/storage/token_storage.dart';
import 'package:gorilazone_app/features/auth/data/models/login_response_model.dart';
import 'package:gorilazone_app/features/auth/data/models/sessao_atual_model.dart';

class SegurancaConta {
  const SegurancaConta({
    required this.email,
    required this.emailVerificado,
    required this.emailDisponivel,
  });

  final String email;
  final bool emailVerificado;
  final bool emailDisponivel;
}

class AuthService {
  AuthService(this._apiClient, this._tokenStorage);

  final ApiClient _apiClient;
  final TokenStorage _tokenStorage;

  Future<LoginResponseModel> realizarLogin({
    required String email,
    required String senha,
    String? academiaSlug,
  }) async {
    try {
      final response = await _apiClient.dio.post<Map<String, dynamic>>(
        '/auth/login',
        data: {
          'email': email.trim().toLowerCase(),
          'senha': senha,
          'cliente': 'MOBILE',
          'academiaSlug': ?academiaSlug,
        },
      );

      final responseData = response.data;

      if (responseData == null) {
        throw const ApiException(
          code: 'EMPTY_RESPONSE',
          message: 'O servidor retornou uma resposta vazia.',
        );
      }

      final resultado = LoginResponseModel.fromJson(responseData);

      try {
        await _tokenStorage.salvarTokens(
          accessToken: resultado.accessToken,
          refreshToken: resultado.refreshToken,
        );
      } catch (_) {
        await _removerTokensSemFalhar();

        throw const ApiException(
          code: 'TOKEN_STORAGE_ERROR',
          message: 'Não foi possível armazenar sua sessão com segurança.',
        );
      }

      return resultado;
    } on DioException catch (error) {
      throw ApiException.fromDio(error);
    } on FormatException {
      throw const ApiException(
        code: 'INVALID_RESPONSE',
        message: 'O servidor retornou dados inválidos.',
      );
    } on TypeError {
      throw const ApiException(
        code: 'INVALID_RESPONSE',
        message: 'O servidor retornou dados incompletos.',
      );
    }
  }

  Future<void> ativarAcesso({required String codigo, String? senha}) async {
    try {
      final resposta = await _apiClient.dio.post<Map<String, dynamic>>(
        '/public/alunos/ativar',
        data: {'codigo': codigo, 'senha': ?senha},
      );
      final dados = resposta.data?['data'];
      if (dados is! Map || dados['contaAtivada'] != true) {
        throw const ApiException(
          code: 'INVALID_RESPONSE',
          message: 'A API não confirmou a ativação. Consulte sua academia.',
        );
      }
    } on DioException catch (error) {
      throw ApiException.fromDio(error);
    }
  }

  Future<SegurancaConta> consultarSeguranca() async {
    try {
      final resposta = await _apiClient.dio.get<Map<String, dynamic>>(
        '/conta/seguranca',
      );
      final dados = resposta.data?['data'];
      if (dados is! Map || dados['email'] is! String) {
        throw const ApiException(
          code: 'INVALID_RESPONSE',
          message: 'Não foi possível consultar a segurança da conta.',
        );
      }
      return SegurancaConta(
        email: dados['email'] as String,
        emailVerificado: dados['emailVerificadoEm'] != null,
        emailDisponivel: dados['emailDisponivel'] == true,
      );
    } on DioException catch (erro) {
      throw ApiException.fromDio(erro);
    }
  }

  Future<void> solicitarVerificacao() => _enviar('/conta/email/solicitar');

  Future<void> confirmarEmail(String codigo) =>
      _enviar('/conta/email/confirmar', {'codigo': codigo});

  Future<void> solicitarRecuperacao(String email) =>
      _enviar('/conta/recuperacao', {'email': email.trim().toLowerCase()});

  Future<void> confirmarRecuperacao({
    required String email,
    required String codigo,
    required String novaSenha,
  }) => _enviar('/conta/recuperacao/confirmar', {
    'email': email.trim().toLowerCase(),
    'codigo': codigo,
    'novaSenha': novaSenha,
  });

  Future<void> alterarSenha(String senhaAtual, String novaSenha) async {
    try {
      await _apiClient.dio.patch<void>(
        '/conta/senha',
        data: {'senhaAtual': senhaAtual, 'novaSenha': novaSenha},
      );
    } on DioException catch (erro) {
      throw ApiException.fromDio(erro);
    }
  }

  Future<void> _enviar(String rota, [Map<String, dynamic>? dados]) async {
    try {
      await _apiClient.dio.post<void>(rota, data: dados);
    } on DioException catch (erro) {
      throw ApiException.fromDio(erro);
    }
  }

  Future<void> encerrarSessao({void Function()? aposLimpezaLocal}) async {
    final tokens = await _removerTokensAposLogout();
    aposLimpezaLocal?.call();
    if (tokens == null) return;
    try {
      await _apiClient.dio.post<Map<String, dynamic>>(
        '/auth/logout',
        data: {'cliente': 'MOBILE', 'refreshToken': tokens.refreshToken},
      );
    } on DioException {
      // Local credentials were already removed, including when offline.
    }
  }

  Future<SessaoAtualModel?> restaurarSessao() async {
    final versao = _tokenStorage.versao;
    try {
      final tokens = await _tokenStorage.lerTokens();

      if (tokens == null) {
        return null;
      }
    } catch (_) {
      throw const ApiException(
        code: 'TOKEN_STORAGE_ERROR',
        message: 'Não foi possível consultar sua sessão armazenada.',
      );
    }

    try {
      return await _consultarSessaoAtual();
    } on DioException catch (error) {
      if (error.response?.statusCode == 401) {
        await _removerTokensSemFalhar(versaoEsperada: versao);
        return null;
      }

      throw ApiException.fromDio(error);
    } on FormatException {
      throw const ApiException(
        code: 'INVALID_RESPONSE',
        message: 'O servidor retornou uma sessão inválida.',
      );
    } on TypeError {
      throw const ApiException(
        code: 'INVALID_RESPONSE',
        message: 'O servidor retornou uma sessão incompleta.',
      );
    }
  }

  Future<SessaoAtualModel> _consultarSessaoAtual() async {
    final response = await _apiClient.dio.get<Map<String, dynamic>>('/auth/me');

    final responseData = response.data;

    if (responseData == null) {
      throw const FormatException('Resposta da sessão vazia.');
    }

    return SessaoAtualModel.fromJson(responseData);
  }

  Future<TokensArmazenados?> _removerTokensAposLogout() async {
    try {
      return await _tokenStorage.encerrarSessaoLocal();
    } catch (_) {
      throw const ApiException(
        code: 'TOKEN_STORAGE_ERROR',
        message: 'Não foi possível finalizar a sessão neste dispositivo.',
      );
    }
  }

  Future<void> _removerTokensSemFalhar({int? versaoEsperada}) async {
    try {
      await _tokenStorage.removerTokens(versaoEsperada: versaoEsperada);
    } catch (_) {
      // Um erro na limpeza não deve esconder o erro original.
    }
  }
}
