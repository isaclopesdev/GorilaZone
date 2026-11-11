import 'dart:ui' show PointMode;

import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/core/widgets/gz_motion.dart';
import 'package:gorilazone_app/features/aluno/data/aluno_service.dart';
import 'package:gorilazone_app/features/aluno/presentation/aluno_ui.dart';
import 'package:intl/intl.dart';

class GraficoEvolucao extends StatefulWidget {
  const GraficoEvolucao({super.key, required this.avaliacoes});

  final List<AvaliacaoAluno> avaliacoes;

  @override
  State<GraficoEvolucao> createState() => _GraficoEvolucaoState();
}

class _GraficoEvolucaoState extends State<GraficoEvolucao> {
  MedidaFisica? _medida;
  int? _posicao;
  final _numero = NumberFormat('0.##', 'pt_BR');

  @override
  Widget build(BuildContext context) {
    final serie = [...widget.avaliacoes]
      ..sort((a, b) => a.avaliadoEm.compareTo(b.avaliadoEm));
    final disponiveis = [
      for (final medida in MedidaFisica.values)
        if (serie
                .where((avaliacao) => avaliacao.medidas.containsKey(medida))
                .length >
            1)
          medida,
    ];
    if (disponiveis.isEmpty) return const SizedBox.shrink();

    final medida = disponiveis.contains(_medida) ? _medida! : disponiveis.first;
    final registros = serie
        .where((avaliacao) => avaliacao.medidas.containsKey(medida))
        .toList();
    final valores = registros
        .map((registro) => registro.medidas[medida]!)
        .toList();
    final indice = (_posicao ?? valores.length - 1).clamp(
      0,
      valores.length - 1,
    );
    final valor = _numero.format(valores[indice]);
    final unidade = medida.unidade;
    final valorComUnidade = unidade.isEmpty ? valor : '$valor $unidade';
    final data = dataAluno(registros[indice].avaliadoEm, dataCivil: true);

    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: AlunoPainel(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Linha do tempo',
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 10),
            DropdownButtonFormField<MedidaFisica>(
              key: ValueKey(('medida', medida)),
              initialValue: medida,
              isExpanded: true,
              decoration: const InputDecoration(labelText: 'Medida'),
              items: [
                for (final item in disponiveis)
                  DropdownMenuItem(value: item, child: Text(item.rotulo)),
              ],
              onChanged: (item) => setState(() {
                _medida = item;
                _posicao = null;
              }),
            ),
            const SizedBox(height: 14),
            Text(
              valorComUnidade,
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            Text(data),
            const SizedBox(height: 16),
            GzAparecer(
              key: ValueKey(('gráfico', medida)),
              distance: 4,
              child: Semantics(
                label:
                    'Linha do tempo com ${registros.length} avaliações de ${medida.rotulo}.',
                child: SizedBox(
                  height: 100,
                  child: CustomPaint(painter: _Linha(valores, indice)),
                ),
              ),
            ),
            Slider(
              min: 0,
              max: (valores.length - 1).toDouble(),
              divisions: valores.length - 1,
              value: indice.toDouble(),
              semanticFormatterCallback: (posicao) => dataAluno(
                registros[posicao.round()].avaliadoEm,
                dataCivil: true,
              ),
              onChanged: (posicao) =>
                  setState(() => _posicao = posicao.round()),
            ),
            const Text('Deslize para consultar uma avaliação.'),
          ],
        ),
      ),
    );
  }
}

class _Linha extends CustomPainter {
  const _Linha(this.valores, this.selecao);

  final List<double> valores;
  final int selecao;

  @override
  void paint(Canvas canvas, Size size) {
    const margem = 8.0;
    final min = valores.reduce((a, b) => a < b ? a : b);
    final max = valores.reduce((a, b) => a > b ? a : b);
    final altura = size.height - margem * 2;
    final largura = size.width - margem * 2;
    final pontos = [
      for (var i = 0; i < valores.length; i++)
        Offset(
          margem + largura * i / (valores.length - 1),
          margem +
              altura * (max == min ? 0.5 : (max - valores[i]) / (max - min)),
        ),
    ];
    final grade = Paint()..color = AppColors.divider;
    for (var i = 0; i < 4; i++) {
      final y = margem + altura * i / 3;
      canvas.drawLine(Offset(margem, y), Offset(size.width - margem, y), grade);
    }
    canvas.drawLine(
      Offset(pontos[selecao].dx, margem),
      Offset(pontos[selecao].dx, size.height - margem),
      Paint()..color = AppColors.border,
    );
    canvas.drawPoints(
      PointMode.polygon,
      pontos,
      Paint()
        ..strokeCap = StrokeCap.round
        ..strokeWidth = 2.5
        ..color = AppColors.primary,
    );
    for (var i = 0; i < pontos.length; i++) {
      canvas.drawCircle(
        pontos[i],
        i == selecao ? 5 : 3,
        Paint()..color = AppColors.primaryLight,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _Linha oldDelegate) =>
      oldDelegate.selecao != selecao || oldDelegate.valores != valores;
}
