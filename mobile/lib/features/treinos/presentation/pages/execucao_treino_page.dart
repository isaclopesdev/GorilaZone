import 'package:flutter/material.dart';
import 'package:gorilazone_app/features/treinos/presentation/widgets/descanso_treino.dart';
import 'package:flutter/services.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/features/treinos/data/models/execucao_treino_model.dart';
import 'package:gorilazone_app/features/treinos/data/services/treinos_service.dart';

class ExecucaoTreinoPage extends StatefulWidget {
  const ExecucaoTreinoPage({
    required this.execucao,
    required this.service,
    super.key,
  });

  final ExecucaoTreinoModel execucao;
  final TreinosService service;

  @override
  State<ExecucaoTreinoPage> createState() => _ExecucaoTreinoPageState();
}

class _ExecucaoTreinoPageState extends State<ExecucaoTreinoPage> {
  late final List<_ExercicioDraft> _exercicios;

  bool _finalizando = false;
  bool _cancelando = false;

  bool get _ocupado =>
      _finalizando || _cancelando || _exercicios.any((item) => item.salvando);

  int get _concluidos => _exercicios.where((item) => item.concluido).length;

  double get _progresso =>
      _exercicios.isEmpty ? 0 : _concluidos / _exercicios.length;

  @override
  void initState() {
    super.initState();
    _exercicios = widget.execucao.exercicios
        .map(_ExercicioDraft.new)
        .toList(growable: false);
  }

  @override
  void dispose() {
    for (final exercicio in _exercicios) {
      exercicio.dispose();
    }
    super.dispose();
  }

