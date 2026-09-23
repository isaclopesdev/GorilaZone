import 'package:dio/dio.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/core/storage/token_storage.dart';
import 'package:gorilazone_app/features/auth/data/models/login_response_model.dart';
import 'package:gorilazone_app/features/auth/data/models/sessao_atual_model.dart';

class AuthService {
  AuthService(this._apiClient, this._tokenStorage);

  final ApiClient _apiClient;
  final TokenStorage _tokenStorage;

  Future<LoginResponseModel> realizarLogin({
    required String email,
    required String senha,
  }) async {
    try {
      final response = await _apiClient.dio.post<Map<String, dynamic>>(
        '/auth/login',
        data: {
          'email': email.trim().toLowerCase(),
          'senha': senha,
          'cliente': 'MOBILE',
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

  Future<void> encerrarSessao() async {
    late final String? refreshToken;

    try {
      refreshToken = await _tokenStorage.lerRefreshToken();
    } catch (_) {
      throw const ApiException(
        code: 'TOKEN_STORAGE_ERROR',
        message: 'Não foi possível acessar sua sessão armazenada.',
      );
    }

    if (refreshToken == null || refreshToken.trim().isEmpty) {
      await _removerTokensAposLogout();
      return;
    }

    try {
      await _apiClient.dio.post<Map<String, dynamic>>(
        '/auth/logout',
        data: {'cliente': 'MOBILE', 'refreshToken': refreshToken},
      );
    } on DioException catch (error) {
      final statusCode = error.response?.statusCode;

      if (statusCode != 400 && statusCode != 401 && statusCode != 403) {
        throw ApiException.fromDio(error);
      }
    }

    await _removerTokensAposLogout();
  }

  Future<SessaoAtualModel?> restaurarSessao() async {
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
        await _removerTokensSemFalhar();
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

  Future<void> _removerTokensAposLogout() async {
    try {
      await _tokenStorage.removerTokens();
    } catch (_) {
      throw const ApiException(
        code: 'TOKEN_STORAGE_ERROR',
        message: 'Não foi possível finalizar a sessão neste dispositivo.',
      );
    }
  }

  Future<void> _removerTokensSemFalhar() async {
    try {
      await _tokenStorage.removerTokens();
    } catch (_) {
      // Um erro na limpeza não deve esconder o erro original.
    }
  }
}
