import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/features/treinos/data/models/execucao_treino_model.dart';
import 'package:gorilazone_app/features/treinos/data/models/treino_model.dart';
import 'package:gorilazone_app/features/treinos/data/services/treinos_service.dart';
import 'package:gorilazone_app/features/treinos/presentation/pages/execucao_treino_page.dart';
import 'package:gorilazone_app/features/treinos/presentation/pages/historico_treinos_page.dart';

class TreinosAluno extends StatefulWidget {
  const TreinosAluno({super.key});

  @override
  State<TreinosAluno> createState() => _TreinosAlunoState();
}

class _TreinosAlunoState extends State<TreinosAluno> {
  late final TreinosService _service;
  late Future<_TreinosDashboard> _consulta;

  bool _somenteHoje = true;
  String? _iniciandoTreinoId;

  @override
  void initState() {
    super.initState();
    _service = TreinosService(ApiClient());
    _consulta = _buscarDados();
  }

  Future<_TreinosDashboard> _buscarDados() async {
    final treinos = _somenteHoje
        ? await _service.listarTreinosHoje()
        : await _service.listarMeusTreinos();

    final execucaoAtual = await _service.buscarExecucaoEmAndamento();

    return _TreinosDashboard(
      treinos: treinos,
      execucaoAtual: execucaoAtual,
    );
  }

  void _recarregar() {
    setState(() {
      _consulta = _buscarDados();
    });
  }

  void _alterarFiltro(bool somenteHoje) {
    if (_somenteHoje == somenteHoje) return;

    setState(() {
      _somenteHoje = somenteHoje;
      _consulta = _buscarDados();
    });
  }

  String _mensagemErro(Object? erro) {
    if (erro is ApiException) return erro.message;

    return 'Não foi possível carregar seus treinos. Tente novamente.';
  }

  void _mostrarMensagem(String mensagem) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(mensagem)));
  }

  Future<void> _abrirExecucao(ExecucaoTreinoModel execucao) async {
    await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => ExecucaoTreinoPage(
          execucao: execucao,
          service: _service,
        ),
      ),
    );

    if (!mounted) return;
    _recarregar();
  }

  Future<void> _iniciarTreino(TreinoModel treino) async {
    if (_iniciandoTreinoId != null) return;

    setState(() {
      _iniciandoTreinoId = treino.id;
    });

    try {
      final execucao = await _service.iniciarExecucao(treino.id);

      if (!mounted) return;
      await _abrirExecucao(execucao);
    } catch (erro) {
      if (!mounted) return;

      _mostrarMensagem(_mensagemErro(erro));
      _recarregar();
    } finally {
      if (mounted) {
        setState(() {
          _iniciandoTreinoId = null;
        });
      }
    }
  }

  Future<void> _abrirHistorico() async {
    await Navigator.of(context).push<void>(
      MaterialPageRoute(
        builder: (_) => HistoricoTreinosPage(service: _service),
      ),
    );
  }

  Widget _cartaoExecucaoAtual(ExecucaoTreinoModel execucao) {
    final nome = execucao.treino?.nome ?? 'Treino';
    final total = execucao.exercicios.length;
    final concluidos = execucao.exerciciosConcluidos;
    final progresso = total == 0 ? 0.0 : concluidos / total;

    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: AppColors.surfaceElevated,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: AppColors.primary.withValues(alpha: 0.65),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Icon(
                Icons.play_circle_fill_rounded,
                color: AppColors.primary,
                size: 18,
              ),
              SizedBox(width: 8),
              Text(
                'TREINO EM ANDAMENTO',
                style: TextStyle(
                  color: AppColors.primary,
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            nome,
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 5),
          Text(
            '$concluidos de $total exercícios concluídos',
            style: const TextStyle(
              color: AppColors.textSecondary,
              fontSize: 13,
            ),
          ),
          const SizedBox(height: 12),
          ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: LinearProgressIndicator(
              value: progresso,
              minHeight: 7,
              backgroundColor: AppColors.border,
              color: AppColors.primary,
            ),
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: () => _abrirExecucao(execucao),
            icon: const Icon(Icons.play_arrow_rounded),
            label: const Text('Retomar treino'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                'Seus treinos',
                style: Theme.of(context).textTheme.titleLarge,
              ),
            ),
            TextButton.icon(
              onPressed: _abrirHistorico,
              icon: const Icon(Icons.history_rounded, size: 18),
              label: const Text('Histórico'),
            ),
            IconButton(
              onPressed: _recarregar,
              tooltip: 'Atualizar treinos',
              icon: const Icon(Icons.refresh_rounded),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 10,
          children: [
            ChoiceChip(
              label: const Text('Treino do dia'),
              selected: _somenteHoje,
              onSelected: (_) => _alterarFiltro(true),
            ),
            ChoiceChip(
              label: const Text('Meus treinos'),
              selected: !_somenteHoje,
              onSelected: (_) => _alterarFiltro(false),
            ),
          ],
        ),
        const SizedBox(height: 16),
        FutureBuilder<_TreinosDashboard>(
          future: _consulta,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const Padding(
                padding: EdgeInsets.all(32),
                child: Center(
                  child: CircularProgressIndicator(
                    color: AppColors.primary,
                  ),
                ),
              );
            }

            if (snapshot.hasError) {
              return Column(
                children: [
                  const Icon(
                    Icons.cloud_off_rounded,
                    color: AppColors.primary,
                    size: 34,
                  ),
                  const SizedBox(height: 10),
                  Text(
                    _mensagemErro(snapshot.error),
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: AppColors.textSecondary,
                      height: 1.4,
                    ),
                  ),
                  const SizedBox(height: 8),
                  TextButton.icon(
                    onPressed: _recarregar,
                    icon: const Icon(Icons.refresh_rounded),
                    label: const Text('Tentar novamente'),
                  ),
                ],
              );
            }

            final dados = snapshot.data!;
            final execucaoAtual = dados.execucaoAtual;

            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (execucaoAtual != null) ...[
                  _cartaoExecucaoAtual(execucaoAtual),
                  const SizedBox(height: 18),
                ],
                if (dados.treinos.isEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 28),
                    child: Column(
                      children: [
                        const Icon(
                          Icons.event_note_rounded,
                          color: AppColors.textSecondary,
                          size: 38,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          _somenteHoje
                              ? 'Nenhum treino programado para hoje.'
                              : 'Você ainda não possui treinos ativos.',
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            color: AppColors.textSecondary,
                          ),
                        ),
                        if (_somenteHoje) ...[
                          const SizedBox(height: 8),
                          TextButton(
                            onPressed: () => _alterarFiltro(false),
                            child: const Text('Ver todos os meus treinos'),
                          ),
                        ],
                      ],
                    ),
                  )
                else
                  for (final treino in dados.treinos)
                    _TreinoCard(
                      key: ValueKey(treino.id),
                      treino: treino,
                      bloqueado: execucaoAtual != null,
                      iniciando: _iniciandoTreinoId == treino.id,
                      onIniciar: () => _iniciarTreino(treino),
                    ),
              ],
            );
          },
        ),
      ],
    );
  }
}

