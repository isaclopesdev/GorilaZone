import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/core/widgets/gz_motion.dart';
import 'package:gorilazone_app/features/aluno/data/aluno_service.dart';
import 'package:gorilazone_app/features/aluno/presentation/aluno_ui.dart';
import 'package:intl/intl.dart';

final _dinheiro = NumberFormat.currency(locale: 'pt_BR', symbol: r'R$');
String _valor(int centavos) => _dinheiro.format(centavos / 100);

String _periodo(String periodo) => switch (periodo) {
  'MENSAL' => 'Mensal',
  'TRIMESTRAL' => 'Trimestral',
  'SEMESTRAL' => 'Semestral',
  'ANUAL' => 'Anual',
  _ => periodo,
};

String _statusMatricula(String status) => switch (status) {
  'ATIVA' => 'Ativa',
  'TRANCADA' => 'Trancada',
  'CANCELADA' => 'Cancelada',
  'ENCERRADA' => 'Encerrada',
  _ => status,
};

class MatriculaAlunoPage extends StatelessWidget {
  const MatriculaAlunoPage({super.key, required this.service});

  final AlunoService service;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Plano e acesso')),
    body: SafeArea(
      child: AlunoConsulta<MatriculaAluno?>(
        titulo: 'Minha matrícula',
        descricao: 'Acompanhe o plano registrado pela sua academia.',
        consultar: service.buscarMatricula,
        construir: (context, matricula, _) => GzAparecer(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (matricula == null)
                const AlunoEstado(
                  'Sua academia ainda não registrou uma matrícula neste vínculo.',
                )
              else
                AlunoPainel(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(
                        Icons.badge_outlined,
                        size: 30,
                        color: AppColors.primaryLight,
                      ),
                      const SizedBox(height: 12),
                      Text(
                        matricula.plano,
                        style: Theme.of(context).textTheme.headlineMedium,
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Matrícula ${_statusMatricula(matricula.status).toLowerCase()}',
                        style: const TextStyle(color: AppColors.primaryLight),
                      ),
                      const Divider(height: 28),
                      AlunoDetalhe(
                        'Valor do plano',
                        _valor(matricula.valorCentavos),
                      ),
                      AlunoDetalhe(
                        'Periodicidade',
                        _periodo(matricula.periodicidade),
                      ),
                      AlunoDetalhe(
                        'Início',
                        dataAluno(matricula.inicioEm, dataCivil: true),
                      ),
                      if (matricula.status == 'ATIVA')
                        AlunoDetalhe(
                          'Próxima cobrança prevista',
                          dataAluno(
                            matricula.proximaCobrancaEm,
                            dataCivil: true,
                          ),
                        ),
                    ],
                  ),
                ),
              const SizedBox(height: 14),
              OutlinedButton.icon(
                onPressed: () => abrirTelaGz<void>(
                  context,
                  PagamentosAlunoPage(service: service),
                ),
                icon: const Icon(Icons.receipt_long_outlined),
                label: const Text('Ver meus pagamentos'),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class PagamentosAlunoPage extends StatelessWidget {
  const PagamentosAlunoPage({super.key, required this.service});

  final AlunoService service;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Histórico financeiro')),
    body: SafeArea(
      child: AlunoConsulta<List<PagamentoAluno>>(
        titulo: 'Pagamentos',
        descricao: 'Confira os registros feitos pela equipe da academia.',
        consultar: service.listarPagamentos,
        construir: (context, pagamentos, _) => pagamentos.isEmpty
            ? const AlunoEstado(
                'Ainda não há pagamentos registrados nesta academia.',
              )
            : GzAparecer(child: _Extrato(pagamentos: pagamentos)),
      ),
    ),
  );
}

class _Extrato extends StatefulWidget {
  const _Extrato({required this.pagamentos});

  final List<PagamentoAluno> pagamentos;

  @override
  State<_Extrato> createState() => _ExtratoState();
}

class _ExtratoState extends State<_Extrato> {
  String? _filtro;

  String _forma(String forma) => switch (forma) {
    'PIX' => 'Pix',
    'DINHEIRO' => 'Dinheiro',
    'CARTAO_CREDITO' => 'Cartão de crédito',
    'CARTAO_DEBITO' => 'Cartão de débito',
    'BOLETO' => 'Boleto',
    'TRANSFERENCIA' => 'Transferência',
    'OUTRO' => 'Outro',
    _ => forma,
  };

  String _status(String status) => switch (status) {
    'CONFIRMADO' => 'Confirmado',
    'ESTORNADO' => 'Estornado',
    _ => status,
  };

  void _abrir(PagamentoAluno pagamento) {
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (context) => AlunoConteudo(
        filhos: [
          AlunoTitulo(_valor(pagamento.valorCentavos), pagamento.plano),
          AlunoDetalhe('Situação', _status(pagamento.status)),
          AlunoDetalhe('Forma de pagamento', _forma(pagamento.forma)),
          AlunoDetalhe('Registrado em', dataAluno(pagamento.pagoEm)),
          if (pagamento.competenciaEm case final data?)
            AlunoDetalhe('Competência', dataAluno(data, dataCivil: true)),
          if (pagamento.referencia case final referencia?
              when referencia.isNotEmpty)
            AlunoDetalhe('Referência', referencia),
          if (pagamento.estornadoEm case final data?)
            AlunoDetalhe('Estornado em', dataAluno(data)),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final registros = widget.pagamentos
        .where((p) => _filtro == null || p.status == _filtro)
        .toList();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Wrap(
          spacing: 8,
          runSpacing: 4,
          children: [
            for (final (filtro, rotulo) in const [
              (null, 'Todos'),
              ('CONFIRMADO', 'Confirmados'),
              ('ESTORNADO', 'Estornados'),
            ])
              ChoiceChip(
                label: Text(rotulo),
                selected: _filtro == filtro,
                onSelected: (_) => setState(() => _filtro = filtro),
              ),
          ],
        ),
        const SizedBox(height: 14),
        if (registros.isEmpty)
          const AlunoEstado('Nenhum pagamento com a situação selecionada.')
        else
          AlunoPainel(
            child: Column(
              children: [
                for (final (indice, pagamento) in registros.indexed) ...[
                  if (indice != 0) const Divider(),
                  AlunoOpcao(
                    icone: pagamento.status == 'ESTORNADO'
                        ? Icons.undo_rounded
                        : Icons.receipt_long_rounded,
                    titulo: _valor(pagamento.valorCentavos),
                    descricao:
                        '${dataAluno(pagamento.pagoEm)} · ${_status(pagamento.status)}',
                    onTap: () => _abrir(pagamento),
                  ),
                ],
              ],
            ),
          ),
      ],
    );
  }
}
