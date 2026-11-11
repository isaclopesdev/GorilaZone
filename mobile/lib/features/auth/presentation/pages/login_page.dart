import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/widgets/gz_motion.dart';
import 'package:gorilazone_app/features/auth/presentation/pages/conta_pages.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/features/auth/data/services/auth_service.dart';
import 'package:gorilazone_app/features/auth/presentation/controllers/login_controller.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({
    required this.authService,
    required this.onLoginSuccess,
    super.key,
  });

  final AuthService authService;
  final VoidCallback onLoginSuccess;

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _senhaController = TextEditingController();
  final _senhaFocusNode = FocusNode();

  late final LoginController _loginController;

  bool _ocultarSenha = true;

  @override
  void initState() {
    super.initState();

    _loginController = LoginController(widget.authService);
    _loginController.addListener(_atualizarTela);
  }

  @override
  void dispose() {
    _loginController
      ..removeListener(_atualizarTela)
      ..dispose();

    _emailController.dispose();
    _senhaController.dispose();
    _senhaFocusNode.dispose();

    super.dispose();
  }

  void _atualizarTela() {
    if (mounted) {
      setState(() {});
    }
  }

  String? _validarEmail(String? valor) {
    final email = valor?.trim() ?? '';

    if (email.isEmpty) {
      return 'Informe seu e-mail.';
    }

    final formatoValido = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email);

    if (!formatoValido) {
      return 'Informe um e-mail válido.';
    }

    return null;
  }

  String? _validarSenha(String? valor) {
    if (valor == null || valor.isEmpty) {
      return 'Informe sua senha.';
    }

    return null;
  }

  Future<void> _recuperar() async {
    final email = await abrirTelaGz<String>(
      context,
      FormularioContaPage(
        authService: widget.authService,
        modo: ModoConta.recuperarSenha,
        emailInicial: _emailController.text,
      ),
    );
    if (!mounted || email == null) return;
    _emailController.text = email;
    _senhaController.clear();
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Senha redefinida. Entre com a senha nova.'),
      ),
    );
  }

  Future<void> _entrar() async {
    if (_loginController.carregando) {
      return;
    }

    final formularioValido = _formKey.currentState?.validate() ?? false;

    if (!formularioValido) {
      return;
    }

    FocusManager.instance.primaryFocus?.unfocus();

    final email = _emailController.text;
    final senha = _senhaController.text;
    var resultado = await _loginController.entrar(email: email, senha: senha);

    if (!mounted) return;
    final academias = _loginController.academiasDisponiveis;
    if (resultado == null && academias.isNotEmpty) {
      final slug = await showModalBottomSheet<String>(
        context: context,
        isScrollControlled: true,
        useSafeArea: true,
        showDragHandle: true,
        builder: (context) => SizedBox(
          height: MediaQuery.sizeOf(context).height * 0.55,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
            children: [
              Text(
                'Escolha sua academia',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 12),
              for (final academia in academias)
                ListTile(
                  leading: const Icon(Icons.fitness_center_rounded),
                  title: Text(academia.nome),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => Navigator.pop(context, academia.slug),
                ),
            ],
          ),
        ),
      );
      if (!mounted || slug == null) return;
      resultado = await _loginController.entrar(
        email: email,
        senha: senha,
        academiaSlug: slug,
      );
    }

    if (!mounted || resultado == null) return;

    widget.onLoginSuccess();

    if (!mounted) {
      return;
    }

    Navigator.of(context).popUntil((route) => route.isFirst);
  }

  @override
  Widget build(BuildContext context) {
    final carregando = _loginController.carregando;
    final mensagemErro = _loginController.mensagemErro;

    return PopScope(
      canPop: !carregando,
      child: Scaffold(
        body: SafeArea(
          child: LayoutBuilder(
            builder: (context, constraints) {
              return GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () {
                  FocusManager.instance.primaryFocus?.unfocus();
                },
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(24, 16, 24, 28),
                  child: ConstrainedBox(
                    constraints: BoxConstraints(
                      minHeight: constraints.maxHeight - 44,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        IconButton(
                          onPressed: carregando
                              ? null
                              : () => Navigator.of(context).pop(),
                          tooltip: 'Voltar',
                          style: IconButton.styleFrom(
                            backgroundColor: AppColors.surface,
                            foregroundColor: AppColors.textPrimary,
                          ),
                          icon: const Icon(Icons.arrow_back_rounded),
                        ),
                        const SizedBox(height: 28),
                        Center(
                          child: Column(
                            children: [
                              Image.asset(
                                'assets/images/logo_gorilazone.png',
                                width: 76,
                                height: 76,
                                fit: BoxFit.contain,
                              ),
                              const SizedBox(height: 12),
                              const Text(
                                'GORILAZONE',
                                style: TextStyle(
                                  color: AppColors.textPrimary,
                                  fontSize: 20,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 1.8,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 36),
                        Text(
                          'Bem-vindo de volta',
                          style: Theme.of(context).textTheme.headlineMedium,
                        ),
                        const SizedBox(height: 8),
                        const Text(
                          'Entre com os dados cadastrados pela sua academia.',
                          style: TextStyle(
                            color: AppColors.textSecondary,
                            fontSize: 15,
                            height: 1.4,
                          ),
                        ),
                        const SizedBox(height: 24),
                        Container(
                          padding: const EdgeInsets.all(20),
                          decoration: BoxDecoration(
                            color: AppColors.surface,
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(color: AppColors.border),
                          ),
                          child: Form(
                            key: _formKey,
                            child: AutofillGroup(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  TextFormField(
                                    controller: _emailController,
                                    enabled: !carregando,
                                    keyboardType: TextInputType.emailAddress,
                                    textInputAction: TextInputAction.next,
                                    textCapitalization: TextCapitalization.none,
                                    autocorrect: false,
                                    enableSuggestions: false,
                                    autofillHints: const [AutofillHints.email],
                                    decoration: const InputDecoration(
                                      labelText: 'E-mail',
                                      hintText: 'seuemail@exemplo.com',
                                      prefixIcon: Icon(
                                        Icons.alternate_email_rounded,
                                      ),
                                    ),
                                    validator: _validarEmail,
                                    onChanged: (_) {
                                      _loginController.limparErro();
                                    },
                                    onFieldSubmitted: (_) {
                                      _senhaFocusNode.requestFocus();
                                    },
                                  ),
                                  const SizedBox(height: 16),
                                  TextFormField(
                                    controller: _senhaController,
                                    focusNode: _senhaFocusNode,
                                    enabled: !carregando,
                                    obscureText: _ocultarSenha,
                                    textInputAction: TextInputAction.done,
                                    autocorrect: false,
                                    enableSuggestions: false,
                                    autofillHints: const [
                                      AutofillHints.password,
                                    ],
                                    decoration: InputDecoration(
                                      labelText: 'Senha',
                                      prefixIcon: const Icon(
                                        Icons.lock_outline_rounded,
                                      ),
                                      suffixIcon: IconButton(
                                        tooltip: _ocultarSenha
                                            ? 'Mostrar senha'
                                            : 'Ocultar senha',
                                        onPressed: () {
                                          setState(() {
                                            _ocultarSenha = !_ocultarSenha;
                                          });
                                        },
                                        icon: Icon(
                                          _ocultarSenha
                                              ? Icons.visibility_outlined
                                              : Icons.visibility_off_outlined,
                                        ),
                                      ),
                                    ),
                                    validator: _validarSenha,
                                    onChanged: (_) {
                                      _loginController.limparErro();
                                    },
                                    onFieldSubmitted: (_) {
                                      if (!carregando) {
                                        _entrar();
                                      }
                                    },
                                  ),
                                  if (mensagemErro != null) ...[
                                    const SizedBox(height: 16),
                                    Container(
                                      padding: const EdgeInsets.all(14),
                                      decoration: BoxDecoration(
                                        color: AppColors.danger.withValues(
                                          alpha: 0.12,
                                        ),
                                        borderRadius: BorderRadius.circular(12),
                                        border: Border.all(
                                          color: AppColors.danger.withValues(
                                            alpha: 0.45,
                                          ),
                                        ),
                                      ),
                                      child: Row(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          const Icon(
                                            Icons.error_outline_rounded,
                                            color: AppColors.danger,
                                            size: 21,
                                          ),
                                          const SizedBox(width: 10),
                                          Expanded(
                                            child: Text(
                                              mensagemErro,
                                              style: const TextStyle(
                                                color: AppColors.textPrimary,
                                                height: 1.35,
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                  const SizedBox(height: 22),
                                  FilledButton(
                                    onPressed: carregando ? null : _entrar,
                                    child: carregando
                                        ? const SizedBox(
                                            width: 22,
                                            height: 22,
                                            child: CircularProgressIndicator(
                                              strokeWidth: 2.5,
                                              color: AppColors.textOnPrimary,
                                            ),
                                          )
                                        : const Row(
                                            mainAxisAlignment:
                                                MainAxisAlignment.center,
                                            children: [
                                              Icon(Icons.login_rounded),
                                              SizedBox(width: 10),
                                              Text('Entrar'),
                                            ],
                                          ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 8),
                        Center(
                          child: TextButton(
                            onPressed: carregando ? null : _recuperar,
                            child: const Text('Esqueci minha senha'),
                          ),
                        ),
                        Center(
                          child: TextButton(
                            onPressed: carregando
                                ? null
                                : () => Navigator.of(context).pop(),
                            child: const Text(
                              'Ainda não ativou seu acesso? Voltar',
                            ),
                          ),
                        ),
                        const SizedBox(height: 12),
                        const Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(
                              Icons.shield_outlined,
                              color: AppColors.textSecondary,
                              size: 17,
                            ),
                            SizedBox(width: 7),
                            Flexible(
                              child: Text(
                                'Sua sessão é protegida neste dispositivo.',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  color: AppColors.textSecondary,
                                  fontSize: 12,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ),
      ),
    );
  }
}
