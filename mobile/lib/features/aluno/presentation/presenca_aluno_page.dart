import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:gorilazone_app/core/widgets/gz_motion.dart';
import 'package:gorilazone_app/core/theme/app_colors.dart';
import 'package:gorilazone_app/features/aluno/data/aluno_service.dart';
import 'package:gorilazone_app/features/aluno/presentation/aluno_ui.dart';
import 'package:qr_flutter/qr_flutter.dart';

class PresencaAlunoPage extends StatefulWidget {
  const PresencaAlunoPage({super.key, required this.service});

  final AlunoService service;

  @override
  State<PresencaAlunoPage> createState() => _PresencaAlunoPageState();
}

class _PresencaAlunoPageState extends State<PresencaAlunoPage> {
  late Future<List<PresencaAluno>> _presencas;
  QrPresenca? _qr;
  Timer? _relogio;
  bool _gerando = false;
  bool _expirado = false;
  String? _erroQr;

  @override
  void initState() {
    super.initState();
    _presencas = widget.service.listarPresencas();
  }

  @override
  void dispose() {
    _relogio?.cancel();
    super.dispose();
  }

  Future<void> _atualizar() async {
    final consulta = widget.service.listarPresencas();
    setState(() {
      _presencas = consulta;
    });
    await consulta.then<void>((_) {}, onError: (Object _) {});
  }

  Future<void> _gerarQr() async {
    if (_gerando) return;
    _relogio?.cancel();
    setState(() {
      _gerando = true;
      _erroQr = null;
      _qr = null;
      _expirado = false;
    });
    try {
      final qr = await widget.service.gerarQrPresenca();
      if (!mounted) return;
      setState(() => _qr = qr);
      _atualizarValidade();
      if (_qr != null) {
        _relogio = Timer.periodic(
          const Duration(seconds: 1),
          (_) => _atualizarValidade(),
        );
      }
    } catch (erro) {
      if (mounted) {
        setState(() {
          _erroQr = mensagemAluno(erro, 'Não foi possível gerar o QR Code.');
        });
      }
    } finally {
      if (mounted) setState(() => _gerando = false);
    }
  }

  void _atualizarValidade() {
    final qr = _qr;
    if (qr == null || !mounted) return;
    if (!qr.expiraEm.isAfter(DateTime.now())) {
      _relogio?.cancel();
      setState(() {
        _qr = null;
        _expirado = true;
      });
      return;
    }
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final qr = _qr;
    final restante = qr?.expiraEm.difference(DateTime.now());
    final segundos = math.max(
      0,
      ((restante?.inMilliseconds ?? 0) + 999) ~/ 1000,
    );
    return AlunoConteudo(
      onRefresh: _atualizar,
      filhos: [
        const AlunoTitulo(
          'Presença',
          'Seu acesso e suas entradas na academia.',
        ),
        AlunoPainel(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Check-in por QR Code',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 6),
              const Text('Gere um código na chegada e apresente-o à recepção.'),
              if (qr != null && segundos > 0) ...[
                const SizedBox(height: 16),
                Center(
                  child: GzAparecer(
                    key: ValueKey(qr.token),
                    child: Semantics(
                      label:
                          'Código temporário de presença. Apresente à recepção.',
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: QrImageView(
                          key: const ValueKey('qr-presenca'),
                          data: qr.token,
                          size: 228,
                          padding: const EdgeInsets.all(20),
                          backgroundColor: Colors.white,
                          errorCorrectionLevel: QrErrorCorrectLevel.M,
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  'Válido por ${segundos ~/ 60}:${(segundos % 60).toString().padLeft(2, '0')}',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    color: AppColors.primaryLight,
                    fontFeatures: [FontFeature.tabularFigures()],
                  ),
                ),
                const SizedBox(height: 8),
                TextButton.icon(
                  onPressed: () async {
                    if (!qr.expiraEm.isAfter(DateTime.now())) {
                      _atualizarValidade();
                      return;
                    }
                    await Clipboard.setData(ClipboardData(text: qr.token));
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text(
                            'Copiado. Apresente o código à recepção antes de expirar.',
                          ),
                        ),
                      );
                    }
                  },
                  icon: const Icon(Icons.copy_rounded),
                  label: const Text('Copiar código temporário'),
                ),
                TextButton(
                  onPressed: _atualizar,
                  child: const Text('Atualizar histórico'),
                ),
              ],
              if (_expirado) ...[
                const SizedBox(height: 12),
                const Text(
                  'Código expirado. Gere outro para registrar a entrada.',
                ),
              ],
              if (_erroQr != null) ...[
                const SizedBox(height: 12),
                Text(
                  _erroQr!,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
              ],
              if (qr == null || segundos == 0) ...[
                const SizedBox(height: 16),
                FilledButton.icon(
                  onPressed: _gerando ? null : _gerarQr,
                  icon: const Icon(Icons.qr_code_2_rounded),
                  label: Text(_gerando ? 'Gerando…' : 'Gerar QR Code'),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 24),
        Text('Últimas entradas', style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 10),
        FutureBuilder<List<PresencaAluno>>(
          future: _presencas,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const AlunoCarregando();
            }
            if (snapshot.hasError) {
              return AlunoEstado(
                mensagemAluno(
                  snapshot.error,
                  'Não foi possível carregar suas entradas.',
                ),
                onRetry: _atualizar,
              );
            }
            final presencas = snapshot.requireData;
            if (presencas.isEmpty) {
              return const AlunoEstado(
                'Suas entradas aparecerão aqui após o primeiro check-in.',
              );
            }
            return AlunoPainel(
              child: Column(
                children: [
                  for (final presenca in presencas)
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: Icon(
                        presenca.tipo == 'QR'
                            ? Icons.qr_code_rounded
                            : Icons.login_rounded,
                      ),
                      title: Text(
                        '${dataAluno(presenca.entradaEm)} às ${horaAluno(presenca.entradaEm)}',
                      ),
                      subtitle: Text(
                        presenca.tipo == 'QR'
                            ? 'QR Code'
                            : 'Registro na recepção',
                      ),
                    ),
                ],
              ),
            );
          },
        ),
      ],
    );
  }
}
