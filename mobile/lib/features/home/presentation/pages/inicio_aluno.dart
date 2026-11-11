import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/features/aluno/presentation/aluno_ui.dart';
import 'package:gorilazone_app/features/treinos/data/models/execucao_treino_model.dart';
import 'package:gorilazone_app/features/treinos/data/models/treino_model.dart';
import 'package:gorilazone_app/features/treinos/data/services/treinos_service.dart';
import 'package:gorilazone_app/features/treinos/presentation/pages/execucao_treino_page.dart';

typedef _Rotina = (ExecucaoTreinoModel?, List<TreinoModel>);

class InicioAluno extends StatefulWidget {
  const InicioAluno({
    super.key,
    required this.nome,
    required this.treinosService,
    required this.onTreinos,
    required this.onPresenca,
    required this.onAvisos,
  });

  final String nome;
  final TreinosService treinosService;
  final ValueChanged<bool> onTreinos;
  final VoidCallback onPresenca;
  final VoidCallback onAvisos;

  @override
  State<InicioAluno> createState() => _InicioAlunoState();
}

class _InicioAlunoState extends State<InicioAluno> {
  late Future<_Rotina> _rotina;

  @override
  void initState() {
    super.initState();
    _rotina = _buscarRotina();
  }

  Future<_Rotina> _buscarRotina() => (
    widget.treinosService.buscarExecucaoEmAndamento(),
    widget.treinosService.listarTreinosHoje(),
  ).wait;

  Future<void> _atualizar() async {
    final consulta = _buscarRotina();
    setState(() {
      _rotina = consulta;
    });
    await consulta.then<void>((_) {}, onError: (Object _) {});
  }

  Future<void> _retomar(ExecucaoTreinoModel execucao) async {
    await Navigator.of(context).push<bool>(
      MaterialPageRoute(
        builder: (_) => ExecucaoTreinoPage(
          execucao: execucao,
          service: widget.treinosService,
        ),
      ),
    );
    if (mounted) await _atualizar();
  }

  @override
  Widget build(BuildContext context) {
    final nome = widget.nome.trim().split(RegExp(r'\s+')).first;
    return AlunoConteudo(
      onRefresh: _atualizar,
      filhos: [
        AlunoTitulo('Olá, $nome', 'Aqui começa seu treino de hoje.'),
        FutureBuilder<_Rotina>(
          future: _rotina,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const AlunoPainel(child: AlunoCarregando());
            }
            if (snapshot.hasError) {
              return AlunoEstado(
                'Não foi possível consultar seus treinos.',
                onRetry: _atualizar,
              );
            }
            final (emAndamento, treinos) = snapshot.requireData;
            return _TreinoDestaque(
              emAndamento: emAndamento,
              treinos: treinos,
              onAbrir: emAndamento == null
                  ? () => widget.onTreinos(treinos.isNotEmpty)
                  : () => _retomar(emAndamento),
            );
          },
        ),
        const SizedBox(height: 24),
        Text('Acesso rápido', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 10),
        AlunoPainel(
          child: Column(
            children: [
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(
                  Icons.qr_code_2_rounded,
                  color: AppColors.primaryLight,
                ),
                title: const Text('Check-in na academia'),
                subtitle: const Text('Apresente seu QR na recepção'),
                trailing: const Icon(Icons.chevron_right_rounded),
                onTap: widget.onPresenca,
              ),
              const Divider(),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(
                  Icons.notifications_none_rounded,
                  color: AppColors.primaryLight,
                ),
                title: const Text('Avisos da academia'),
                subtitle: const Text('Leia os recados da sua equipe'),
                trailing: const Icon(Icons.chevron_right_rounded),
                onTap: widget.onAvisos,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _TreinoDestaque extends StatelessWidget {
  const _TreinoDestaque({
    required this.emAndamento,
    required this.treinos,
    required this.onAbrir,
  });

  final ExecucaoTreinoModel? emAndamento;
  final List<TreinoModel> treinos;
  final VoidCallback onAbrir;

  @override
  Widget build(BuildContext context) {
    final atual = emAndamento;
    final primeiro = treinos.firstOrNull;
    final titulo = atual != null
        ? (atual.treino?.nome ?? 'Treino em andamento')
        : (primeiro?.nome ?? 'Sua rotina de treinos');
    final descricao = atual != null
        ? '${atual.exerciciosConcluidos} de ${atual.exercicios.length} exercícios concluídos'
        : switch (treinos.length) {
            0 => 'Nenhum treino programado para hoje.',
            1 => '${primeiro!.exercicios.length} exercícios na ficha de hoje',
            _ => '${treinos.length} fichas programadas para hoje',
          };
    final acao = atual != null
        ? 'Retomar treino'
        : (primeiro == null ? 'Ver minhas fichas' : 'Ver treino de hoje');
    return ClipRRect(
      borderRadius: BorderRadius.circular(18),
      child: Stack(
        children: [
          Positioned.fill(
            child: Image.asset(
              'assets/images/rotina_treino.webp',
              fit: BoxFit.cover,
              alignment: const Alignment(0, -0.22),
              excludeFromSemantics: true,
              cacheWidth: 840,
            ),
          ),
          const Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    Color(0xFB121211),
                    Color(0xDC121211),
                    Color(0x4A121211),
                  ],
                  stops: [0, 0.55, 1],
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  atual == null ? 'SUA ROTINA' : 'EM ANDAMENTO',
                  style: const TextStyle(
                    color: AppColors.primaryLight,
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 1.8,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  titulo,
                  style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                    fontFamily: 'Barlow Condensed',
                    fontSize: 34,
                    height: 1,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  descricao,
                  style: const TextStyle(color: AppColors.textPrimary),
                ),
                const SizedBox(height: 16),
                FilledButton.icon(
                  onPressed: onAbrir,
                  icon: const Icon(Icons.play_arrow_rounded),
                  label: Text(acao),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
