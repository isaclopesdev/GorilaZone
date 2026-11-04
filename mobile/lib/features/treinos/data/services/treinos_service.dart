import 'package:dio/dio.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/features/treinos/data/models/execucao_treino_model.dart';
import 'package:gorilazone_app/features/treinos/data/models/treino_model.dart';

class TreinosService {
  TreinosService(this._apiClient);

  final ApiClient _apiClient;

  Future<List<TreinoModel>> listarTreinosHoje() {
    return _executar(() async {
      final response = await _apiClient.dio.get<Map<String, dynamic>>(
        '/treinos/hoje',
      );

      final dados = _obterDados(response.data);
      final itens = _obterLista(dados['treinos'], 'treinos');

      return itens
          .map(TreinoModel.fromJson)
          .toList(growable: false);
    });
  }

  Future<List<TreinoModel>> listarMeusTreinos() {
    return _executar(() async {
      final response = await _apiClient.dio.get<Map<String, dynamic>>(
        '/treinos/meus',
      );

      final dados = _obterDados(response.data);
      final itens = _obterLista(dados['treinos'], 'treinos');

      return itens
          .map(TreinoModel.fromJson)
          .toList(growable: false);
    });
  }

  Future<ExecucaoTreinoModel?> buscarExecucaoEmAndamento() {
    return _executar(() async {
      final response = await _apiClient.dio.get<Map<String, dynamic>>(
        '/treinos/execucoes/em-andamento',
      );

      final dados = _obterDados(response.data);
      final execucaoJson = dados['execucao'];

      if (execucaoJson == null) {
        return null;
      }

      return ExecucaoTreinoModel.fromJson(
        _converterMapa(execucaoJson, 'execucao'),
      );
    });
  }

  Future<ExecucaoTreinoModel> iniciarExecucao(String treinoId) {
    return _executar(() async {
      final response = await _apiClient.dio.post<Map<String, dynamic>>(
        '/treinos/$treinoId/execucoes',
      );

      return _lerExecucao(response.data);
    });
  }

  Future<ExecucaoTreinoModel> atualizarProgresso({
    required String execucaoId,
    required Map<String, dynamic> exercicio,
  }) {
    return _executar(() async {
      final response = await _apiClient.dio.patch<Map<String, dynamic>>(
        '/treinos/execucoes/$execucaoId/progresso',
        data: {
          'exercicios': [exercicio],
        },
      );

      return _lerExecucao(response.data);
    });
  }

  Future<ExecucaoTreinoModel> finalizarExecucao({
    required String execucaoId,
    required List<Map<String, dynamic>> exercicios,
    String? observacoes,
  }) {
    return _executar(() async {
      final observacoesTratadas = observacoes?.trim();
      final response = await _apiClient.dio.patch<Map<String, dynamic>>(
        '/treinos/execucoes/$execucaoId/finalizar',
        data: {
          'exercicios': exercicios,
          if (observacoesTratadas != null &&
              observacoesTratadas.isNotEmpty)
            'observacoes': observacoesTratadas,
        },
      );

      return _lerExecucao(response.data);
    });
  }

  Future<ExecucaoTreinoModel> cancelarExecucao({
    required String execucaoId,
    String? motivo,
  }) {
    return _executar(() async {
      final motivoTratado = motivo?.trim();
      final response = await _apiClient.dio.patch<Map<String, dynamic>>(
        '/treinos/execucoes/$execucaoId/cancelar',
        data: {
          if (motivoTratado != null && motivoTratado.isNotEmpty)
            'motivo': motivoTratado,
        },
      );

      return _lerExecucao(response.data);
    });
  }

  Future<List<ExecucaoTreinoModel>> listarHistorico() {
    return _executar(() async {
      final response = await _apiClient.dio.get<Map<String, dynamic>>(
        '/treinos/meu-historico',
      );

      final dados = _obterDados(response.data);
      final itens = _obterLista(dados['execucoes'], 'execucoes');

      return itens
          .map(ExecucaoTreinoModel.fromJson)
          .toList(growable: false);
    });
  }

  ExecucaoTreinoModel _lerExecucao(Map<String, dynamic>? resposta) {
    final dados = _obterDados(resposta);
    final execucao = dados['execucao'];

    if (execucao == null) {
      throw const FormatException(
        'O servidor não retornou a execução do treino.',
      );
    }

    return ExecucaoTreinoModel.fromJson(
      _converterMapa(execucao, 'execucao'),
    );
  }

  Map<String, dynamic> _obterDados(Map<String, dynamic>? resposta) {
    if (resposta == null) {
      throw const FormatException('O servidor retornou uma resposta vazia.');
    }

    return _converterMapa(resposta['data'], 'data');
  }

  Map<String, dynamic> _converterMapa(Object? valor, String campo) {
    if (valor is Map<String, dynamic>) {
      return valor;
    }

    if (valor is Map) {
      return Map<String, dynamic>.from(valor);
    }

    throw FormatException('O campo $campo possui um formato inválido.');
  }

  List<Map<String, dynamic>> _obterLista(Object? valor, String campo) {
    if (valor is! List) {
      throw FormatException('A lista $campo não foi retornada pelo servidor.');
    }

    final itens = <Map<String, dynamic>>[];

    for (final item in valor) {
      itens.add(_converterMapa(item, campo));
    }

    return itens;
  }

  Future<T> _executar<T>(Future<T> Function() operacao) async {
    try {
      return await operacao();
    } on DioException catch (error) {
      throw ApiException.fromDio(error);
    } on FormatException {
      throw const ApiException(
        code: 'INVALID_RESPONSE',
        message: 'O servidor retornou dados inválidos para os treinos.',
      );
    } on TypeError {
      throw const ApiException(
        code: 'INVALID_RESPONSE',
        message: 'O servidor retornou dados incompletos para os treinos.',
      );
    }
  }
}
