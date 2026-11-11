import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/core/widgets/gz_motion.dart';
import 'package:gorilazone_app/features/auth/data/services/auth_service.dart';
import 'package:gorilazone_app/features/auth/presentation/pages/ativar_acesso_page.dart';
import 'package:gorilazone_app/features/auth/presentation/pages/login_page.dart';

class WelcomePage extends StatelessWidget {
  const WelcomePage({
    required this.authService,
    required this.onLoginSuccess,
    super.key,
  });

  final AuthService authService;
  final VoidCallback onLoginSuccess;

  @override
  Widget build(BuildContext context) {
    final compacta = MediaQuery.sizeOf(context).width < 360;
    return Scaffold(
      body: Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(
            'assets/images/abertura_atleta.webp',
            fit: BoxFit.cover,
            alignment: const Alignment(0.15, -0.25),
            excludeFromSemantics: true,
          ),
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  Color(0xB80B0B0B),
                  Color(0x240B0B0B),
                  AppColors.background,
                ],
                stops: [0, 0.28, 0.78],
              ),
            ),
          ),
          SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 480),
                child: GzAparecer(
                  child: CustomScrollView(
                    slivers: [
                      SliverFillRemaining(
                        hasScrollBody: false,
                        child: Padding(
                          padding: const EdgeInsets.fromLTRB(24, 16, 24, 24),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Row(
                                children: [
                                  Image.asset(
                                    'assets/images/logo_gorilazone.png',
                                    width: 46,
                                    height: 46,
                                  ),
                                  const SizedBox(width: 10),
                                  const Flexible(
                                    child: Text(
                                      'GORILAZONE',
                                      style: TextStyle(
                                        fontFamily: 'Barlow Condensed',
                                        color: AppColors.textPrimary,
                                        fontSize: 26,
                                        fontWeight: FontWeight.w600,
                                        letterSpacing: 2,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const Spacer(),
                              const SizedBox(height: 115),
                              const Text(
                                'ÁREA DO ALUNO',
                                style: TextStyle(
                                  color: AppColors.accent,
                                  fontSize: 12,
                                  letterSpacing: 2.2,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                'SEU TREINO.\nSUA EVOLUÇÃO.',
                                style: TextStyle(
                                  color: AppColors.textPrimary,
                                  fontFamily: 'Barlow Condensed',
                                  fontWeight: FontWeight.w600,
                                  fontSize: compacta ? 42 : 52,
                                  height: 0.99,
                                ),
                              ),
                              const SizedBox(height: 14),
                              const Text(
                                'Consulte as fichas do professor, registre suas cargas e acompanhe as visitas à sua academia.',
                              ),
                              const SizedBox(height: 24),
                              FilledButton.icon(
                                onPressed: () => abrirTelaGz<void>(
                                  context,
                                  LoginPage(
                                    authService: authService,
                                    onLoginSuccess: onLoginSuccess,
                                  ),
                                ),
                                icon: const Icon(Icons.arrow_forward_rounded),
                                label: const Text('Entrar'),
                              ),
                              const SizedBox(height: 12),
                              OutlinedButton.icon(
                                onPressed: () => abrirTelaGz<void>(
                                  context,
                                  AtivarAcessoPage(
                                    authService: authService,
                                    onLoginSuccess: onLoginSuccess,
                                  ),
                                ),
                                icon: const Icon(Icons.key_rounded),
                                label: const Text('Ativar meu acesso'),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
