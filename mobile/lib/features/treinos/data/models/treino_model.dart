class TreinoModel {
  const TreinoModel({
    required this.id,
    required this.nome,
    required this.objetivo,
    required this.descricao,
    required this.diasSemana,
    required this.exercicios,
  });

  final String id;
  final String nome;
  final String? objetivo;
  final String? descricao;
  final List<String> diasSemana;
  final List<ExercicioTreinoModel> exercicios;

  factory TreinoModel.fromJson(Map<String, dynamic> json) {
    final exerciciosJson = json['exercicios'];
    final diasJson = json['diasSemana'];

    return TreinoModel(
      id: json['id']?.toString() ?? '',
      nome: json['nome']?.toString() ?? 'Treino',
      objetivo: json['objetivo']?.toString(),
      descricao: json['descricao']?.toString(),
      diasSemana: diasJson is List
          ? diasJson.whereType<String>().toList(growable: false)
          : const [],
      exercicios: exerciciosJson is List
          ? exerciciosJson
                .whereType<Map>()
                .map(
                  (item) => ExercicioTreinoModel.fromJson(
                    Map<String, dynamic>.from(item),
                  ),
                )
                .toList(growable: false)
          : const [],
    );
  }
}

class ExercicioTreinoModel {
  const ExercicioTreinoModel({
    required this.id,
    required this.ordem,
    required this.nome,
    required this.grupoMuscular,
    required this.series,
    required this.repeticoes,
    required this.cargaKg,
    required this.descansoSegundos,
    required this.observacoes,
  });

  final String id;
  final int ordem;
  final String nome;
  final String? grupoMuscular;
  final int series;
  final String repeticoes;
  final double? cargaKg;
  final int? descansoSegundos;
  final String? observacoes;

  factory ExercicioTreinoModel.fromJson(Map<String, dynamic> json) {
    final carga = json['cargaKg'];
    final descanso = json['descansoSegundos'];
    final ordem = json['ordem'];
    final series = json['series'];

    return ExercicioTreinoModel(
      id: json['id']?.toString() ?? '',
      ordem: ordem is num ? ordem.toInt() : 0,
      nome: json['nome']?.toString() ?? 'Exercício',
      grupoMuscular: json['grupoMuscular']?.toString(),
      series: series is num ? series.toInt() : 0,
      repeticoes: json['repeticoes']?.toString() ?? '-',
      cargaKg: carga is num
          ? carga.toDouble()
          : double.tryParse(carga?.toString() ?? ''),
      descansoSegundos: descanso is num ? descanso.toInt() : null,
      observacoes: json['observacoes']?.toString(),
    );
  }
}