class _TreinosDashboard {
  const _TreinosDashboard({
    required this.treinos,
    required this.execucaoAtual,
  });

  final List<TreinoModel> treinos;
  final ExecucaoTreinoModel? execucaoAtual;
}

class _TreinoCard extends StatelessWidget {
  const _TreinoCard({
    required this.treino,
    required this.bloqueado,
    required this.iniciando,
    required this.onIniciar,
    super.key,
  });

  final TreinoModel treino;
  final bool bloqueado;
  final bool iniciando;
  final VoidCallback onIniciar;

  @override
  Widget build(BuildContext context) {
    final objetivo = treino.objetivo?.trim() ?? '';
    final descricao = treino.descricao?.trim() ?? '';

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: ExpansionTile(
        leading: Container(
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            color: AppColors.primary.withValues(alpha: 0.14),
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Icon(
            Icons.fitness_center_rounded,
            color: AppColors.primary,
          ),
        ),
        title: Text(
          treino.nome,
          style: const TextStyle(
            color: AppColors.textPrimary,
            fontWeight: FontWeight.w700,
          ),
        ),
        subtitle: Text(
          [
            if (objetivo.isNotEmpty) objetivo,
            '${treino.exercicios.length} exercícios',
          ].join(' • '),
          style: const TextStyle(
            color: AppColors.textSecondary,
            fontSize: 12,
          ),
        ),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        children: [
          if (descricao.isNotEmpty) ...[
            Align(
              alignment: Alignment.centerLeft,
              child: Text(
                descricao,
                style: const TextStyle(
                  color: AppColors.textSecondary,
                  height: 1.4,
                ),
              ),
            ),
            const SizedBox(height: 10),
          ],
          for (final exercicio in treino.exercicios)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 7),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(
                    Icons.circle,
                    color: AppColors.primary,
                    size: 7,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          exercicio.nome,
                          style: const TextStyle(
                            color: AppColors.textPrimary,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          [
                            '${exercicio.series} séries × ${exercicio.repeticoes}',
                            if (exercicio.cargaKg != null)
                              '${exercicio.cargaKg} kg',
                            if (exercicio.descansoSegundos != null)
                              'Descanso ${exercicio.descansoSegundos}s',
                          ].join(' • '),
                          style: const TextStyle(
                            color: AppColors.textSecondary,
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: FilledButton.icon(
              onPressed: bloqueado || iniciando ? null : onIniciar,
              icon: iniciando
                  ? const SizedBox(
                      width: 17,
                      height: 17,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: AppColors.textOnPrimary,
                      ),
                    )
                  : const Icon(Icons.play_arrow_rounded),
              label: Text(
                iniciando
                    ? 'Iniciando...'
                    : bloqueado
                    ? 'Retome o treino em andamento'
                    : 'Iniciar treino',
              ),
            ),
          ),
        ],
      ),
    );
  }
}
