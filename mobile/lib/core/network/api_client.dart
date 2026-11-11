import 'package:dio/dio.dart';
import 'package:gorilazone_app/core/config/api_config.dart';
import 'package:gorilazone_app/core/network/auth_interceptor.dart';
import 'package:gorilazone_app/core/storage/token_storage.dart';

class ApiClient {
  ApiClient({
    Dio? dio,
    Dio? dioRenovacao,
    TokenStorage? tokenStorage,
    void Function()? onSessaoExpirada,
  }) : dio = dio ?? _criarDioBase() {
    final armazenamentoTokens = tokenStorage ?? TokenStorage();
    final clienteRenovacao = dioRenovacao ?? _criarDioBase();

    this.dio.interceptors.add(
      AuthInterceptor(
        dioRenovacao: clienteRenovacao,
        tokenStorage: armazenamentoTokens,
        onSessaoExpirada: onSessaoExpirada,
      ),
    );
  }

  final Dio dio;

  static Dio _criarDioBase() {
    return Dio(
      BaseOptions(
        baseUrl: ApiConfig.baseUrl,
        connectTimeout: ApiConfig.connectTimeout,
        sendTimeout: ApiConfig.sendTimeout,
        receiveTimeout: ApiConfig.receiveTimeout,
        contentType: Headers.jsonContentType,
        responseType: ResponseType.json,
        headers: const {Headers.acceptHeader: Headers.jsonContentType},
      ),
    );
  }
}
