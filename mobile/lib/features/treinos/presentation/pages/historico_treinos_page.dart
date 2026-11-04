import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/features/treinos/data/models/execucao_treino_model.dart';
import 'package:gorilazone_app/features/treinos/data/services/treinos_service.dart';

class HistoricoTreinosPage extends StatefulWidget {
  const HistoricoTreinosPage({
    required this.service,
    super.key,
  });

  final TreinosService service;

  @override
  State<HistoricoTreinosPage> createState() => _HistoricoTreinosPageState();
}

class _HistoricoTreinosPageState extends State<HistoricoTreinosPage> {
  late Future<List<ExecucaoTreinoModel>> _consulta;

  @override
  void initState() {
    super.initState();
    _consulta = widget.service.listarHistorico();
  }

  void _recarregar() {
    setState(() {
      _consulta = widget.service.listarHistorico();
    });
  }

  String _formatarData(DateTime? data) {
    if (data == null) return 'Data não disponível';

    final local = data.toLocal();
    final dia = local.day.toString().padLeft(2, '0');
    final mes = local.month.toString().padLeft(2, '0');
    final hora = local.hour.toString().padLeft(2, '0');
    final minuto = local.minute.toString().padLeft(2, '0');

    return '$dia/$mes/${local.year} às $hora:$minuto';
  }

  String _formatarDuracao(ExecucaoTreinoModel execucao) {
    final inicio = execucao.iniciadoEm;
    final fim = execucao.finalizadoEm;

    if (inicio == null || fim == null || fim.isBefore(inicio)) {
      return 'Duração indisponível';
    }

    final minutos = fim.difference(inicio).inMinutes;
    final horas = minutos ~/ 60;
    final minutosRestantes = minutos % 60;

    if (horas > 0) {
      return '$horas h $minutosRestantes min';
    }

    return '$minutos min';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Histórico de treinos'),
        actions: [
          IconButton(
            onPressed: _recarregar,
            tooltip: 'Atualizar histórico',
            icon: const Icon(Icons.refresh_rounded),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SafeArea(
        child: FutureBuilder<List<ExecucaoTreinoModel>>(
          future: _consulta,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const Center(
                child: CircularProgressIndicator(color: AppColors.primary),
              );
            }

            if (snapshot.hasError) {
              final mensagem = snapshot.error is ApiException
                  ? (snapshot.error as ApiException).message
                  : 'Não foi possível carregar seu histórico.';

              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(28),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(
                        Icons.cloud_off_rounded,
                        color: AppColors.primary,
                        size: 42,
                      ),
                      const SizedBox(height: 14),
                      Text(
                        mensagem,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          color: AppColors.textSecondary,
                          height: 1.4,
                        ),
                      ),
                      const SizedBox(height: 18),
                      FilledButton.icon(
                        onPressed: _recarregar,
                        icon: const Icon(Icons.refresh_rounded),
                        label: const Text('Tentar novamente'),
                      ),
                    ],
                  ),
                ),
              );
            }

            final execucoes = snapshot.data ?? [];

            if (execucoes.isEmpty) {
              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(28),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 76,
                        height: 76,
                        decoration: BoxDecoration(
                          color: AppColors.primary.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(24),
                        ),
                        child: const Icon(
                          Icons.history_rounded,
                          color: AppColors.primary,
                          size: 38,
                        ),
                      ),
                      const SizedBox(height: 18),
                      Text(
                        'Seu histórico começa aqui',
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Quando você concluir um treino, ele aparecerá nesta área.',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: AppColors.textSecondary,
                          height: 1.45,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }

            return ListView.separated(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
              itemCount: execucoes.length,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (context, index) {
                final execucao = execucoes[index];
                final nome = execucao.treino?.nome ?? 'Treino';
                final data = _formatarData(execucao.finalizadoEm);
                final duracao = _formatarDuracao(execucao);
                final concluidos = execucao.exerciciosConcluidos;

                return Container(
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: ExpansionTile(
                    tilePadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 8,
                    ),
                    childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                    leading: Container(
                      width: 42,
                      height: 42,
                      decoration: BoxDecoration(
                        color: AppColors.primary.withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(13),
                      ),
                      child: const Icon(
                        Icons.check_circle_outline_rounded,
                        color: AppColors.primary,
                      ),
                    ),
                    title: Text(
                      nome,
                      style: const TextStyle(
                        color: AppColors.textPrimary,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    subtitle: Padding(
                      padding: const EdgeInsets.only(top: 5),
                      child: Text(
                        '$data\n$duracao • $concluidos/${execucao.exercicios.length} exercícios concluídos',
                        style: const TextStyle(
                          color: AppColors.textSecondary,
                          height: 1.5,
                          fontSize: 12,
                        ),
                      ),
                    ),
                    children: [
                      const Divider(height: 18),
                      for (final item in execucao.exercicios)
                        _ItemHistoricoExercicio(item: item),
                    ],
                  ),
                );
              },
            );
          },
        ),
      ),
    );
  }
}

class _ItemHistoricoExercicio extends StatelessWidget {
  const _ItemHistoricoExercicio({required this.item});

  final ExecucaoExercicioModel item;

  @override
  Widget build(BuildContext context) {
    final metricas = [
      if (item.seriesRealizadas != null)
        '${item.seriesRealizadas} séries',
      if ((item.repeticoesRealizadas ?? '').isNotEmpty)
        '${item.repeticoesRealizadas} reps',
      if (item.cargaKg != null) '${item.cargaKg} kg',
    ].join(' • ');

    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 7),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            item.concluido
                ? Icons.check_circle_rounded
                : Icons.radio_button_unchecked_rounded,
            color: item.concluido
                ? AppColors.success
                : AppColors.textSecondary,
            size: 19,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.exercicio.nome,
                  style: const TextStyle(
                    color: AppColors.textPrimary,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  metricas.isEmpty ? 'Sem dados registrados' : metricas,
                  style: const TextStyle(
                    color: AppColors.textSecondary,
                    fontSize: 12,
                  ),
                ),
                if ((item.observacoes ?? '').isNotEmpty) ...[
                  const SizedBox(height: 3),
                  Text(
                    item.observacoes!,
                    style: const TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 12,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
