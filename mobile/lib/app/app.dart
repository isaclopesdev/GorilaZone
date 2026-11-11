import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:gorilazone_app/core/widgets/gz_motion.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/core/storage/token_storage.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/core/theme/app_theme.dart';
import 'package:gorilazone_app/features/aluno/data/aluno_service.dart';
import 'package:gorilazone_app/features/treinos/data/services/treinos_service.dart';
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
  final _navigator = GlobalKey<NavigatorState>();
  late final AuthService _authService;
  late final AlunoService _alunoService;
  late final TreinosService _treinosService;

  late Future<SessaoAtualModel?> _restauracaoDaSessao;

  @override
  void initState() {
    super.initState();

    final tokenStorage = TokenStorage();
    final apiClient = ApiClient(
      tokenStorage: tokenStorage,
      onSessaoExpirada: _voltarAoInicio,
    );

    _authService = AuthService(apiClient, tokenStorage);
    _alunoService = AlunoService(apiClient);
    _treinosService = TreinosService(apiClient);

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
    await _authService.encerrarSessao(aposLimpezaLocal: _voltarAoInicio);
  }

  void _voltarAoInicio() {
    if (!mounted) return;
    _navigator.currentState?.popUntil((route) => route.isFirst);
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
      navigatorKey: _navigator,
      theme: AppTheme.dark,
      locale: const Locale('pt', 'BR'),
      supportedLocales: const [Locale('pt', 'BR')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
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

          return AuthenticatedHomePage(
            key: ValueKey(sessao.academiaAtual.membroId),
            sessao: sessao,
            authService: _authService,
            alunoService: _alunoService,
            treinosService: _treinosService,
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
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: GzAparecer(
            child: SizedBox(
              width: 248,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Image.asset(
                    'assets/images/logo_gorilazone.png',
                    width: 100,
                    height: 100,
                    excludeFromSemantics: true,
                  ),
                  const SizedBox(height: 12),
                  Text(
                    'GORILAZONE',
                    style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                      fontFamily: 'Barlow Condensed',
                      letterSpacing: 4,
                    ),
                  ),
                  const SizedBox(height: 28),
                  if (!MediaQuery.disableAnimationsOf(context))
                    const LinearProgressIndicator(
                      semanticsLabel: 'Verificando sua sessão',
                      color: AppColors.primary,
                      backgroundColor: AppColors.surfaceElevated,
                    ),
                  const SizedBox(height: 14),
                  Semantics(
                    liveRegion: true,
                    child: const Text(
                      'Verificando sua sessão…',
                      textAlign: TextAlign.center,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    ),
  );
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
