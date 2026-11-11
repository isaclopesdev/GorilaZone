import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/widgets/gz_motion.dart';
import 'package:gorilazone_app/features/aluno/presentation/aluno_ui.dart';
import 'package:gorilazone_app/features/auth/data/services/auth_service.dart';

enum ModoConta { recuperarSenha, verificarEmail, trocarSenha }

class FormularioContaPage extends StatefulWidget {
  const FormularioContaPage({
    super.key,
    required this.authService,
    required this.modo,
    this.emailInicial = '',
  });

  final AuthService authService;
  final ModoConta modo;
  final String emailInicial;

  @override
  State<FormularioContaPage> createState() => _FormularioContaPageState();
}

class _FormularioContaPageState extends State<FormularioContaPage> {
  final _form = GlobalKey<FormState>();
  late final _email = TextEditingController(text: widget.emailInicial);
  final _codigo = TextEditingController();
  final _atual = TextEditingController();
  final _nova = TextEditingController();
  final _confirmacao = TextEditingController();
  bool _enviado = false;
  bool _ocupado = false;
  String? _erro;

  bool get _recuperacao => widget.modo == ModoConta.recuperarSenha;
  bool get _verificacao => widget.modo == ModoConta.verificarEmail;
  bool get _troca => widget.modo == ModoConta.trocarSenha;

  String get _titulo => switch (widget.modo) {
    ModoConta.recuperarSenha => 'Recuperar senha',
    ModoConta.verificarEmail => 'Verificar e-mail',
    ModoConta.trocarSenha => 'Alterar senha',
  };

  String get _descricao {
    final email = widget.emailInicial;
    if (_troca) return 'Depois da alteração, entre com a senha nova.';
    if (!_enviado && _recuperacao) {
      return 'Informe o e-mail que você verificou no aplicativo.';
    }
    if (!_enviado) return 'Enviaremos um código para $email.';
    if (_recuperacao) {
      return 'Se este e-mail estiver verificado, o código chegará em instantes. Digite-o abaixo para criar uma nova senha.';
    }
    return 'Digite o código enviado para $email. Ele vale por 15 minutos.';
  }

  @override
  void dispose() {
    for (final campo in [_email, _codigo, _atual, _nova, _confirmacao]) {
      campo.dispose();
    }
    super.dispose();
  }

