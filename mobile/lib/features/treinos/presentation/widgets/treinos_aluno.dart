import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';

class TreinosAluno extends StatefulWidget {
  const TreinosAluno({super.key});

  @override
  State<TreinosAluno> createState() => _TreinosAlunoState();
}

class _TreinosAlunoState extends State<TreinosAluno> {
  final _api = ApiClient();

  bool _somenteHoje = true;
  late Future<List<Map<String, dynamic>>> _consulta;

  @override
  void initState() {
    super.initState();
    _consulta = _buscarTreinos();
  }

  Future<List<Map<String, dynamic>>> _buscarTreinos() async {
    try {
      final resposta = await _api.dio.get<Map<String, dynamic>>(
        _somenteHoje ? '/treinos/hoje' : '/treinos/meus',
      );

      final dados = resposta.data?['data'];

      if (dados is! Map<String, dynamic>) {
        throw const FormatException('Resposta de treinos inválida.');
      }

      final treinos = dados['treinos'];

      if (treinos is! List) {
        throw const FormatException('Lista de treinos inválida.');
      }

      return treinos.map((item) {
        if (item is! Map<String, dynamic>) {
          throw const FormatException('Treino inválido.');
        }

        return item;
      }).toList();
    } on DioException catch (erro) {
      throw ApiException.fromDio(erro);
    }
  }

  void _recarregar() {
    setState(() {
      _consulta = _buscarTreinos();
    });
  }

  void _alterarFiltro(bool somenteHoje) {
    if (_somenteHoje == somenteHoje) return;

    setState(() {
      _somenteHoje = somenteHoje;
      _consulta = _buscarTreinos();
    });
  }

  String _mensagemErro(Object? erro) {
    if (erro is ApiException) return erro.message;

    return 'Não foi possível carregar seus treinos. Tente novamente.';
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
            IconButton(
              onPressed: _recarregar,
              tooltip: 'Atualizar treinos',
              icon: const Icon(Icons.refresh),
            ),
          ],
        ),
        const SizedBox(height: 12),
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
        FutureBuilder<List<Map<String, dynamic>>>(
          future: _consulta,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const Padding(
                padding: EdgeInsets.all(32),
                child: Center(child: CircularProgressIndicator()),
              );
            }

            if (snapshot.hasError) {
              return Column(
                children: [
                  Text(
                    _mensagemErro(snapshot.error),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 8),
                  TextButton.icon(
                    onPressed: _recarregar,
                    icon: const Icon(Icons.refresh),
                    label: const Text('Tentar novamente'),
                  ),
                ],
              );
            }

            final treinos = snapshot.data ?? [];

            if (treinos.isEmpty) {
              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 24),
                child: Text(
                  _somenteHoje
                      ? 'Nenhum treino programado para hoje.'
                      : 'Você ainda não possui treinos ativos.',
                  textAlign: TextAlign.center,
                ),
              );
            }

            return Column(
              children: [
                for (final treino in treinos)
                  _TreinoCard(
                    key: ValueKey('${_somenteHoje}_${treino['id']}'),
                    treino: treino,
                  ),
              ],
            );
          },
        ),
      ],
    );
  }
}

class _TreinoCard extends StatelessWidget {
  const _TreinoCard({required this.treino, super.key});

  final Map<String, dynamic> treino;

  @override
  Widget build(BuildContext context) {
    final exercicios = (treino['exercicios'] as List? ?? [])
        .whereType<Map<String, dynamic>>()
        .toList();

    final objetivo = treino['objetivo']?.toString().trim() ?? '';
    final descricao = treino['descricao']?.toString().trim() ?? '';

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      clipBehavior: Clip.antiAlias,
      child: ExpansionTile(
        leading: const Icon(Icons.fitness_center),
        title: Text(treino['nome']?.toString() ?? 'Treino'),
        subtitle: Text(
          [
            if (objetivo.isNotEmpty) objetivo,
            '${exercicios.length} exercícios',
          ].join(' • '),
        ),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        children: [
          if (descricao.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Align(
                alignment: Alignment.centerLeft,
                child: Text(descricao),
              ),
            ),
          for (final exercicio in exercicios)
            ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(exercicio['nome']?.toString() ?? 'Exercício'),
              subtitle: Text(
                [
                  '${exercicio['series']} séries'
                      ' × ${exercicio['repeticoes']} repetições',
                  if (exercicio['cargaKg'] != null)
                    'Carga: ${exercicio['cargaKg']} kg',
                  if (exercicio['descansoSegundos'] != null)
                    'Descanso: ${exercicio['descansoSegundos']} s',
                  if (exercicio['observacoes'] != null &&
                      exercicio['observacoes'].toString().trim().isNotEmpty)
                    exercicio['observacoes'].toString(),
                ].join('\n'),
              ),
            ),
        ],
      ),
    );
  }
}
