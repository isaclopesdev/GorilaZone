import 'package:dio/dio.dart';
import 'package:gorilazone_app/core/network/api_client.dart';
import 'package:gorilazone_app/core/network/api_exception.dart';

typedef _Json = Map<String, dynamic>;

class PerfilAluno {
  PerfilAluno._(_Json json)
    : matricula = json['matricula'] as String,
      status = json['status'] as String,
      telefone = json['telefone'] as String?,
      nome = (json['usuario'] as _Json)['nome'] as String;

  final String matricula;
  final String status;
  final String? telefone;
  final String nome;
}

class MatriculaAluno {
  MatriculaAluno._(_Json json)
    : plano = (json['plano'] as _Json)['nome'] as String,
      status = json['status'] as String,
      valorCentavos = json['valorCentavos'] as int,
      periodicidade = json['periodicidade'] as String,
      inicioEm = DateTime.parse(json['inicioEm'] as String),
      proximaCobrancaEm = DateTime.parse(json['proximaCobrancaEm'] as String);

  final String plano;
  final String status;
  final int valorCentavos;
  final String periodicidade;
  final DateTime inicioEm;
  final DateTime proximaCobrancaEm;
}

class PagamentoAluno {
  PagamentoAluno._(_Json json)
    : plano =
          ((json['matricula'] as _Json)['plano'] as _Json)['nome'] as String,
      valorCentavos = json['valorCentavos'] as int,
      forma = json['formaPagamento'] as String,
      status = json['status'] as String,
      referencia = json['referencia'] as String?,
      pagoEm = DateTime.parse(json['pagoEm'] as String),
      competenciaEm = DateTime.tryParse(json['competenciaEm'] as String? ?? ''),
      estornadoEm = DateTime.tryParse(json['estornadoEm'] as String? ?? '');

  final String plano;
  final int valorCentavos;
  final String forma;
  final String status;
  final String? referencia;
  final DateTime pagoEm;
  final DateTime? competenciaEm;
  final DateTime? estornadoEm;
}

class QrPresenca {
  QrPresenca._(_Json json)
    : token = json['token'] as String,
      expiraEm = DateTime.parse(json['expiraEm'] as String);

  final String token;
  final DateTime expiraEm;
}

class PresencaAluno {
  PresencaAluno._(_Json json)
    : tipo = json['tipo'] as String,
      entradaEm = DateTime.parse(json['entradaEm'] as String);

  final String tipo;
  final DateTime entradaEm;
}

enum MedidaFisica {
  peso('pesoKg', 'Peso', 'kg'),
  gordura('gorduraPercentual', 'Gordura corporal', '%'),
  massaMuscular('massaMuscularKg', 'Massa muscular', 'kg'),
  altura('alturaCm', 'Altura', 'cm'),
  imc('imc', 'IMC', ''),
  cintura('cinturaCm', 'Cintura', 'cm'),
  quadril('quadrilCm', 'Quadril', 'cm'),
  peitoral('peitoralCm', 'Peitoral', 'cm'),
  bracoDireito('bracoDireitoCm', 'Braço direito', 'cm'),
  bracoEsquerdo('bracoEsquerdoCm', 'Braço esquerdo', 'cm'),
  coxaDireita('coxaDireitaCm', 'Coxa direita', 'cm'),
  coxaEsquerda('coxaEsquerdaCm', 'Coxa esquerda', 'cm'),
  panturrilhaDireita('panturrilhaDireitaCm', 'Panturrilha direita', 'cm'),
  panturrilhaEsquerda('panturrilhaEsquerdaCm', 'Panturrilha esquerda', 'cm');

  const MedidaFisica(this.chave, this.rotulo, this.unidade);

  final String chave;
  final String rotulo;
  final String unidade;
}

class AvaliacaoAluno {
  AvaliacaoAluno._(_Json json)
    : avaliadoEm = DateTime.parse(json['avaliadoEm'] as String),
      observacoes = json['observacoes'] as String?,
      medidas = Map.unmodifiable({
        for (final medida in MedidaFisica.values)
          if (json[medida.chave] != null)
            medida: double.parse(json[medida.chave].toString()),
      });

  final DateTime avaliadoEm;
  final String? observacoes;
  final Map<MedidaFisica, double> medidas;
}