  Future<void> _enviar() async {
    if (_ocupado || !(_form.currentState?.validate() ?? false)) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _ocupado = true;
      _erro = null;
    });

    final service = widget.authService;
    try {
      if (!_enviado && !_troca) {
        if (_recuperacao) {
          await service.solicitarRecuperacao(_email.text);
        } else {
          await service.solicitarVerificacao();
        }
        if (mounted) setState(() => _enviado = true);
        return;
      }
      if (_troca) {
        await service.alterarSenha(_atual.text, _nova.text);
      } else if (_recuperacao) {
        await service.confirmarRecuperacao(
          email: _email.text,
          codigo: _codigo.text.trim(),
          novaSenha: _nova.text,
        );
      } else {
        await service.confirmarEmail(_codigo.text.trim());
      }
      if (mounted) {
        Navigator.of(context).pop(_recuperacao ? _email.text.trim() : true);
      }
    } catch (erro) {
      if (mounted) {
        setState(
          () => _erro = mensagemAluno(
            erro,
            'Não foi possível concluir a solicitação. Tente novamente.',
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _ocupado = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Sua conta')),
    body: SafeArea(
      child: Form(
        key: _form,
        child: AlunoConteudo(
          filhos: [
            AlunoTitulo(_titulo, _descricao),
            GzAparecer(
              key: ValueKey(_enviado),
              child: AlunoPainel(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (_recuperacao && !_enviado)
                      TextFormField(
                        controller: _email,
                        enabled: !_ocupado,
                        keyboardType: TextInputType.emailAddress,
                        autofillHints: const [AutofillHints.email],
                        decoration: const InputDecoration(labelText: 'E-mail'),
                        validator: (valor) =>
                            RegExp(
                              r'^[^@\s]+@[^@\s]+\.[^@\s]+$',
                            ).hasMatch(valor?.trim() ?? '')
                            ? null
                            : 'Informe um e-mail válido.',
                      ),
                    if (_enviado && !_troca)
                      TextFormField(
                        controller: _codigo,
                        enabled: !_ocupado,
                        autocorrect: false,
                        enableSuggestions: false,
                        textCapitalization: TextCapitalization.characters,
                        autofillHints: const [AutofillHints.oneTimeCode],
                        decoration: const InputDecoration(
                          labelText: 'Código recebido',
                        ),
                        validator: (valor) =>
                            RegExp(
                              r'^[0-9a-f]{20}$',
                              caseSensitive: false,
                            ).hasMatch(
                              (valor ?? '').replaceAll(RegExp(r'[-\s]'), ''),
                            )
                            ? null
                            : 'Informe os 20 caracteres do código.',
                      ),
                    if (_troca)
                      _senha(
                        _atual,
                        'Senha atual',
                        (valor) => (valor?.isNotEmpty ?? false)
                            ? null
                            : 'Informe a senha atual.',
                      ),
                    if (_troca || (_enviado && _recuperacao)) ...[
                      const SizedBox(height: 12),
                      _senha(_nova, 'Nova senha', (valor) {
                        final senha = valor ?? '';
                        if (senha.length < 10 ||
                            senha.length > 128 ||
                            !RegExp(r'[a-z]').hasMatch(senha) ||
                            !RegExp(r'[A-Z]').hasMatch(senha) ||
                            !RegExp(r'[0-9]').hasMatch(senha)) {
                          return 'Use de 10 a 128 caracteres, maiúscula, minúscula e número.';
                        }
                        return null;
                      }),
                      const SizedBox(height: 12),
                      _senha(
                        _confirmacao,
                        'Repita a nova senha',
                        (valor) => valor == _nova.text
                            ? null
                            : 'As senhas são diferentes.',
                      ),
                    ],
                    if (_erro case final String erro) ...[
                      const SizedBox(height: 14),
                      Semantics(liveRegion: true, child: Text(erro)),
                    ],
                    const SizedBox(height: 18),
                    FilledButton(
                      onPressed: _ocupado ? null : _enviar,
                      child: Text(
                        _ocupado
                            ? 'Aguarde…'
                            : !_enviado && !_troca
                            ? 'Enviar código'
                            : _verificacao
                            ? 'Confirmar e-mail'
                            : 'Salvar nova senha',
                      ),
                    ),
                    if (_enviado && !_troca)
                      TextButton(
                        onPressed: _ocupado
                            ? null
                            : () => setState(() {
                                _codigo.clear();
                                _erro = null;
                                _enviado = false;
                              }),
                        child: const Text('Voltar e pedir outro código'),
                      ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    ),
  );

  Widget _senha(
    TextEditingController campo,
    String rotulo,
    FormFieldValidator<String> validar,
  ) => TextFormField(
    controller: campo,
    enabled: !_ocupado,
    obscureText: true,
    autocorrect: false,
    enableSuggestions: false,
    decoration: InputDecoration(labelText: rotulo, errorMaxLines: 3),
    validator: validar,
  );
}

class SegurancaAlunoPage extends StatelessWidget {
  const SegurancaAlunoPage({
    super.key,
    required this.authService,
    required this.onLogout,
  });

  final AuthService authService;
  final Future<void> Function() onLogout;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Sua conta')),
    body: SafeArea(
      child: AlunoConsulta<SegurancaConta>(
        titulo: 'Segurança',
        descricao: 'Proteja o acesso à sua conta.',
        consultar: authService.consultarSeguranca,
        construir: (context, dados, atualizar) => AlunoPainel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              AlunoDetalhe(
                dados.emailVerificado
                    ? 'E-mail verificado'
                    : 'E-mail a verificar',
                dados.email,
              ),
              if (!dados.emailVerificado)
                if (dados.emailDisponivel)
                  AlunoOpcao(
                    icone: Icons.mark_email_read_outlined,
                    titulo: 'Verificar e-mail',
                    descricao: 'Habilita a recuperação de senha.',
                    onTap: () async {
                      final verificado = await abrirTelaGz<bool>(
                        context,
                        FormularioContaPage(
                          authService: authService,
                          modo: ModoConta.verificarEmail,
                          emailInicial: dados.email,
                        ),
                      );
                      if (verificado == true && context.mounted) {
                        await atualizar();
                      }
                    },
                  )
                else
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 10),
                    child: Text(
                      'O envio de e-mails está indisponível nesta instalação.',
                    ),
                  ),
              const Divider(),
              AlunoOpcao(
                icone: Icons.password_rounded,
                titulo: 'Alterar senha',
                descricao: 'Encerra o acesso nos dispositivos conectados.',
                onTap: () async {
                  final alterada = await abrirTelaGz<bool>(
                    context,
                    FormularioContaPage(
                      authService: authService,
                      modo: ModoConta.trocarSenha,
                    ),
                  );
                  if (alterada != true || !context.mounted) return;
                  final mensagens = ScaffoldMessenger.of(context);
                  try {
                    await onLogout();
                    mensagens.showSnackBar(
                      const SnackBar(
                        content: Text(
                          'Senha alterada. Entre com a senha nova.',
                        ),
                      ),
                    );
                  } catch (erro) {
                    if (context.mounted) {
                      mensagens.showSnackBar(
                        SnackBar(
                          content: Text(
                            mensagemAluno(
                              erro,
                              'Senha alterada. Feche o app e entre novamente.',
                            ),
                          ),
                        ),
                      );
                    }
                  }
                },
              ),
            ],
          ),
        ),
      ),
    ),
  );
}
