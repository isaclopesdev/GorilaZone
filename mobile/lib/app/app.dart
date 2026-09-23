import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/core/storage/token_storage.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/core/theme/app_theme.dart';
import 'package:gorilazone_app/features/auth/data/models/sessao_atual_model.dart';
import 'package:gorilazone_app/features/auth/data/services/auth_service.dart';
import 'package:gorilazone_app/features/auth/presentation/pages/welcome_page.dart';
import 'package:gorilazone_app/features/home/presentation/pages/authenticated_home_page.dart';

class GorilaZoneApp extends StatefulWidget {
  const GorilaZoneApp({super.key});

  @override
  State<GorilaZoneApp> createState() => _GorilaZoneAppState();
}

class _GorilaZoneAppState extends State<GorilaZoneApp> {
  late final AuthService _authService;

  late Future<SessaoAtualModel?> _restauracaoDaSessao;

  @override
  void initState() {
    super.initState();

    final tokenStorage = TokenStorage();
    final apiClient = ApiClient(tokenStorage: tokenStorage);

    _authService = AuthService(apiClient, tokenStorage);

    _restauracaoDaSessao = _authService.restaurarSessao();
  }

  void _tentarRestaurarNovamente() {
    setState(() {
      _restauracaoDaSessao = _authService.restaurarSessao();
    });
  }

  void _autenticacaoConcluida() {
    _tentarRestaurarNovamente();
  }

  Future<void> _encerrarSessao() async {
    await _authService.encerrarSessao();

    if (!mounted) {
      return;
    }

    setState(() {
      _restauracaoDaSessao = Future<SessaoAtualModel?>.value(null);
    });
  }

  String _obterMensagemErro(Object? error) {
    if (error is ApiException) {
      return error.message;
    }

    return 'Não foi possível verificar sua sessão. '
        'Confira sua conexão e tente novamente.';
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'GorilaZone',
      theme: AppTheme.dark,
      home: FutureBuilder<SessaoAtualModel?>(
        future: _restauracaoDaSessao,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const _SessionLoadingPage();
          }

          if (snapshot.hasError) {
            return _SessionErrorPage(
              message: _obterMensagemErro(snapshot.error),
              onRetry: _tentarRestaurarNovamente,
            );
          }

          final sessao = snapshot.data;

          if (sessao == null) {
            return WelcomePage(
              authService: _authService,
              onLoginSuccess: _autenticacaoConcluida,
            );
          }

          return AuthenticatedHomePage.fromSessao(
            sessao: sessao,
            onLogout: _encerrarSessao,
          );
        },
      ),
    );
  }
}

class _SessionLoadingPage extends StatelessWidget {
  const _SessionLoadingPage();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Image.asset(
                'assets/images/logo_gorilazone.png',
                width: 88,
                height: 88,
              ),
              const SizedBox(height: 24),
              const CircularProgressIndicator(color: AppColors.primary),
              const SizedBox(height: 18),
              const Text(
                'Verificando sua sessão...',
                style: TextStyle(color: AppColors.textSecondary, fontSize: 14),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SessionErrorPage extends StatelessWidget {
  const _SessionErrorPage({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.cloud_off_rounded,
                  color: AppColors.primary,
                  size: 64,
                ),
                const SizedBox(height: 20),
                Text(
                  'Não foi possível verificar sua sessão',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 12),
                Text(
                  message,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: AppColors.textSecondary,
                    height: 1.4,
                  ),
                ),
                const SizedBox(height: 28),
                FilledButton.icon(
                  onPressed: onRetry,
                  icon: const Icon(Icons.refresh_rounded),
                  label: const Text('Tentar novamente'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
