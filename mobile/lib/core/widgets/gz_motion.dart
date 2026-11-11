import 'package:flutter/material.dart';

class GzAparecer extends StatelessWidget {
  const GzAparecer({super.key, required this.child, this.distance = 12});

  final Widget child;
  final double distance;

  @override
  Widget build(BuildContext context) {
    if (MediaQuery.disableAnimationsOf(context)) return child;
    return TweenAnimationBuilder<double>(
      duration: const Duration(milliseconds: 310),
      curve: Curves.easeOutCubic,
      tween: Tween(begin: 0, end: 1),
      child: child,
      builder: (context, progresso, child) => Opacity(
        opacity: progresso,
        child: Transform.translate(
          offset: Offset(0, distance * (1 - progresso)),
          child: child,
        ),
      ),
    );
  }
}

Future<T?> abrirTelaGz<T>(BuildContext context, Widget pagina) {
  final reduzido = MediaQuery.disableAnimationsOf(context);
  final duracao = reduzido ? Duration.zero : const Duration(milliseconds: 240);
  return Navigator.of(context).push<T>(
    PageRouteBuilder(
      transitionDuration: duracao,
      reverseTransitionDuration: duracao,
      pageBuilder: (_, _, _) => pagina,
      transitionsBuilder: (_, animacao, _, filho) {
        if (reduzido) return filho;
        final movimento = animacao.drive(
          CurveTween(curve: Curves.easeOutCubic),
        );
        return FadeTransition(
          opacity: movimento,
          child: SlideTransition(
            position: movimento.drive(
              Tween(begin: const Offset(0.035, 0.02), end: Offset.zero),
            ),
            child: filho,
          ),
        );
      },
    ),
  );
}
