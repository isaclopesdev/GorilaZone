import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gorilazone_app/app/app.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/storage/token_storage.dart';
import 'package:gorilazone_app/core/theme/app_theme.dart';
import 'package:gorilazone_app/features/aluno/data/aluno_service.dart';
import 'package:gorilazone_app/features/aluno/presentation/perfil_aluno_page.dart';
import 'package:gorilazone_app/features/auth/data/models/login_response_model.dart';
import 'package:gorilazone_app/features/auth/data/models/sessao_atual_model.dart';
import 'package:gorilazone_app/features/auth/data/services/auth_service.dart';
import 'package:gorilazone_app/features/auth/presentation/pages/login_page.dart';
import 'package:gorilazone_app/features/auth/presentation/pages/welcome_page.dart';
import 'package:gorilazone_app/features/home/presentation/pages/authenticated_home_page.dart';
import 'package:gorilazone_app/features/treinos/data/models/execucao_treino_model.dart';
import 'package:gorilazone_app/features/treinos/data/services/treinos_service.dart';
import 'package:gorilazone_app/features/treinos/presentation/pages/execucao_treino_page.dart';

class _ApiDeTeste implements HttpClientAdapter {
  _ApiDeTeste(this.responder);

  final (int, Map<String, dynamic>) Function(RequestOptions) responder;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final (status, dados) = responder(options);
    return ResponseBody.fromString(
      jsonEncode(dados),
      status,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    for (final (nome, caminho) in [
      ('MaterialIcons', 'fonts/MaterialIcons-Regular.otf'),
      ('Manrope', 'assets/fonts/manrope-variable.ttf'),
      ('Barlow Condensed', 'assets/fonts/barlow-condensed-semibold.ttf'),
    ]) {
      await (FontLoader(nome)..addFont(rootBundle.load(caminho))).load();
    }
  });
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  testWidgets('carregamento acompanha a restauração da sessão', (tester) async {
    await tester.pumpWidget(const GorilaZoneApp());
    expect(find.text('Verificando sua sessão…'), findsOneWidget);
    await tester.pumpAndSettle();
    expect(find.text('Ativar meu acesso'), findsOneWidget);
    expect(find.text('Verificando sua sessão…'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('abertura pequena leva ao primeiro acesso e valida o código', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final storage = TokenStorage();
    final dio = Dio();
    String? codigoEnviado;
    dio.httpClientAdapter = _ApiDeTeste((rota) {
      expect(rota.path, '/public/alunos/ativar');
      final dados = rota.data as Map<String, dynamic>;
      codigoEnviado = dados['codigo'] as String;
      return (
        200,
        {
          'data': {'contaAtivada': true},
        },
      );
    });
    final auth = AuthService(
      ApiClient(dio: dio, tokenStorage: storage),
      storage,
    );
    final quadro = GlobalKey();

    await tester.pumpWidget(
      RepaintBoundary(
        key: quadro,
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: AppTheme.dark,
          home: WelcomePage(authService: auth, onLoginSuccess: () {}),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('GORILAZONE'), findsOneWidget);
    expect(find.text('Entrar'), findsOneWidget);
    await _capturar(tester, quadro, '01-abertura');

    final ativar = find.text('Ativar meu acesso');
    await tester.ensureVisible(ativar);
    await tester.tap(ativar);
    await tester.pumpAndSettle();
    expect(find.text('Primeiro acesso'), findsOneWidget);
    final confirmar = find.text('Ativar acesso');
    await tester.ensureVisible(confirmar);
    await tester.tap(confirmar);
    await tester.pumpAndSettle();
    expect(find.text('Informe os 12 números.'), findsOneWidget);
    expect(codigoEnviado, isNull);

    await tester.enterText(find.byType(TextFormField).at(0), '123456789012');
    await tester.enterText(find.byType(TextFormField).at(1), 'TesteLocal2026');
    await tester.enterText(find.byType(TextFormField).at(2), 'TesteLocal2026');
    await tester.ensureVisible(confirmar);
    await tester.tap(confirmar);
    await tester.pumpAndSettle();
    expect(codigoEnviado, '123456789012');
    expect(find.text('Ir para o login'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets(
    'área do aluno mostra dados, QR válido e bloqueia código expirado',
    (tester) async {
      tester.view.physicalSize = const Size(390, 844);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final quadro = GlobalKey();
      final dio = Dio();
      var expirar = false;
      dio.httpClientAdapter = _ApiDeTeste((rota) {
        final Map<String, dynamic> dados = switch (rota.path) {
          '/treinos/execucoes/em-andamento' => {'execucao': null},
          '/treinos/hoje' => {
            'treinos': [
              {
                'id': 'treino',
                'nome': 'Força de pernas',
                'exercicios': [
                  {'id': 'agachamento'},
                  {'id': 'leg-press'},
                  {'id': 'panturrilha'},
                ],
              },
            ],
          },
          '/frequencias/minhas' => {
            'frequencias': [
              {'tipo': 'QR', 'entradaEm': '2026-11-09T22:30:00Z'},
            ],
          },
          '/frequencias/meu-qr' => {
            'qr': {
              'token': 'gorilazone-qr-ilustrativo-invalido',
              'expiraEm': DateTime.now()
                  .add(Duration(seconds: expirar ? -1 : 120))
                  .toIso8601String(),
            },
          },
          '/avaliacoes/minhas' => {
            'avaliacoes': [
              {'avaliadoEm': '2026-11-07T00:00:00Z', 'pesoKg': '71.5'},
              {'avaliadoEm': '2026-10-10T00:00:00Z', 'pesoKg': '72'},
            ],
          },
          '/notificacoes/minhas' => {
            'notificacoes': [
              {
                'id': 'aviso',
                'tipo': 'GERAL',
                'titulo': 'Horário de sábado',
                'mensagem': 'A academia abre às 8h.',
                'recebidoEm': '2026-11-07T12:00:00Z',
              },
            ],
            'resumo': {'naoLidas': 1},
            'paginacao': {'totalPaginas': 1},
          },
          _ => throw StateError('Rota inesperada: ${rota.path}'),
        };
        return (200, {'data': dados});
      });
      final api = ApiClient(dio: dio);
      const academia = AcademiaVinculadaModel(
        id: 'academia',
        nome: 'Academia Centro',
        slug: 'academia-centro',
        status: 'ATIVA',
        membroId: 'membro',
        papel: 'ALUNO',
      );
      await tester.pumpWidget(
        RepaintBoundary(
          key: quadro,
          child: MaterialApp(
            debugShowCheckedModeBanner: false,
            theme: AppTheme.dark,
            home: AuthenticatedHomePage(
              sessao: const SessaoAtualModel(
                mensagem: 'Sessão atual',
                usuario: UsuarioAutenticadoModel(
                  id: 'aluna',
                  nome: 'Marina Costa',
                  email: 'marina@example.com',
                  status: 'ATIVO',
                ),
                academias: [academia],
                academiaAtual: academia,
              ),
              alunoService: AlunoService(api),
              authService: AuthService(api, TokenStorage()),
              treinosService: TreinosService(api),
              onLogout: () async {},
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Força de pernas'), findsOneWidget);
      await _capturar(tester, quadro, '02-inicio');

      await tester.tap(find.widgetWithText(NavigationDestination, 'Presença'));
      await tester.pumpAndSettle();
      expect(find.text('Últimas entradas'), findsOneWidget);
      await tester.tap(find.text('Gerar QR Code'));
      await tester.pumpAndSettle();
      expect(find.byKey(const ValueKey('qr-presenca')), findsOneWidget);
      await _capturar(tester, quadro, '03-presenca');

      await tester.tap(find.widgetWithText(NavigationDestination, 'Evolução'));
      await tester.pumpAndSettle();
      expect(find.text('Avaliação de 07/11/2026'), findsOneWidget);
      expect(find.text('71,5 kg'), findsWidgets);
      expect(find.text('−0,5 kg'), findsOneWidget);
      expect(find.text('Linha do tempo'), findsOneWidget);
      await _capturar(tester, quadro, '04-evolucao');

      await tester.tap(find.byTooltip('Avisos da academia'));
      await tester.pumpAndSettle();
      expect(find.text('1 aviso novo'), findsOneWidget);
      expect(find.text('Horário de sábado'), findsOneWidget);
      await tester.pageBack();
      await tester.pumpAndSettle();

      expirar = true;
      await tester.tap(find.widgetWithText(NavigationDestination, 'Presença'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Gerar QR Code'));
      await tester.pumpAndSettle();
      expect(find.byKey(const ValueKey('qr-presenca')), findsNothing);
      expect(find.textContaining('Código expirado'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('perfil edita dados e consulta plano e pagamentos', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final quadro = GlobalKey();
    final dio = Dio();
    final storage = TokenStorage();
    var nome = 'Marina Costa';
    var telefone = '11900000000';
    final plano = {'nome': 'Mensal Livre'};
    dio.httpClientAdapter = _ApiDeTeste((rota) {
      if (rota.method == 'PATCH') {
        expect(rota.path, '/alunos/meu-perfil');
        final corpo = rota.data as Map<String, dynamic>;
        nome = corpo['nome'] as String;
        telefone = corpo['telefone'] as String;
      }
      final Map<String, dynamic> dados = switch (rota.path) {
        '/alunos/meu-perfil' => {
          'aluno': {
            'usuario': {'nome': nome},
            'matricula': 'GZ-DEMO01',
            'status': 'ATIVO',
            'telefone': telefone,
          },
        },
        '/matriculas/minha' => {
          'matricula': {
            'plano': plano,
            'status': 'ATIVA',
            'valorCentavos': 12990,
            'periodicidade': 'MENSAL',
            'inicioEm': '2026-11-01T00:00:00Z',
            'proximaCobrancaEm': '2026-12-01T00:00:00Z',
          },
        },
        '/pagamentos/meus' => {
          'pagamentos': [
            {
              'matricula': {'plano': plano},
              'status': 'CONFIRMADO',
              'formaPagamento': 'PIX',
              'valorCentavos': 12990,
              'pagoEm': '2026-11-04T12:00:00Z',
              'referencia': 'Mensalidade de novembro',
            },
          ],
        },
        _ => throw StateError(rota.path),
      };
      return (200, {'data': dados});
    });
    final api = ApiClient(dio: dio, tokenStorage: storage);
    const academia = AcademiaVinculadaModel(
      id: 'centro',
      nome: 'GorilaZone Vila',
      slug: 'vila',
      status: 'ATIVA',
      membroId: 'matricula',
      papel: 'ALUNO',
      email: 'recepcao@example.com',
    );
    const sessao = SessaoAtualModel(
      mensagem: 'Sessão atual',
      usuario: UsuarioAutenticadoModel(
        id: 'marina',
        nome: 'Marina Costa',
        email: 'marina@example.com',
        status: 'ATIVO',
      ),
      academias: [academia],
      academiaAtual: academia,
    );

    await tester.pumpWidget(
      RepaintBoundary(
        key: quadro,
        child: MaterialApp(
          debugShowCheckedModeBanner: false,
          theme: AppTheme.dark,
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, atualizar) => PerfilAlunoPage(
                sessao: sessao,
                service: AlunoService(api),
                nome: nome,
                onNomeAlterado: (valor) => atualizar(() => nome = valor),
                authService: AuthService(api, storage),
                onLogout: () async {},
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await _capturar(tester, quadro, '05-perfil');
    await tester.tap(find.text('Dados pessoais'));
    await tester.pumpAndSettle();
    expect(find.text('GZ-DEMO01'), findsOneWidget);
    await tester.enterText(find.byType(TextFormField).first, 'Marina Ribeiro');
    await tester.enterText(find.byType(TextFormField).last, '11922222222');
    await tester.tap(find.text('Salvar dados'));
    await tester.pumpAndSettle();
    expect(find.text('Marina Ribeiro'), findsOneWidget);
    expect(telefone, '11922222222');
    await tester.tap(find.text('Minha matrícula'));
    await tester.pumpAndSettle();
    expect(find.text('Mensal Livre'), findsOneWidget);
    expect(find.text('01/12/2026'), findsOneWidget);
    await tester.ensureVisible(find.text('Ver meus pagamentos'));
    await tester.tap(find.text('Ver meus pagamentos'));
    await tester.pumpAndSettle();
    final valor = find.textContaining('129,90');
    expect(valor, findsOneWidget);
    await _capturar(tester, quadro, '06-pagamentos');
    await tester.tap(find.text('Estornados'));
    await tester.pumpAndSettle();
    expect(valor, findsNothing);
    await tester.tap(find.text('Confirmados'));
    await tester.pumpAndSettle();
    await tester.tap(valor);
    await tester.pumpAndSettle();
    expect(find.text('Mensalidade de novembro'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('recuperação envia código e retorna ao login com o e-mail', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final dio = Dio();
    final storage = TokenStorage();
    final rotas = <String>[];
    dio.httpClientAdapter = _ApiDeTeste((rota) {
      rotas.add(rota.path);
      final corpo = rota.data as Map<String, dynamic>;
      expect(corpo['email'], 'marina@example.com');
      if (rota.path.endsWith('/confirmar')) {
        expect(corpo['codigo'], '1A2B-3C4D-5E6F-7081-92AB');
        expect(corpo['novaSenha'], 'SenhaNova2026!');
      }
      return (
        rota.path.endsWith('/confirmar') ? 200 : 202,
        {'message': 'Solicitação recebida.'},
      );
    });

    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.dark,
        home: LoginPage(
          authService: AuthService(
            ApiClient(dio: dio, tokenStorage: storage),
            storage,
          ),
          onLoginSuccess: () {},
        ),
      ),
    );
    await tester.pumpAndSettle();
    final recuperar = find.text('Esqueci minha senha');
    await tester.ensureVisible(recuperar);
    await tester.tap(recuperar);
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField).first,
      'marina@example.com',
    );
    await tester.tap(find.text('Enviar código'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField).at(0),
      '1A2B-3C4D-5E6F-7081-92AB',
    );
    await tester.enterText(find.byType(TextFormField).at(1), 'SenhaNova2026!');
    await tester.enterText(find.byType(TextFormField).at(2), 'SenhaNova2026!');
    await tester.ensureVisible(find.text('Salvar nova senha'));
    await tester.tap(find.text('Salvar nova senha'));
    await tester.pumpAndSettle();
    expect(find.text('marina@example.com'), findsOneWidget);
    expect(
      find.text('Senha redefinida. Entre com a senha nova.'),
      findsOneWidget,
    );
    expect(rotas, ['/conta/recuperacao', '/conta/recuperacao/confirmar']);
    expect(tester.takeException(), isNull);
  });

  testWidgets('execução protege edição e salva carga decimal', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final execucao = <String, dynamic>{
      'id': 'execucao',
      'status': 'EM_ANDAMENTO',
      'treino': {'id': 'treino', 'nome': 'Força de pernas'},
      'exercicios': [
        {
          'id': 'realizado',
          'treinoExercicio': {
            'id': 'exercicio',
            'nome': 'Agachamento',
            'series': 3,
            'repeticoes': '10',
            'descansoSegundos': 45,
          },
        },
      ],
    };
    final dio = Dio();
    double? cargaSalva;
    dio.httpClientAdapter = _ApiDeTeste((rota) {
      expect(rota.path, '/treinos/execucoes/execucao/progresso');
      final dados = rota.data as Map<String, dynamic>;
      final item = (dados['exercicios'] as List).single as Map<String, dynamic>;
      cargaSalva = item['cargaKg'] as double;
      return (
        200,
        {
          'data': {'execucao': execucao},
        },
      );
    });
    final service = TreinosService(ApiClient(dio: dio));

    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.dark,
        home: Builder(
          builder: (context) => Scaffold(
            body: TextButton(
              onPressed: () => Navigator.of(context).push<void>(
                MaterialPageRoute(
                  builder: (_) => ExecucaoTreinoPage(
                    execucao: ExecucaoTreinoModel.fromJson(execucao),
                    service: service,
                  ),
                ),
              ),
              child: const Text('Abrir execução'),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Abrir execução'));
    await tester.pumpAndSettle();
    final descanso = find.text('Iniciar descanso');
    await tester.ensureVisible(descanso);
    await tester.tap(descanso);
    await tester.pumpAndSettle();
    expect(find.text('00:45'), findsOneWidget);
    await tester.tap(find.text('Encerrar descanso'));
    await tester.pumpAndSettle();
    final carga = find.widgetWithText(TextField, 'Carga (kg)');
    await tester.ensureVisible(carga);
    await tester.enterText(carga, '25,5');
    await tester.pumpAndSettle();
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.text('Sair do treino?'), findsOneWidget);
    await tester.tap(find.text('Continuar aqui'));
    await tester.pumpAndSettle();

    final salvar = find.text('Salvar exercício');
    await tester.ensureVisible(salvar);
    await tester.tap(salvar);
    await tester.pumpAndSettle();
    expect(cargaSalva, 25.5);
    expect(find.text('Progresso salvo'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.text('Abrir execução'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}

Future<void> _capturar(
  WidgetTester tester,
  GlobalKey chave,
  String nome,
) async {
  const caminho = String.fromEnvironment('CAPTURAR_FLUTTER_DIR');
  if (caminho.isEmpty) return;
  await tester.runAsync(
    () => Future<void>.delayed(const Duration(milliseconds: 300)),
  );
  await tester.pumpAndSettle();
  await tester.runAsync(() async {
    final quadro =
        chave.currentContext!.findRenderObject()! as RenderRepaintBoundary;
    final imagem = await quadro.toImage(pixelRatio: 2);
    final dados = (await imagem.toByteData(format: ui.ImageByteFormat.png))!;
    await File('$caminho/$nome.png').writeAsBytes(dados.buffer.asUint8List());
    imagem.dispose();
  });
}
