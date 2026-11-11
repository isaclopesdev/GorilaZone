import 'treino_model.dart';

class ExecucaoTreinoModel {
  const ExecucaoTreinoModel({
    required this.id,
    required this.status,
    required this.iniciadoEm,
    required this.finalizadoEm,
    required this.observacoes,
    required this.treino,
    required this.exercicios,
  });

  final String id;
  final String status;
  final DateTime? iniciadoEm;
  final DateTime? finalizadoEm;
  final String? observacoes;
  final TreinoResumoModel? treino;
  final List<ExecucaoExercicioModel> exercicios;

  int get exerciciosConcluidos =>
      exercicios.where((item) => item.concluido).length;

  factory ExecucaoTreinoModel.fromJson(Map<String, dynamic> json) {
    final treinoJson = json['treino'];
    final exerciciosJson = json['exercicios'];

    return ExecucaoTreinoModel(
      id: json['id']?.toString() ?? '',
      status: json['status']?.toString() ?? '',
      iniciadoEm: DateTime.tryParse(json['iniciadoEm']?.toString() ?? ''),
      finalizadoEm: DateTime.tryParse(json['finalizadoEm']?.toString() ?? ''),
      observacoes: json['observacoes']?.toString(),
      treino: treinoJson is Map
          ? TreinoResumoModel.fromJson(Map<String, dynamic>.from(treinoJson))
          : null,
      exercicios: exerciciosJson is List
          ? exerciciosJson
                .whereType<Map>()
                .map(
                  (item) => ExecucaoExercicioModel.fromJson(
                    Map<String, dynamic>.from(item),
                  ),
                )
                .toList(growable: false)
          : const [],
    );
  }
}

class TreinoResumoModel {
  const TreinoResumoModel({
    required this.id,
    required this.nome,
    required this.objetivo,
    required this.diasSemana,
  });

  final String id;
  final String nome;
  final String? objetivo;
  final List<String> diasSemana;

  factory TreinoResumoModel.fromJson(Map<String, dynamic> json) {
    final diasJson = json['diasSemana'];

    return TreinoResumoModel(
      id: json['id']?.toString() ?? '',
      nome: json['nome']?.toString() ?? 'Treino',
      objetivo: json['objetivo']?.toString(),
      diasSemana: diasJson is List
          ? diasJson.whereType<String>().toList(growable: false)
          : const [],
    );
  }
}

class ExecucaoExercicioModel {
  const ExecucaoExercicioModel({
    required this.id,
    required this.treinoExercicioId,
    required this.concluido,
    required this.seriesRealizadas,
    required this.repeticoesRealizadas,
    required this.cargaKg,
    required this.observacoes,
    required this.exercicio,
  });

  final String id;
  final String treinoExercicioId;
  final bool concluido;
  final int? seriesRealizadas;
  final String? repeticoesRealizadas;
  final double? cargaKg;
  final String? observacoes;
  final ExercicioTreinoModel exercicio;

  factory ExecucaoExercicioModel.fromJson(Map<String, dynamic> json) {
    final exercicioJson = json['treinoExercicio'];

    if (exercicioJson is! Map) {
      throw const FormatException(
        'O servidor não retornou os dados do exercício da execução.',
      );
    }

    final series = json['seriesRealizadas'];
    final carga = json['cargaKg'];

    final exercicio = ExercicioTreinoModel.fromJson(
      Map<String, dynamic>.from(exercicioJson),
    );

    return ExecucaoExercicioModel(
      id: json['id']?.toString() ?? '',
      treinoExercicioId: exercicio.id,
      concluido: json['concluido'] == true,
      seriesRealizadas: series is num ? series.toInt() : null,
      repeticoesRealizadas: json['repeticoesRealizadas']?.toString(),
      cargaKg: carga is num
          ? carga.toDouble()
          : double.tryParse(carga?.toString() ?? ''),
      observacoes: json['observacoes']?.toString(),
      exercicio: exercicio,
    );
  }
}
