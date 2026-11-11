import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/features/aluno/data/aluno_service.dart';
import 'package:gorilazone_app/features/aluno/presentation/aluno_ui.dart';
import 'package:gorilazone_app/features/aluno/presentation/grafico_evolucao.dart';

String _dataDaAvaliacao(DateTime data) => dataAluno(data, dataCivil: true);

class EvolucaoAlunoPage extends StatefulWidget {
  const EvolucaoAlunoPage({super.key, required this.service});

  final AlunoService service;

  @override
  State<EvolucaoAlunoPage> createState() => _EvolucaoAlunoPageState();
}

class _EvolucaoAlunoPageState extends State<EvolucaoAlunoPage> {
  late Future<List<AvaliacaoAluno>> _avaliacoes;

  @override
  void initState() {
    super.initState();
    _avaliacoes = widget.service.listarAvaliacoes();
  }

  Future<void> _atualizar() async {
    final consulta = widget.service.listarAvaliacoes();
    setState(() {
      _avaliacoes = consulta;
    });
    await consulta.then<void>((_) {}, onError: (Object _) {});
  }

  @override
  Widget build(BuildContext context) => AlunoConteudo(
    onRefresh: _atualizar,
    filhos: [
      const AlunoTitulo(
        'Evolução',
        'Acompanhe as avaliações registradas pela sua academia.',
      ),
      FutureBuilder<List<AvaliacaoAluno>>(
        future: _avaliacoes,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const AlunoCarregando();
          }
          if (snapshot.hasError) {
            return AlunoEstado(
              mensagemAluno(
                snapshot.error,
                'Não foi possível carregar as avaliações.',
              ),
              onRetry: _atualizar,
            );
          }
          final avaliacoes = snapshot.requireData;
          if (avaliacoes.isEmpty) {
            return const AlunoEstado(
              'Quando sua equipe registrar uma avaliação, você verá as medidas aqui.',
            );
          }
          final atual = avaliacoes.first;
          final anterior = avaliacoes.length > 1 ? avaliacoes[1] : null;
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              AlunoPainel(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Avaliação de ${_dataDaAvaliacao(atual.avaliadoEm)}',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    if (anterior != null) ...[
                      const SizedBox(height: 4),
                      Text(
                        'Comparação com ${_dataDaAvaliacao(anterior.avaliadoEm)}',
                      ),
                    ],
                    const SizedBox(height: 12),
                    _Medidas(avaliacao: atual, anterior: anterior),
                  ],
                ),
              ),
              if (anterior != null) ...[
                GraficoEvolucao(avaliacoes: avaliacoes),
                const SizedBox(height: 24),
                Text(
                  'Histórico de avaliações',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 8),
                for (final avaliacao in avaliacoes.skip(1))
                  ExpansionTile(
                    title: Text(_dataDaAvaliacao(avaliacao.avaliadoEm)),
                    tilePadding: const EdgeInsets.symmetric(horizontal: 4),
                    childrenPadding: const EdgeInsets.fromLTRB(4, 0, 4, 12),
                    expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [_Medidas(avaliacao: avaliacao)],
                  ),
              ],
            ],
          );
        },
      ),
    ],
  );
}

class _Medidas extends StatelessWidget {
  const _Medidas({required this.avaliacao, this.anterior});

  final AvaliacaoAluno avaliacao;
  final AvaliacaoAluno? anterior;

  String _numero(double valor) => valor
      .toStringAsFixed(2)
      .replaceFirst(RegExp(r'\.?0+$'), '')
      .replaceAll('.', ',');

  String _comUnidade(double valor, MedidaFisica medida) =>
      medida.unidade.isEmpty
      ? _numero(valor)
      : '${_numero(valor)} ${medida.unidade}';

  @override
  Widget build(BuildContext context) {
    final observacoes = avaliacao.observacoes?.trim();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (avaliacao.medidas.isEmpty)
          const Text('Sem medidas numéricas registradas.'),
        for (final entrada in avaliacao.medidas.entries)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 5),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(child: Text(entrada.key.rotulo)),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        _comUnidade(entrada.value, entrada.key),
                        textAlign: TextAlign.end,
                        style: const TextStyle(
                          color: AppColors.textPrimary,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      if (anterior?.medidas[entrada.key]
                          case final double medidaAnterior)
                        Text(
                          _diferenca(
                            entrada.value - medidaAnterior,
                            entrada.key,
                          ),
                          textAlign: TextAlign.end,
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        if (observacoes != null && observacoes.isNotEmpty) ...[
          const Divider(height: 24),
          Text(observacoes),
        ],
      ],
    );
  }

  String _diferenca(double variacao, MedidaFisica medida) {
    if (variacao.abs() < 0.005) return 'Sem variação';
    final sinal = variacao > 0 ? '+' : '−';
    return '$sinal${_comUnidade(variacao.abs(), medida)}';
  }
}
