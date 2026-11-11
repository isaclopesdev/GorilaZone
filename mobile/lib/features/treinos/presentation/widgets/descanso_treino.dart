import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';

class DescansoTreino extends StatefulWidget {
  const DescansoTreino({super.key, required this.segundos});

  final int segundos;

  @override
  State<DescansoTreino> createState() => _DescansoTreinoState();
}

class _DescansoTreinoState extends State<DescansoTreino> {
  final _relogio = Stopwatch();
  late final Timer _timer;
  late int _restante = widget.segundos;

  @override
  void initState() {
    super.initState();
    _relogio.start();
    _timer = Timer.periodic(const Duration(milliseconds: 200), (_) {
      final segundos = math.max(
        0,
        widget.segundos - _relogio.elapsed.inSeconds,
      );
      if (segundos == _restante) return;
      setState(() => _restante = segundos);
      if (segundos == 0) {
        _timer.cancel();
        unawaited(HapticFeedback.mediumImpact());
      }
    });
  }

  @override
  void dispose() {
    _timer.cancel();
    _relogio.stop();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final minutos = (_restante ~/ 60).toString().padLeft(2, '0');
    final segundos = (_restante % 60).toString().padLeft(2, '0');
    final completo = _restante == 0;
    final duracao = MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 230);
    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(24, 4, 24, 28),
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  completo ? 'Hora da próxima série' : 'Descanso entre séries',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 22),
                Center(
                  child: SizedBox.square(
                    dimension: 122,
                    child: Stack(
                      alignment: Alignment.center,
                      fit: StackFit.expand,
                      children: [
                        ExcludeSemantics(
                          child: TweenAnimationBuilder<double>(
                            duration: duracao,
                            tween: Tween(end: _restante / widget.segundos),
                            builder: (context, progresso, _) =>
                                CircularProgressIndicator(
                                  value: completo ? 1 : progresso,
                                  strokeWidth: 5,
                                  backgroundColor: AppColors.border,
                                  color: completo
                                      ? AppColors.success
                                      : AppColors.primary,
                                ),
                          ),
                        ),
                        Center(
                          child: Text(
                            '$minutos:$segundos',
                            style: const TextStyle(
                              color: AppColors.textPrimary,
                              fontSize: 28,
                              fontWeight: FontWeight.w800,
                              fontFeatures: [FontFeature.tabularFigures()],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 22),
                FilledButton(
                  onPressed: () => Navigator.pop(context),
                  child: Text(
                    completo ? 'Voltar ao exercício' : 'Encerrar descanso',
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
