import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/core/widgets/gz_motion.dart';
import 'package:gorilazone_app/features/aluno/data/aluno_service.dart';
import 'package:gorilazone_app/features/aluno/presentation/aluno_ui.dart';
import 'package:gorilazone_app/features/aluno/presentation/financeiro_aluno_page.dart';
import 'package:gorilazone_app/features/auth/data/models/sessao_atual_model.dart';
import 'package:gorilazone_app/features/auth/data/services/auth_service.dart';
import 'package:gorilazone_app/features/auth/presentation/pages/conta_pages.dart';

class PerfilAlunoPage extends StatefulWidget {
  const PerfilAlunoPage({
    super.key,
    required this.sessao,
    required this.service,
    required this.onLogout,
    required this.authService,
    required this.nome,
    required this.onNomeAlterado,
  });

  final SessaoAtualModel sessao;
  final AlunoService service;
  final Future<void> Function() onLogout;
  final AuthService authService;
  final String nome;
  final ValueChanged<String> onNomeAlterado;

  @override
  State<PerfilAlunoPage> createState() => _PerfilAlunoPageState();
}

class _PerfilAlunoPageState extends State<PerfilAlunoPage> {
  bool _saindo = false;

  Future<void> _sair() async {
    if (_saindo) return;
    final confirmar = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Sair da conta?'),
        content: const Text(
          'Você precisará entrar novamente neste dispositivo.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Voltar'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Sair'),
          ),
        ],
      ),
    );
    if (!mounted || confirmar != true) return;
    setState(() => _saindo = true);
    try {
      await widget.onLogout();
    } catch (erro) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(mensagemAluno(erro, 'Não foi possível sair da conta.')),
        ),
      );
    } finally {
      if (mounted) setState(() => _saindo = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final sessao = widget.sessao;
    return AlunoConteudo(
      filhos: [
        const AlunoTitulo('Perfil', 'Sua conta e o vínculo com a academia.'),
        _Identidade(nome: widget.nome, sessao: sessao),
        const SizedBox(height: 18),
        AlunoPainel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (sessao.academiaAtual.papel == 'ALUNO') ...[
                AlunoOpcao(
                  icone: Icons.badge_outlined,
                  titulo: 'Dados pessoais',
                  descricao: 'Edite seu nome e telefone.',
                  onTap: () async {
                    final salvo = await abrirTelaGz<PerfilAluno>(
                      context,
                      _DadosPessoaisPage(service: widget.service),
                    );
                    if (salvo == null || !mounted) return;
                    widget.onNomeAlterado(salvo.nome);
                  },
                ),
                const Divider(),
                AlunoOpcao(
                  icone: Icons.assignment_outlined,
                  titulo: 'Minha matrícula',
                  descricao: 'Consulte seu plano e a próxima cobrança.',
                  onTap: () => abrirTelaGz<void>(
                    context,
                    MatriculaAlunoPage(service: widget.service),
                  ),
                ),
                const Divider(),
                AlunoOpcao(
                  icone: Icons.receipt_long_outlined,
                  titulo: 'Pagamentos',
                  descricao: 'Confira o histórico financeiro.',
                  onTap: () => abrirTelaGz<void>(
                    context,
                    PagamentosAlunoPage(service: widget.service),
                  ),
                ),
                const Divider(),
              ],
              AlunoOpcao(
                icone: Icons.apartment_rounded,
                titulo: 'Minha academia',
                descricao: 'Veja o vínculo ativo e os contatos.',
                onTap: () =>
                    abrirTelaGz<void>(context, _AcademiaPage(sessao: sessao)),
              ),
              const Divider(),
              AlunoOpcao(
                icone: Icons.shield_outlined,
                titulo: 'Segurança',
                descricao: 'Gerencie sua senha e verifique o e-mail.',
                onTap: () => abrirTelaGz<void>(
                  context,
                  SegurancaAlunoPage(
                    authService: widget.authService,
                    onLogout: widget.onLogout,
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        OutlinedButton.icon(
          onPressed: _saindo ? null : _sair,
          icon: const Icon(Icons.logout_rounded),
          label: Text(_saindo ? 'Saindo…' : 'Sair da conta'),
        ),
      ],
    );
  }
}

class _Identidade extends StatelessWidget {
  const _Identidade({required this.nome, required this.sessao});

  final String nome;
  final SessaoAtualModel sessao;

  @override
  Widget build(BuildContext context) {
    final iniciais = nome
        .trim()
        .split(RegExp(r'\s+'))
        .where((parte) => parte.isNotEmpty)
        .take(2)
        .map((parte) => parte.characters.first.toUpperCase())
        .join();
    return DecoratedBox(
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF392717), AppColors.surface],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppColors.border),
      ),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Row(
          children: [
            CircleAvatar(
              radius: 26,
              backgroundColor: AppColors.primary,
              foregroundColor: AppColors.textOnPrimary,
              child: Text(
                iniciais,
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(nome, style: Theme.of(context).textTheme.titleLarge),
                  Text(sessao.usuario.email),
                  const SizedBox(height: 5),
                  Text(
                    sessao.academiaAtual.nome,
                    style: const TextStyle(color: AppColors.primaryLight),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DadosPessoaisPage extends StatelessWidget {
  const _DadosPessoaisPage({required this.service});

  final AlunoService service;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Sua conta')),
    body: SafeArea(
      child: AlunoConsulta<PerfilAluno>(
        titulo: 'Dados pessoais',
        descricao:
            'Seu nome vale para todos os vínculos. O telefone pertence à academia ativa.',
        consultar: service.buscarPerfil,
        permiteAtualizar: false,
        construir: (_, perfil, _) =>
            _EditarPerfil(service: service, perfil: perfil),
      ),
    ),
  );
}

class _EditarPerfil extends StatefulWidget {
  const _EditarPerfil({required this.service, required this.perfil});

  final AlunoService service;
  final PerfilAluno perfil;

  @override
  State<_EditarPerfil> createState() => _EditarPerfilState();
}

class _EditarPerfilState extends State<_EditarPerfil> {
  final _form = GlobalKey<FormState>();
  late final _nome = TextEditingController(text: widget.perfil.nome);
  late final _telefone = TextEditingController(text: widget.perfil.telefone);
  bool _salvando = false;
  String? _erro;

  @override
  void dispose() {
    _nome.dispose();
    _telefone.dispose();
    super.dispose();
  }

  Future<void> _salvar() async {
    if (_salvando || !(_form.currentState?.validate() ?? false)) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _salvando = true;
      _erro = null;
    });
    try {
      final telefone = _telefone.text.trim();
      final atualizado = await widget.service.atualizarPerfil(
        nome: _nome.text,
        telefone: telefone.isEmpty ? null : telefone,
      );
      if (mounted) Navigator.of(context).pop(atualizado);
    } catch (erro) {
      if (mounted) {
        setState(
          () => _erro = mensagemAluno(
            erro,
            'Não foi possível salvar seus dados.',
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _salvando = false);
    }
  }

  @override
  Widget build(BuildContext context) => Form(
    key: _form,
    child: AlunoPainel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          AlunoDetalhe('Identificação na academia', widget.perfil.matricula),
          const SizedBox(height: 10),
          TextFormField(
            controller: _nome,
            enabled: !_salvando,
            textCapitalization: TextCapitalization.words,
            decoration: const InputDecoration(labelText: 'Nome completo'),
            validator: (valor) {
              final tamanho = valor?.trim().length ?? 0;
              return tamanho < 3 || tamanho > 160
                  ? 'Use de 3 a 160 caracteres.'
                  : null;
            },
          ),
          const SizedBox(height: 12),
          TextFormField(
            controller: _telefone,
            enabled: !_salvando,
            keyboardType: TextInputType.phone,
            decoration: const InputDecoration(
              labelText: 'Telefone com DDD (opcional)',
            ),
            validator: (valor) {
              final telefone = valor?.trim() ?? '';
              final digitos = telefone.replaceAll(RegExp(r'\D'), '').length;
              return telefone.isEmpty || digitos == 10 || digitos == 11
                  ? null
                  : 'Informe um telefone válido com DDD.';
            },
          ),
          if (_erro case final String erro) ...[
            const SizedBox(height: 14),
            Semantics(liveRegion: true, child: Text(erro)),
          ],
          const SizedBox(height: 18),
          FilledButton(
            onPressed: _salvando ? null : _salvar,
            child: Text(_salvando ? 'Salvando…' : 'Salvar dados'),
          ),
        ],
      ),
    ),
  );
}

class _AcademiaPage extends StatelessWidget {
  const _AcademiaPage({required this.sessao});

  final SessaoAtualModel sessao;

  @override
  Widget build(BuildContext context) {
    final ativa = sessao.academiaAtual;
    final outras = sessao.academias.where(
      (academia) =>
          academia.membroId != ativa.membroId && academia.papel == 'ALUNO',
    );
    final contatos = [
      if (ativa.telefone case final String valor when valor.isNotEmpty)
        ('Telefone', valor),
      if (ativa.email case final String valor when valor.isNotEmpty)
        ('E-mail', valor),
    ];
    return Scaffold(
      appBar: AppBar(title: const Text('Seu vínculo')),
      body: SafeArea(
        child: AlunoConteudo(
          filhos: [
            AlunoTitulo('Minha academia', ativa.nome),
            AlunoPainel(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('Academia selecionada'),
                  if (contatos.isEmpty)
                    const Padding(
                      padding: EdgeInsets.only(top: 12),
                      child: Text(
                        'Consulte a recepção para saber os canais de atendimento.',
                      ),
                    ),
                  for (final (rotulo, valor) in contatos)
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(rotulo),
                      subtitle: Text(valor),
                      trailing: IconButton(
                        tooltip: 'Copiar $rotulo',
                        icon: const Icon(Icons.copy_rounded),
                        onPressed: () async {
                          await Clipboard.setData(ClipboardData(text: valor));
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(content: Text('Contato copiado.')),
                            );
                          }
                        },
                      ),
                    ),
                ],
              ),
            ),
            if (outras.isNotEmpty) ...[
              const SizedBox(height: 18),
              AlunoPainel(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      'Outros vínculos',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    for (final academia in outras)
                      AlunoDetalhe('Academia', academia.nome),
                    const SizedBox(height: 6),
                    const Text(
                      'Para escolher outro vínculo, saia e selecione a academia ao entrar.',
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
