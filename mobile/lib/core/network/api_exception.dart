import 'package:dio/dio.dart';

class ApiException implements Exception {
  const ApiException({
    required this.code,
    required this.message,
    this.statusCode,
    this.details = const [],
  });

  final String code;
  final String message;
  final int? statusCode;
  final List<Map<String, dynamic>> details;

  factory ApiException.fromDio(DioException exception) {
    final responseData = exception.response?.data;

    if (responseData is Map) {
      final errorData = responseData['error'];

      if (errorData is Map) {
        final code = errorData['code'];
        final message = errorData['message'];
        final details = errorData['details'];

        if (code is String && message is String) {
          return ApiException(
            code: code,
            message: message,
            statusCode: exception.response?.statusCode,
            details: details is List
                ? details.whereType<Map<String, dynamic>>().toList(
                    growable: false,
                  )
                : const [],
          );
        }
      }
    }

    switch (exception.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
      case DioExceptionType.transformTimeout:
        return const ApiException(
          code: 'CONNECTION_TIMEOUT',
          message: 'A conexão com o servidor demorou demais. Tente novamente.',
        );

      case DioExceptionType.connectionError:
        return const ApiException(
          code: 'CONNECTION_ERROR',
          message: 'Não foi possível conectar ao servidor GorilaZone.',
        );

      case DioExceptionType.cancel:
        return const ApiException(
          code: 'REQUEST_CANCELLED',
          message: 'A operação foi cancelada.',
        );

      case DioExceptionType.badCertificate:
        return const ApiException(
          code: 'BAD_CERTIFICATE',
          message: 'Não foi possível validar a segurança da conexão.',
        );

      case DioExceptionType.badResponse:
      case DioExceptionType.unknown:
        return ApiException(
          code: 'UNEXPECTED_ERROR',
          message: 'Não foi possível concluir a operação.',
          statusCode: exception.response?.statusCode,
        );
    }
  }

  @override
  String toString() => message;
}
