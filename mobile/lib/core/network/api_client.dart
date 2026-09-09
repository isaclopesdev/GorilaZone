import 'package:dio/dio.dart';
import 'package:gorilazone_app/core/config/api_config.dart';

class ApiClient {
  ApiClient({Dio? dio})
    : dio =
          dio ??
          Dio(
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

  final Dio dio;
}
