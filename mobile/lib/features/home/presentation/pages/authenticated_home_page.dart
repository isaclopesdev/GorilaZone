import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/features/auth/data/models/login_response_model.dart';
import 'package:gorilazone_app/features/auth/data/models/sessao_atual_model.dart';
import 'package:gorilazone_app/features/treinos/presentation/widgets/treinos_aluno.dart';

class AuthenticatedHomePage extends StatelessWidget {
  AuthenticatedHomePage({
    required LoginResponseModel login,
    required this.onLogout,
    super.key,
  }) : usuario = login.usuario,
       academias = login.academias;

  AuthenticatedHomePage.fromSessao({
    required SessaoAtualModel sessao,
    required this.onLogout,
    super.key,
  }) : usuario = sessao.usuario,
       academias = sessao.academias;

  final UsuarioAutenticadoModel usuario;
  final List<AcademiaVinculadaModel> academias;
  final Future<void> Function() onLogout;

  @override
  Widget build(BuildContext context) {
    final nomeCompleto = usuario.nome.trim();

    final primeiroNome = nomeCompleto.isEmpty
        ? 'Aluno'
        : nomeCompleto.split(RegExp(r'\s+')).first;

    final academia = academias.isEmpty ? null : academias.first;

    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        title: Row(
          children: [
            Image.asset(
              'assets/images/logo_gorilazone.png',
              width: 36,
              height: 36,
            ),
            const SizedBox(width: 10),
            const Text(
              'GORILAZONE',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                letterSpacing: 1.2,
              ),
            ),
          ],
        ),
        actions: [
          _LogoutButton(onLogout: onLogout),
          const SizedBox(width: 8),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(24, 24, 24, 32),
          children: [
            Text(
              'Olá, $primeiroNome!',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: 8),
            const Text(
              'Sua jornada de evolução começa aqui.',
              style: TextStyle(color: AppColors.textSecondary, fontSize: 15),
            ),
            const SizedBox(height: 28),
            Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: AppColors.success.withValues(alpha: 0.12),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: AppColors.success.withValues(alpha: 0.45),
                ),
              ),
              child: const Row(
                children: [
                  Icon(
                    Icons.verified_user_rounded,
                    color: AppColors.success,
                    size: 30,
                  ),
                  SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Sessão autenticada',
                          style: TextStyle(
                            color: AppColors.textPrimary,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        SizedBox(height: 4),
                        Text(
                          'Aplicativo conectado ao backend GorilaZone.',
                          style: TextStyle(
                            color: AppColors.textSecondary,
                            height: 1.35,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: AppColors.border),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'SEU ACESSO',
                    style: TextStyle(
                      color: AppColors.primary,
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1.2,
                    ),
                  ),
                  const SizedBox(height: 18),
                  _InformationRow(
                    icon: Icons.person_outline_rounded,
                    label: 'Usuário',
                    value: usuario.nome,
                  ),
                  const SizedBox(height: 16),
                  _InformationRow(
                    icon: Icons.alternate_email_rounded,
                    label: 'E-mail',
                    value: usuario.email,
                  ),
                  const SizedBox(height: 16),
                  _InformationRow(
                    icon: Icons.fitness_center_rounded,
                    label: 'Academia',
                    value: academia?.nome ?? 'Nenhuma academia vinculada',
                  ),
                  const SizedBox(height: 16),
                  _InformationRow(
                    icon: Icons.badge_outlined,
                    label: 'Perfil',
                    value: academia?.papel ?? 'Não definido',
                  ),
                ],
              ),
            ),
            if (academia?.papel.toUpperCase() == 'ALUNO') ...[
              const SizedBox(height: 28),
              const TreinosAluno(),
            ],
          ],
        ),
      ),
    );
  }
}

class _LogoutButton extends StatefulWidget {
  const _LogoutButton({required this.onLogout});

  final Future<void> Function() onLogout;

  @override
  State<_LogoutButton> createState() => _LogoutButtonState();
}

class _LogoutButtonState extends State<_LogoutButton> {
  bool _carregando = false;

  Future<void> _confirmarLogout() async {
    if (_carregando) {
      return;
    }

    final confirmou = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          title: const Text('Sair da conta?'),
          content: const Text(
            'Sua sessão será encerrada neste dispositivo. '
            'Para entrar novamente, será necessário informar seu e-mail e senha.',
          ),
          actions: [
            TextButton(
              onPressed: () {
                Navigator.of(dialogContext).pop(false);
              },
              child: const Text('Cancelar'),
            ),
            TextButton(
              onPressed: () {
                Navigator.of(dialogContext).pop(true);
              },
              style: TextButton.styleFrom(foregroundColor: AppColors.danger),
              child: const Text('Sair'),
            ),
          ],
        );
      },
    );

    if (confirmou != true || !mounted) {
      return;
    }

    setState(() {
      _carregando = true;
    });

    try {
      await widget.onLogout();
    } catch (error) {
      if (!mounted) {
        return;
      }

      setState(() {
        _carregando = false;
      });

      final mensagem = error is ApiException
          ? error.message
          : 'Não foi possível encerrar sua sessão. Tente novamente.';

      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(mensagem)));
    }
  }

  @override
  Widget build(BuildContext context) {
    return IconButton(
      onPressed: _carregando ? null : _confirmarLogout,
      tooltip: 'Sair',
      icon: _carregando
          ? const SizedBox(
              width: 21,
              height: 21,
              child: CircularProgressIndicator(
                strokeWidth: 2.3,
                color: AppColors.primary,
              ),
            )
          : const Icon(Icons.logout_rounded),
    );
  }
}

class _InformationRow extends StatelessWidget {
  const _InformationRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, color: AppColors.primary, size: 22),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(
                  color: AppColors.textSecondary,
                  fontSize: 12,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                value,
                style: const TextStyle(
                  color: AppColors.textPrimary,
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