  void _mostrarMensagem(String mensagem) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(mensagem)));
  }

  String _mensagemErro(Object error) {
    if (error is ApiException) {
      return error.message;
    }

    return 'Não foi possível concluir a operação. Tente novamente.';
  }

  void _marcarAlterado(_ExercicioDraft exercicio) {
    if (exercicio.alterado) return;
    setState(() {
      exercicio.alterado = true;
      exercicio.salvo = false;
    });
  }

  Future<void> _confirmarSaida() async {
    if (_ocupado) return;
    final sair = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Sair do treino?'),
        content: const Text(
          'Há alterações ainda não salvas. Você pode continuar de onde parou no último registro.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Continuar aqui'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Sair sem salvar'),
          ),
        ],
      ),
    );
    if (sair == true && mounted) Navigator.of(context).pop();
  }

  Future<void> _salvarExercicio(_ExercicioDraft exercicio) async {
    if (_ocupado) {
      return;
    }

    setState(() {
      exercicio.salvando = true;
    });

    try {
      await widget.service.atualizarProgresso(
        execucaoId: widget.execucao.id,
        exercicio: exercicio.toPayload(),
      );

      if (!mounted) return;

      setState(() {
        exercicio.salvando = false;
        exercicio.salvo = true;
        exercicio.alterado = false;
      });

      _mostrarMensagem('Progresso de ${exercicio.item.exercicio.nome} salvo.');
    } catch (error) {
      if (!mounted) return;

      setState(() {
        exercicio.salvando = false;
      });

      _mostrarMensagem(_mensagemErro(error));
    }
  }

  Future<void> _finalizarTreino() async {
    if (_ocupado || _exercicios.isEmpty) {
      return;
    }

    final pendentes = _exercicios.length - _concluidos;
    final confirmou = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          title: const Text('Finalizar treino?'),
          content: Text(
            pendentes == 0
                ? 'Todos os exercícios foram marcados como concluídos. '
                      'Deseja finalizar e salvar seu treino?'
                : 'Ainda existem $pendentes exercícios não concluídos. '
                      'Você pode finalizar mesmo assim; eles ficarão registrados '
                      'como pendentes.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: const Text('Continuar treino'),
            ),
            FilledButton(
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Finalizar'),
            ),
          ],
        );
      },
    );

    if (confirmou != true || !mounted) return;

    setState(() {
      _finalizando = true;
    });

    try {
      await widget.service.finalizarExecucao(
        execucaoId: widget.execucao.id,
        exercicios: _exercicios.map((item) => item.toPayload()).toList(),
      );

      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (error) {
      if (!mounted) return;

      setState(() {
        _finalizando = false;
      });

      _mostrarMensagem(_mensagemErro(error));
    }
  }

  Future<void> _cancelarTreino() async {
    if (_ocupado) return;

    final confirmou = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          title: const Text('Cancelar treino?'),
          content: const Text(
            'O progresso salvo será mantido no registro da execução, '
            'mas este treino ficará marcado como cancelado.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: const Text('Voltar'),
            ),
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(true),
              style: TextButton.styleFrom(foregroundColor: AppColors.danger),
              child: const Text('Cancelar treino'),
            ),
          ],
        );
      },
    );

    if (confirmou != true || !mounted) return;

    setState(() {
      _cancelando = true;
    });

    try {
      await widget.service.cancelarExecucao(execucaoId: widget.execucao.id);

      if (!mounted) return;
      Navigator.of(context).pop(true);
    } catch (error) {
      if (!mounted) return;

      setState(() {
        _cancelando = false;
      });

      _mostrarMensagem(_mensagemErro(error));
    }
  }

  Widget _campo({
    required String rotulo,
    required TextEditingController controller,
    required TextInputType teclado,
    required ValueChanged<String> onChanged,
  }) {
    return Expanded(
      child: TextField(
        enabled: !_ocupado,
        controller: controller,
        keyboardType: teclado,
        inputFormatters: teclado == TextInputType.number
            ? [FilteringTextInputFormatter.digitsOnly]
            : null,
        onChanged: onChanged,
        decoration: InputDecoration(
          labelText: rotulo,
          isDense: true,
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 10,
            vertical: 14,
          ),
        ),
      ),
    );
  }

  Widget _cartaoExercicio(_ExercicioDraft draft, int indice) {
    final exercicio = draft.item.exercicio;
    final corBorda = draft.concluido
        ? AppColors.primary.withValues(alpha: 0.65)
        : AppColors.border;

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: corBorda),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 38,
                height: 38,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: AppColors.primary.withValues(alpha: 0.14),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  '${indice + 1}'.padLeft(2, '0'),
                  style: const TextStyle(
                    color: AppColors.primary,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      exercicio.nome,
                      style: const TextStyle(
                        color: AppColors.textPrimary,
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    if ((exercicio.grupoMuscular ?? '').isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Text(
                        exercicio.grupoMuscular!,
                        style: const TextStyle(
                          color: AppColors.textSecondary,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              Checkbox(
                value: draft.concluido,
                activeColor: AppColors.primary,
                onChanged: _ocupado
                    ? null
                    : (valor) {
                        setState(() {
                          draft.concluido = valor ?? false;
                          draft.alterado = true;
                          draft.salvo = false;
                        });
                      },
              ),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: AppColors.surfaceElevated,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Wrap(
              spacing: 12,
              runSpacing: 5,
              children: [
                Text(
                  '${exercicio.series} séries × ${exercicio.repeticoes} reps',
                  style: const TextStyle(
                    color: AppColors.textPrimary,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                if (exercicio.cargaKg != null)
                  Text(
                    'Carga prevista: ${exercicio.cargaKg} kg',
                    style: const TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 12,
                    ),
                  ),
                if (exercicio.descansoSegundos != null)
                  Text(
                    'Descanso: ${exercicio.descansoSegundos}s',
                    style: const TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 12,
                    ),
                  ),
              ],
            ),
          ),
          if (exercicio.descansoSegundos case final int descanso
              when descanso > 0) ...[
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: () => showModalBottomSheet<void>(
                context: context,
                showDragHandle: true,
                useSafeArea: true,
                isScrollControlled: true,
                builder: (_) => DescansoTreino(segundos: descanso),
              ),
              icon: const Icon(Icons.timer_outlined),
              label: const Text('Iniciar descanso'),
            ),
          ],
          const SizedBox(height: 14),
          Row(
            children: [
              _campo(
                rotulo: 'Séries feitas',
                controller: draft.seriesController,
                teclado: TextInputType.number,
                onChanged: (_) => _marcarAlterado(draft),
              ),
              const SizedBox(width: 8),
              _campo(
                rotulo: 'Repetições',
                controller: draft.repeticoesController,
                teclado: TextInputType.text,
                onChanged: (_) => _marcarAlterado(draft),
              ),
              const SizedBox(width: 8),
              _campo(
                rotulo: 'Carga (kg)',
                controller: draft.cargaController,
                teclado: const TextInputType.numberWithOptions(decimal: true),
                onChanged: (_) => _marcarAlterado(draft),
              ),
            ],
          ),
          const SizedBox(height: 10),
          TextField(
            enabled: !_ocupado,
            controller: draft.observacoesController,
            onChanged: (_) => _marcarAlterado(draft),
            minLines: 1,
            maxLines: 2,
            decoration: const InputDecoration(
              labelText: 'Observações (opcional)',
              isDense: true,
            ),
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              onPressed: _ocupado ? null : () => _salvarExercicio(draft),
              icon: draft.salvando
                  ? const SizedBox(
                      width: 17,
                      height: 17,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : Icon(
                      draft.salvo
                          ? Icons.check_circle_outline_rounded
                          : Icons.save_outlined,
                    ),
              label: Text(
                draft.salvando
                    ? 'Salvando...'
                    : draft.salvo
                    ? 'Progresso salvo'
                    : 'Salvar exercício',
              ),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final nomeTreino = widget.execucao.treino?.nome ?? 'Treino';
    final objetivo = widget.execucao.treino?.objetivo;

    return PopScope(
      canPop: !_ocupado && !_exercicios.any((item) => item.alterado),
      onPopInvokedWithResult: (saiu, _) {
        if (!saiu && !_ocupado) _confirmarSaida();
      },
      child: Scaffold(
        appBar: AppBar(title: const Text('Treino em andamento')),
        body: SafeArea(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
            children: [
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [AppColors.surfaceElevated, AppColors.surface],
                  ),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: AppColors.border),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Row(
                      children: [
                        Icon(
                          Icons.fitness_center_rounded,
                          color: AppColors.primary,
                          size: 18,
                        ),
                        SizedBox(width: 8),
                        Text(
                          'SESSÃO ATIVA',
                          style: TextStyle(
                            color: AppColors.primary,
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1.2,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 14),
                    Text(
                      nomeTreino,
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    if ((objetivo ?? '').isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text(
                        objetivo!,
                        style: const TextStyle(
                          color: AppColors.textSecondary,
                          height: 1.4,
                        ),
                      ),
                    ],
                    const SizedBox(height: 18),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Progresso do treino',
                          style: TextStyle(
                            color: AppColors.textSecondary,
                            fontSize: 13,
                          ),
                        ),
                        Text(
                          '$_concluidos/${_exercicios.length}',
                          style: const TextStyle(
                            color: AppColors.textPrimary,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 9),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(20),
                      child: LinearProgressIndicator(
                        value: _progresso,
                        minHeight: 8,
                        backgroundColor: AppColors.border,
                        color: AppColors.primary,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Exercícios',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                  ),
                  Text(
                    '${_exercicios.length} no total',
                    style: const TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 12,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              if (_exercicios.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 28),
                  child: Text(
                    'Este treino não possui exercícios cadastrados.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: AppColors.textSecondary),
                  ),
                )
              else
                for (var indice = 0; indice < _exercicios.length; indice++)
                  _cartaoExercicio(_exercicios[indice], indice),
              const SizedBox(height: 8),
            ],
          ),
        ),
        bottomNavigationBar: SafeArea(
          child: Container(
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
            decoration: const BoxDecoration(
              color: AppColors.background,
              border: Border(top: BorderSide(color: AppColors.border)),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                FilledButton.icon(
                  onPressed: _ocupado || _exercicios.isEmpty
                      ? null
                      : _finalizarTreino,
                  icon: _finalizando
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: AppColors.textOnPrimary,
                          ),
                        )
                      : const Icon(Icons.flag_rounded),
                  label: Text(
                    _finalizando ? 'Finalizando...' : 'Finalizar treino',
                  ),
                ),
                const SizedBox(height: 4),
                TextButton(
                  onPressed: _ocupado ? null : _cancelarTreino,
                  style: TextButton.styleFrom(
                    foregroundColor: AppColors.textSecondary,
                  ),
                  child: Text(
                    _cancelando ? 'Cancelando...' : 'Cancelar execução',
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ExercicioDraft {
  _ExercicioDraft(this.item)
    : seriesController = TextEditingController(
        text: item.seriesRealizadas?.toString() ?? '',
      ),
      repeticoesController = TextEditingController(
        text: item.repeticoesRealizadas ?? '',
      ),
      cargaController = TextEditingController(
        text: item.cargaKg?.toString() ?? '',
      ),
      observacoesController = TextEditingController(
        text: item.observacoes ?? '',
      ),
      concluido = item.concluido;

  final ExecucaoExercicioModel item;
  final TextEditingController seriesController;
  final TextEditingController repeticoesController;
  final TextEditingController cargaController;
  final TextEditingController observacoesController;

  bool concluido;
  bool salvando = false;
  bool salvo = false;
  bool alterado = false;

  Map<String, dynamic> toPayload() {
    final seriesTexto = seriesController.text.trim();
    final series = int.tryParse(seriesTexto);
    if (seriesTexto.isNotEmpty &&
        (series == null || series < 0 || series > 100)) {
      throw ApiException(
        code: 'SERIES_INVALIDAS',
        message: 'Informe de 0 a 100 séries para ${item.exercicio.nome}.',
      );
    }

    final cargaTexto = cargaController.text.trim().replaceAll(',', '.');
    final carga = double.tryParse(cargaTexto);
    if (cargaTexto.isNotEmpty &&
        (carga == null || !carga.isFinite || carga < 0 || carga > 2000)) {
      throw ApiException(
        code: 'CARGA_INVALIDA',
        message: 'Informe uma carga válida para ${item.exercicio.nome}.',
      );
    }

    final repeticoes = repeticoesController.text.trim();
    final observacoes = observacoesController.text.trim();
    if (repeticoes.length > 100 || observacoes.length > 1000) {
      throw ApiException(
        code: 'TEXTO_LONGO',
        message:
            'Resuma as repetições ou observações de ${item.exercicio.nome}.',
      );
    }

    return {
      'treinoExercicioId': item.treinoExercicioId,
      'concluido': concluido,
      'seriesRealizadas': series,
      'repeticoesRealizadas': repeticoes.isEmpty ? null : repeticoes,
      'cargaKg': carga,
      'observacoes': observacoes.isEmpty ? null : observacoes,
    };
  }

  void dispose() {
    seriesController.dispose();
    repeticoesController.dispose();
    cargaController.dispose();
    observacoesController.dispose();
  }
}
