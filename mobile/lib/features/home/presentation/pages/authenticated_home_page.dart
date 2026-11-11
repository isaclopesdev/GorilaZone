import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/core/widgets/gz_motion.dart';
import 'package:gorilazone_app/features/auth/data/services/auth_service.dart';
import 'package:gorilazone_app/features/aluno/data/aluno_service.dart';
import 'package:gorilazone_app/features/aluno/presentation/aluno_ui.dart';
import 'package:gorilazone_app/features/aluno/presentation/avisos_aluno_page.dart';
import 'package:gorilazone_app/features/aluno/presentation/evolucao_aluno_page.dart';
import 'package:gorilazone_app/features/aluno/presentation/perfil_aluno_page.dart';
import 'package:gorilazone_app/features/aluno/presentation/presenca_aluno_page.dart';
import 'package:gorilazone_app/features/auth/data/models/sessao_atual_model.dart';
import 'package:gorilazone_app/features/home/presentation/pages/inicio_aluno.dart';
import 'package:gorilazone_app/features/treinos/data/services/treinos_service.dart';
import 'package:gorilazone_app/features/treinos/presentation/widgets/treinos_aluno.dart';

class AuthenticatedHomePage extends StatefulWidget {
  const AuthenticatedHomePage({
    super.key,
    required this.sessao,
    required this.alunoService,
    required this.authService,
    required this.treinosService,
    required this.onLogout,
  });

  final SessaoAtualModel sessao;
  final AlunoService alunoService;
  final AuthService authService;
  final TreinosService treinosService;
  final Future<void> Function() onLogout;

  @override
  State<AuthenticatedHomePage> createState() => _AuthenticatedHomePageState();
}

enum _Aba { inicio, treinos, presenca, evolucao, perfil }

class _AuthenticatedHomePageState extends State<AuthenticatedHomePage> {
  _Aba _aba = _Aba.inicio;
  bool _somenteHoje = true;
  late String _nome = widget.sessao.usuario.nome;
  late Future<CaixaDeAvisos> _caixa = widget.alunoService.listarAvisos(
    1,
    limite: 1,
  );

  void _abrir(_Aba aba) => setState(() => _aba = aba);

  Future<void> _abrirAvisos() async {
    await abrirTelaGz<void>(
      context,
      AvisosAlunoPage(service: widget.alunoService),
    );
    if (mounted) {
      setState(() {
        _caixa = widget.alunoService.listarAvisos(1, limite: 1);
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final academia = widget.sessao.academiaAtual;
    final acessoAluno = academia.papel == 'ALUNO';
    return Scaffold(
      appBar: AppBar(
        titleSpacing: 18,
        title: Row(
          children: [
            Image.asset(
              'assets/images/logo_gorilazone.png',
              width: 36,
              height: 36,
              excludeFromSemantics: true,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                academia.nome,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.titleMedium,
              ),
            ),
          ],
        ),
        actions: [
          if (acessoAluno)
            IconButton(
              tooltip: 'Avisos da academia',
              onPressed: _abrirAvisos,
              icon: FutureBuilder<CaixaDeAvisos>(
                future: _caixa,
                builder: (context, snapshot) {
                  final novos = snapshot.data?.naoLidos ?? 0;
                  const sino = Icon(Icons.notifications_none_rounded);
                  return novos > 0
                      ? Badge.count(count: novos, child: sino)
                      : sino;
                },
              ),
            ),
          const SizedBox(width: 10),
        ],
      ),
      body: SafeArea(
        bottom: !acessoAluno,
        child: !acessoAluno
            ? _perfil()
            : GzAparecer(
                key: ValueKey(_aba),
                child: switch (_aba) {
                  _Aba.inicio => InicioAluno(
                    nome: _nome,
                    treinosService: widget.treinosService,
                    onTreinos: (hoje) => setState(() {
                      _somenteHoje = hoje;
                      _aba = _Aba.treinos;
                    }),
                    onPresenca: () => _abrir(_Aba.presenca),
                    onAvisos: _abrirAvisos,
                  ),
                  _Aba.treinos => AlunoConteudo(
                    filhos: [
                      TreinosAluno(
                        service: widget.treinosService,
                        somenteHoje: _somenteHoje,
                      ),
                    ],
                  ),
                  _Aba.presenca => PresencaAlunoPage(
                    service: widget.alunoService,
                  ),
                  _Aba.evolucao => EvolucaoAlunoPage(
                    service: widget.alunoService,
                  ),
                  _Aba.perfil => _perfil(),
                },
              ),
      ),
      bottomNavigationBar: acessoAluno
          ? NavigationBar(
              height: 68,
              selectedIndex: _aba.index,
              onDestinationSelected: (indice) => _abrir(_Aba.values[indice]),
              backgroundColor: AppColors.surface,
              indicatorColor: const Color(0xFF513519),
              labelTextStyle: WidgetStateProperty.resolveWith(
                (estados) => TextStyle(
                  fontSize: 10,
                  fontWeight: estados.contains(WidgetState.selected)
                      ? FontWeight.w800
                      : FontWeight.w600,
                ),
              ),
              destinations: const [
                NavigationDestination(
                  icon: Icon(Icons.home_outlined),
                  selectedIcon: Icon(Icons.home_rounded),
                  label: 'Início',
                ),
                NavigationDestination(
                  icon: Icon(Icons.fitness_center_rounded),
                  label: 'Treinos',
                ),
                NavigationDestination(
                  icon: Icon(Icons.qr_code_2_rounded),
                  label: 'Presença',
                ),
                NavigationDestination(
                  icon: Icon(Icons.show_chart_rounded),
                  label: 'Evolução',
                ),
                NavigationDestination(
                  icon: Icon(Icons.person_outline_rounded),
                  selectedIcon: Icon(Icons.person_rounded),
                  label: 'Perfil',
                ),
              ],
            )
          : null,
    );
  }

  PerfilAlunoPage _perfil() => PerfilAlunoPage(
    sessao: widget.sessao,
    service: widget.alunoService,
    authService: widget.authService,
    nome: _nome,
    onNomeAlterado: (nome) => setState(() => _nome = nome),
    onLogout: widget.onLogout,
  );
}
