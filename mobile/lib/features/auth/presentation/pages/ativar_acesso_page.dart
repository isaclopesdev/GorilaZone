import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/features/auth/data/services/auth_service.dart';
import 'package:gorilazone_app/features/auth/presentation/pages/login_page.dart';

class AtivarAcessoPage extends StatefulWidget {
  const AtivarAcessoPage({
    required this.authService,
    required this.onLoginSuccess,
    super.key,
  });

  final AuthService authService;
  final VoidCallback onLoginSuccess;

  @override
  State<AtivarAcessoPage> createState() => _AtivarAcessoPageState();
}

class _AtivarAcessoPageState extends State<AtivarAcessoPage> {
  final _form = GlobalKey<FormState>();
  final _codigo = TextEditingController();
  final _senha = TextEditingController();
  final _confirmacao = TextEditingController();
  bool _jaTenhoSenha = false;
  bool _ocultarSenha = true;
  bool _enviando = false;
  bool _ativada = false;
  String? _erro;

  @override
  void dispose() {
    _codigo.dispose();
    _senha.dispose();
    _confirmacao.dispose();
    super.dispose();
  }

  String? _validarSenha(String? valor) {
    final senha = valor ?? '';
    if (senha.length < 10 || senha.length > 128) {
      return 'Use de 10 a 128 caracteres.';
    }
    if (!RegExp(r'[a-z]').hasMatch(senha) ||
        !RegExp(r'[A-Z]').hasMatch(senha) ||
        !RegExp(r'[0-9]').hasMatch(senha)) {
      return 'Inclua maiúscula, minúscula e número.';
    }
    return null;
  }

  Future<void> _ativar() async {
    if (_enviando || _form.currentState?.validate() != true) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _enviando = true;
      _erro = null;
    });
    try {
      await widget.authService.ativarAcesso(
        codigo: _codigo.text,
        senha: _jaTenhoSenha ? null : _senha.text,
      );
      if (!mounted) return;
      _codigo.clear();
      _senha.clear();
      _confirmacao.clear();
      setState(() => _ativada = true);
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() {
        _erro = error.message;
        if (error.code == 'SENHA_JA_CADASTRADA') _jaTenhoSenha = true;
        if (error.code == 'SENHA_OBRIGATORIA') _jaTenhoSenha = false;
      });
    } catch (_) {
      if (mounted) {
        setState(() => _erro = 'Não foi possível ativar. Tente novamente.');
      }
    } finally {
      if (mounted) setState(() => _enviando = false);
    }
  }

  void _irParaLogin() {
    Navigator.of(context).pushReplacement(
      MaterialPageRoute<void>(
        builder: (_) => LoginPage(
          authService: widget.authService,
          onLoginSuccess: widget.onLoginSuccess,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: !_enviando,
      child: Scaffold(
        appBar: AppBar(title: const Text('Primeiro acesso')),
        body: SafeArea(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520),
              child: ListView(
                padding: const EdgeInsets.all(24),
                children: [
                  Icon(
                    _ativada ? Icons.check_circle_outline : Icons.key_rounded,
                    color: AppColors.accent,
                    size: 40,
                  ),
                  const SizedBox(height: 16),
                  Text(
                    _ativada ? 'Acesso ativado' : 'Ative sua conta',
                    style: Theme.of(context).textTheme.headlineLarge,
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 12),
                  Text(
                    _ativada
                        ? 'Entre com o e-mail cadastrado na sua academia e a sua senha.'
                        : 'Informe o código de 12 números entregue pela equipe da sua academia.',
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 24),
                  if (_ativada)
                    FilledButton(
                      onPressed: _irParaLogin,
                      child: const Text('Ir para o login'),
                    )
                  else
                    _campos(),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _campos() {
    return Form(
      key: _form,
      child: Column(
        children: [
          TextFormField(
            controller: _codigo,
            enabled: !_enviando,
            keyboardType: TextInputType.number,
            inputFormatters: [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(12),
            ],
            decoration: const InputDecoration(labelText: 'Código de ativação'),
            validator: (valor) =>
                valor?.length == 12 ? null : 'Informe os 12 números.',
          ),
          const SizedBox(height: 10),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            value: _jaTenhoSenha,
            onChanged: _enviando
                ? null
                : (valor) => setState(() {
                    _jaTenhoSenha = valor;
                    _erro = null;
                  }),
            title: const Text('Já tenho uma senha da GorilaZone'),
          ),
          if (!_jaTenhoSenha) ...[
            TextFormField(
              controller: _senha,
              enabled: !_enviando,
              obscureText: _ocultarSenha,
              autocorrect: false,
              enableSuggestions: false,
              decoration: InputDecoration(
                labelText: 'Nova senha',
                suffixIcon: IconButton(
                  tooltip: _ocultarSenha ? 'Mostrar senha' : 'Ocultar senha',
                  onPressed: () =>
                      setState(() => _ocultarSenha = !_ocultarSenha),
                  icon: Icon(
                    _ocultarSenha
                        ? Icons.visibility_outlined
                        : Icons.visibility_off_outlined,
                  ),
                ),
              ),
              validator: _validarSenha,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _confirmacao,
              enabled: !_enviando,
              obscureText: _ocultarSenha,
              autocorrect: false,
              enableSuggestions: false,
              decoration: const InputDecoration(labelText: 'Confirme a senha'),
              validator: (valor) =>
                  valor == _senha.text ? null : 'As senhas são diferentes.',
            ),
          ],
          if (_erro != null) ...[
            const SizedBox(height: 16),
            Semantics(liveRegion: true, child: Text(_erro!)),
          ],
          const SizedBox(height: 20),
          FilledButton(
            onPressed: _enviando ? null : _ativar,
            child: Text(_enviando ? 'Ativando…' : 'Ativar acesso'),
          ),
        ],
      ),
    );
  }
}
