import 'package:flutter/material.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';

String mensagemAluno(Object? erro, String alternativa) =>
    erro is ApiException ? erro.message : alternativa;

String dataAluno(DateTime data, {bool dataCivil = false}) {
  final local = dataCivil ? data.toUtc() : data.toLocal();
  return '${_dois(local.day)}/${_dois(local.month)}/${local.year}';
}

String horaAluno(DateTime data) {
  final local = data.toLocal();
  return '${_dois(local.hour)}:${_dois(local.minute)}';
}

String _dois(int valor) => valor.toString().padLeft(2, '0');

class AlunoConteudo extends StatelessWidget {
  const AlunoConteudo({super.key, required this.filhos, this.onRefresh});

  final List<Widget> filhos;
  final Future<void> Function()? onRefresh;

  @override
  Widget build(BuildContext context) {
    final rolagem = SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(20, 10, 20, 28),
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 560),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: filhos,
          ),
        ),
      ),
    );
    final atualizar = onRefresh;
    return atualizar == null
        ? rolagem
        : RefreshIndicator(onRefresh: atualizar, child: rolagem);
  }
}

class AlunoTitulo extends StatelessWidget {
  const AlunoTitulo(this.titulo, this.descricao, {super.key});

  final String titulo;
  final String descricao;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            titulo,
            style: Theme.of(context).textTheme.headlineLarge?.copyWith(
              fontFamily: 'Barlow Condensed',
              fontSize: 44,
              height: 1,
            ),
          ),
          const SizedBox(height: 6),
          Text(descricao),
        ],
      ),
    );
  }
}

class AlunoPainel extends StatelessWidget {
  const AlunoPainel({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => Material(
    color: AppColors.surface,
    shape: RoundedRectangleBorder(
      side: const BorderSide(color: AppColors.border),
      borderRadius: BorderRadius.circular(16),
    ),
    clipBehavior: Clip.antiAlias,
    child: Padding(padding: const EdgeInsets.all(16), child: child),
  );
}

class AlunoEstado extends StatelessWidget {
  const AlunoEstado(this.mensagem, {super.key, this.onRetry});

  final String mensagem;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) => AlunoPainel(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(mensagem),
        if (onRetry != null) ...[
          const SizedBox(height: 8),
          TextButton.icon(
            onPressed: onRetry,
            icon: const Icon(Icons.refresh_rounded),
            label: const Text('Tentar novamente'),
          ),
        ],
      ],
    ),
  );
}

class AlunoCarregando extends StatelessWidget {
  const AlunoCarregando({super.key});

  @override
  Widget build(BuildContext context) => const Padding(
    padding: EdgeInsets.symmetric(vertical: 24),
    child: Center(
      child: CircularProgressIndicator(semanticsLabel: 'Carregando dados'),
    ),
  );
}

class AlunoConsulta<T> extends StatefulWidget {
  const AlunoConsulta({
    super.key,
    required this.titulo,
    required this.descricao,
    required this.consultar,
    required this.construir,
    this.permiteAtualizar = true,
  });

  final String titulo;
  final String descricao;
  final Future<T> Function() consultar;
  final bool permiteAtualizar;
  final Widget Function(BuildContext, T, Future<void> Function()) construir;

  @override
  State<AlunoConsulta<T>> createState() => _AlunoConsultaState<T>();
}

class _AlunoConsultaState<T> extends State<AlunoConsulta<T>> {
  late Future<T> _consulta = widget.consultar();

  Future<void> _atualizar() async {
    final nova = widget.consultar();
    setState(() {
      _consulta = nova;
    });
    await nova.then<void>((_) {}, onError: (Object _) {});
  }

  @override
  Widget build(BuildContext context) => AlunoConteudo(
    onRefresh: widget.permiteAtualizar ? _atualizar : null,
    filhos: [
      AlunoTitulo(widget.titulo, widget.descricao),
      FutureBuilder<T>(
        future: _consulta,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const AlunoCarregando();
          }
          if (snapshot.hasError) {
            return AlunoEstado(
              mensagemAluno(
                snapshot.error,
                'Não foi possível carregar esta área.',
              ),
              onRetry: _atualizar,
            );
          }
          return widget.construir(context, snapshot.data as T, _atualizar);
        },
      ),
    ],
  );
}

class AlunoDetalhe extends StatelessWidget {
  const AlunoDetalhe(this.rotulo, this.valor, {super.key});

  final String rotulo;
  final String valor;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 7),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(rotulo),
        const SizedBox(height: 3),
        Text(valor, style: Theme.of(context).textTheme.titleMedium),
      ],
    ),
  );
}

class AlunoOpcao extends StatelessWidget {
  const AlunoOpcao({
    super.key,
    required this.icone,
    required this.titulo,
    required this.descricao,
    required this.onTap,
  });

  final IconData icone;
  final String titulo;
  final String descricao;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => ListTile(
    contentPadding: const EdgeInsets.symmetric(vertical: 3),
    leading: Icon(icone, color: AppColors.primaryLight),
    title: Text(titulo),
    subtitle: Text(descricao),
    trailing: const Icon(Icons.chevron_right_rounded),
    onTap: onTap,
  );
}
