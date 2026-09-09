import 'package:dio/dio.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/core/storage/token_storage.dart';
import 'package:gorilazone_app/features/auth/data/models/login_response_model.dart';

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
        try {
          await _tokenStorage.removerTokens();
        } catch (_) {}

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
}
