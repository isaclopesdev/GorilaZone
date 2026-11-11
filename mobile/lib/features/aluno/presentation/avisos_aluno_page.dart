import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/features/aluno/data/aluno_service.dart';
import 'package:gorilazone_app/features/aluno/presentation/aluno_ui.dart';

class AvisosAlunoPage extends StatefulWidget {
  const AvisosAlunoPage({super.key, required this.service});

  final AlunoService service;

  @override
  State<AvisosAlunoPage> createState() => _AvisosAlunoPageState();
}

class _AvisosAlunoPageState extends State<AvisosAlunoPage> {
  int _pagina = 1;
  bool _salvando = false;
  late Future<CaixaDeAvisos> _caixa;

  @override
  void initState() {
    super.initState();
    _caixa = widget.service.listarAvisos(_pagina);
  }

  Future<void> _carregar(int pagina) async {
    final consulta = widget.service.listarAvisos(pagina);
    setState(() {
      _pagina = pagina;
      _caixa = consulta;
    });
    await consulta.then<void>((_) {}, onError: (Object _) {});
  }

  Future<void> _marcarLido([AvisoAluno? aviso]) async {
    if (_salvando) return;
    setState(() => _salvando = true);
    try {
      if (aviso == null) {
        await widget.service.marcarTodosLidos();
      } else {
        await widget.service.marcarLido(aviso.id);
      }
      if (mounted) await _carregar(_pagina);
    } catch (erro) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            mensagemAluno(erro, 'Não foi possível atualizar a leitura.'),
          ),
        ),
      );
    } finally {
      if (mounted) setState(() => _salvando = false);
    }
  }

  String _rotulo(String tipo) => switch (tipo) {
    'TREINO' => 'Treino',
    'PAGAMENTO' => 'Pagamento',
    'MATRICULA' => 'Matrícula',
    'FREQUENCIA' => 'Presença',
    'AVALIACAO' => 'Avaliação',
    'SISTEMA' => 'Sistema',
    _ => 'Aviso',
  };

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Avisos')),
    body: SafeArea(
      child: AlunoConteudo(
        onRefresh: () => _carregar(1),
        filhos: [
          const AlunoTitulo('Caixa de avisos', 'Comunicados da sua academia.'),
          FutureBuilder<CaixaDeAvisos>(
            future: _caixa,
            builder: (context, snapshot) {
              if (snapshot.connectionState != ConnectionState.done) {
                return const AlunoCarregando();
              }
              if (snapshot.hasError) {
                return AlunoEstado(
                  mensagemAluno(
                    snapshot.error,
                    'Não foi possível carregar seus avisos.',
                  ),
                  onRetry: () => _carregar(_pagina),
                );
              }
              final caixa = snapshot.requireData;
              if (caixa.avisos.isEmpty) {
                return AlunoEstado(
                  'Nenhum aviso nesta página.',
                  onRetry: _pagina > 1 ? () => _carregar(1) : null,
                );
              }
              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Wrap(
                    spacing: 8,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Text(
                        caixa.naoLidos == 1
                            ? '1 aviso novo'
                            : '${caixa.naoLidos} avisos novos',
                      ),
                      if (caixa.naoLidos > 0)
                        TextButton(
                          onPressed: _salvando ? null : () => _marcarLido(),
                          child: const Text('Marcar todos como lidos'),
                        ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  for (final aviso in caixa.avisos)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: AlunoPainel(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${_rotulo(aviso.tipo)} · ${dataAluno(aviso.recebidoEm)}${aviso.lido ? '' : ' · Novo'}',
                              style: TextStyle(
                                color: aviso.lido
                                    ? AppColors.textSecondary
                                    : AppColors.primaryLight,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              aviso.titulo,
                              style: Theme.of(context).textTheme.titleMedium,
                            ),
                            const SizedBox(height: 6),
                            Text(aviso.mensagem),
                            if (!aviso.lido)
                              TextButton(
                                onPressed: _salvando
                                    ? null
                                    : () => _marcarLido(aviso),
                                child: const Text('Marcar como lido'),
                              ),
                          ],
                        ),
                      ),
                    ),
                  if (caixa.totalPaginas > 1)
                    Wrap(
                      spacing: 8,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        TextButton(
                          onPressed: _pagina > 1 && !_salvando
                              ? () => _carregar(_pagina - 1)
                              : null,
                          child: const Text('Anterior'),
                        ),
                        Text('Página $_pagina de ${caixa.totalPaginas}'),
                        TextButton(
                          onPressed: _pagina < caixa.totalPaginas && !_salvando
                              ? () => _carregar(_pagina + 1)
                              : null,
                          child: const Text('Próxima'),
                        ),
                      ],
                    ),
                ],
              );
            },
          ),
        ],
      ),
    ),
  );
}