class AvisoAluno {
  AvisoAluno._(_Json json)
    : id = json['id'] as String,
      tipo = json['tipo'] as String,
      titulo = json['titulo'] as String,
      mensagem = json['mensagem'] as String,
      recebidoEm = DateTime.parse(json['recebidoEm'] as String),
      lido = json['lidaEm'] != null;

  final String id;
  final String tipo;
  final String titulo;
  final String mensagem;
  final DateTime recebidoEm;
  final bool lido;
}

class CaixaDeAvisos {
  CaixaDeAvisos._(_Json json)
    : avisos = _lista(json, 'notificacoes', AvisoAluno._),
      naoLidos = (json['resumo'] as _Json)['naoLidas'] as int,
      totalPaginas = (json['paginacao'] as _Json)['totalPaginas'] as int;

  final List<AvisoAluno> avisos;
  final int naoLidos;
  final int totalPaginas;
}

List<T> _lista<T>(_Json json, String chave, T Function(_Json) ler) =>
    List.unmodifiable((json[chave] as List).map((item) => ler(item as _Json)));

class AlunoService {
  AlunoService(ApiClient apiClient) : _dio = apiClient.dio;

  final Dio _dio;

  Future<PerfilAluno> buscarPerfil() => _consultar(
    '/alunos/meu-perfil',
    (dados) => PerfilAluno._(dados['aluno'] as _Json),
  );

  Future<PerfilAluno> atualizarPerfil({
    required String nome,
    required String? telefone,
  }) => _consultar(
    '/alunos/meu-perfil',
    (dados) => PerfilAluno._(dados['aluno'] as _Json),
    corpo: {'nome': nome.trim(), 'telefone': telefone},
  );

  Future<MatriculaAluno?> buscarMatricula() => _consultar(
    '/matriculas/minha',
    (dados) => dados['matricula'] == null
        ? null
        : MatriculaAluno._(dados['matricula'] as _Json),
  );

  Future<List<PagamentoAluno>> listarPagamentos() => _consultar(
    '/pagamentos/meus',
    (dados) => _lista(dados, 'pagamentos', PagamentoAluno._),
  );

  Future<QrPresenca> gerarQrPresenca() => _consultar(
    '/frequencias/meu-qr',
    (dados) => QrPresenca._(dados['qr'] as _Json),
  );

  Future<List<PresencaAluno>> listarPresencas() => _consultar(
    '/frequencias/minhas',
    (dados) => _lista(dados, 'frequencias', PresencaAluno._),
  );

  Future<List<AvaliacaoAluno>> listarAvaliacoes() => _consultar(
    '/avaliacoes/minhas',
    (dados) => _lista(dados, 'avaliacoes', AvaliacaoAluno._),
  );

  Future<CaixaDeAvisos> listarAvisos(int pagina, {int limite = 20}) =>
      _consultar(
        '/notificacoes/minhas',
        CaixaDeAvisos._,
        parametros: {'pagina': pagina, 'limite': limite},
      );

  Future<void> marcarLido(String avisoId) =>
      _alterar('/notificacoes/minhas/$avisoId/lida');

  Future<void> marcarTodosLidos() => _alterar('/notificacoes/minhas/lidas');

  Future<T> _consultar<T>(
    String rota,
    T Function(_Json) ler, {
    Map<String, dynamic>? parametros,
    Map<String, dynamic>? corpo,
  }) async {
    try {
      final resposta = corpo == null
          ? await _dio.get<_Json>(rota, queryParameters: parametros)
          : await _dio.patch<_Json>(rota, data: corpo);
      return ler(resposta.data?['data'] as _Json);
    } on DioException catch (erro) {
      throw ApiException.fromDio(erro);
    } on FormatException {
      throw _respostaInvalida;
    } on TypeError {
      throw _respostaInvalida;
    }
  }

  Future<void> _alterar(String rota) async {
    try {
      await _dio.patch<void>(rota);
    } on DioException catch (erro) {
      throw ApiException.fromDio(erro);
    }
  }

  static const _respostaInvalida = ApiException(
    code: 'INVALID_RESPONSE',
    message: 'Não foi possível ler os dados recebidos da academia.',
  );
}
