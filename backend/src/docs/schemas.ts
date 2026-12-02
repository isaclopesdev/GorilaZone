import * as enums from '../generated/prisma/enums.js'

export type Schema = Record<string, unknown>
export const texto = { type: 'string' }
export const inteiro = { type: 'integer' }
export const booleano = { type: 'boolean' }
export const instante = { type: 'string', format: 'date-time' }
export const uuid = { type: 'string', format: 'uuid', example: '123e4567-e89b-42d3-a456-426614174000' }
const email = { type: 'string', format: 'email' }
const numero = { type: 'number' }
const centavos = { ...inteiro, description: 'Valor em centavos de real.' }

export const ref = (nome: string): Schema => ({ $ref: '#/components/schemas/' + nome })
export const lista = (items: Schema): Schema => ({ type: 'array', items })
export const nulo = (schema: Schema): Schema => ({ anyOf: [schema, { type: 'null' }] })
export function obj(properties: Record<string, Schema>, opcionais: string[] = []): Schema {
  const required = Object.keys(properties).filter((chave) => !opcionais.includes(chave))
  return { type: 'object', properties, ...(required.length ? { required } : {}) }
}

const enumerar = (valores: Record<string, string>): Schema => ({ type: 'string', enum: Object.values(valores) })
const statusUsuario = enumerar(enums.StatusUsuario)
const statusAcademia = enumerar(enums.StatusAcademia)
const papel = enumerar(enums.PapelMembro)
const statusMembro = enumerar(enums.StatusMembro)
const statusAluno = enumerar(enums.StatusAluno)
const periodicidade = enumerar(enums.PeriodicidadePlano)
const statusPlano = enumerar(enums.StatusPlano)
const statusMatricula = enumerar(enums.StatusMatricula)
const formaPagamento = enumerar(enums.FormaPagamento)
const diasSemana = lista(enumerar(enums.DiaSemana))
const quando = nulo(instante)
const nota = nulo(texto)
const tempos = { criadoEm: instante, atualizadoEm: instante }
const nomeId = { id: uuid, nome: texto }
const aluno = { id: uuid, matricula: texto, status: statusAluno }
const alunoListagem = {
  ...aluno, telefone: nota, dataNascimento: quando, matriculadoEm: instante, criadoEm: instante,
  usuario: obj({ ...nomeId, email }), acesso: obj({ membroId: uuid, status: statusMembro }),
}
const academia = { ...nomeId, slug: texto, status: statusAcademia }
const membro = { id: uuid, papel, status: statusMembro, entrouEm: quando }
const usuario = { ...nomeId, email, status: statusUsuario }
const vinculo = { ...academia, membroId: uuid, papel }
const ficha = { ...nomeId, objetivo: nota, diasSemana }
const plano = { ...nomeId, periodicidade }
const aviso = {
  id: uuid, tipo: enumerar(enums.TipoNotificacao), titulo: texto, mensagem: texto,
  criadoEm: instante, criadaPorMembro: ref('Autor'),
}
const periodo = obj({ inicio: instante, fimExclusivo: instante })
const dia = { type: 'string', format: 'date' }
const niveis = { baixo: inteiro, medio: inteiro, alto: inteiro }
const medidas = Object.fromEntries(
  ['pesoKg', 'alturaCm', 'imc', 'gorduraPercentual', 'massaMuscularKg', 'cinturaCm',
    'quadrilCm', 'peitoralCm', 'bracoDireitoCm', 'bracoEsquerdoCm', 'coxaDireitaCm',
    'coxaEsquerdaCm', 'panturrilhaDireitaCm', 'panturrilhaEsquerdaCm'].map((nome) => [nome, nulo(numero)]),
)

export const schemas: Record<string, Schema> = {
  ReciboTarefa: obj({ id: uuid, reutilizada: booleano }),
  TarefaInterna: obj({ id: uuid, titulo: texto, categoria: enumerar(enums.CategoriaTarefa),
    situacao: enumerar(enums.SituacaoTarefa), prioridade: enumerar(enums.PrioridadeTarefa),
    prazo: instante, proximaAcao: nota, proximaData: quando, versao: inteiro, ...tempos,
    responsavel: nulo(obj({ id: uuid, papel, status: statusMembro, usuario: obj({ nome: texto, status: statusUsuario }) })),
    aluno: nulo(obj({ id: uuid, matricula: texto, membro: obj({ usuario: obj({ nome: texto }) }) })),
    evidencia: nulo(obj({ nivel: texto, score: inteiro, motivos: lista(texto), calculadoEm: instante,
      versaoRegra: texto, ultimoCheckinEm: quando, frequencias30d: inteiro, treinos30d: inteiro, episodio: texto })),
  }, ['evidencia']),
  DetalheTarefa: obj({ tarefa: ref('TarefaInterna'), paginacao: ref('Paginacao'),
    historico: lista(obj({ id: uuid, versao: inteiro, acao: texto, proximaAcao: nota, dataPrevista: quando, resultado: texto, observacao: nota, canal: nota, criadoEm: instante,
      autor: obj({ id: uuid, usuario: obj({ nome: texto }) }) })) }),
  Erro: obj({ error: obj({
    code: { ...texto, example: 'VALIDATION_ERROR' },
    message: texto,
    details: lista(obj({
      campo: texto, mensagem: texto, opcaoAcademia: obj({ slug: texto, nome: texto }),
    }, ['campo', 'opcaoAcademia'])),
  }, ['details']) }),
  Mensagem: obj({ message: texto }),
  Saude: obj({
    status: { type: 'string', enum: ['online', 'offline'] },
    database: { type: 'string', enum: ['online', 'offline'] },
    application: texto, version: texto, timestamp: instante,
  }, ['version']),
  Paginacao: obj({ pagina: inteiro, limite: inteiro, total: inteiro, totalPaginas: inteiro }),
  Usuario: obj({ ...usuario, ...tempos, emailVerificadoEm: quando, ultimoLoginEm: quando },
    ['criadoEm', 'atualizadoEm', 'emailVerificadoEm', 'ultimoLoginEm']),
  Autor: obj({ id: uuid, papel, usuario: obj(nomeId) }),
  Vinculo: obj(vinculo),
  CadastroAcademia: obj({
    academia: obj({ ...academia, criadaEm: instante }),
    proprietario: obj({ ...usuario, criadoEm: instante }), membro: obj(membro),
  }),
  Login: obj({
    usuario: ref('Usuario'), academias: lista(ref('Vinculo')), accessToken: texto,
    refreshToken: { ...texto, description: 'Retornado quando cliente é MOBILE.' },
    refreshTokenExpiraEm: instante,
  }, ['refreshToken']),
  Sessao: obj({
    usuario: ref('Usuario'), academias: lista(ref('Vinculo')),
    academiaAtual: obj({ ...vinculo, email: nulo(email), telefone: nota, statusMembro, entrouEm: quando }),
  }),
  Seguranca: obj({ email, emailVerificadoEm: quando, emailDisponivel: booleano }),
  EmailVerificado: obj({ emailVerificadoEm: instante }),
  Lead: obj({ protocolo: uuid, status: enumerar(enums.StatusLeadComercial), enviadoEm: instante }),
  AlunoListagem: obj(alunoListagem),
  Aluno: obj({
    ...alunoListagem, cpf: nota, canceladoEm: quando, atualizadoEm: instante, usuario: obj(usuario),
  }),
  AlunoAninhado: obj({ ...aluno, membro: obj({ id: uuid, usuario: obj({ ...nomeId, email }) }) }),
  Ativacao: obj({ codigo: { type: 'string', pattern: '^[0-9]{12}$' }, expiraEm: instante }),
  AcessoAtivado: obj({ contaAtivada: booleano, senhaDefinida: booleano }),
  Professor: obj({
    id: uuid, cref: nota, especialidades: lista(texto), observacoes: nota, ...tempos,
  }, ['criadoEm', 'atualizadoEm']),
  Membro: obj({
    ...membro, ...tempos, desativadoEm: quando, usuario: ref('Usuario'), professor: nulo(ref('Professor')),
    convite: nulo(ref('ConviteEquipe')), convites: lista(ref('ConviteEquipe')), operacoes: lista(ref('OperacaoEquipe')), emailDisponivel: booleano,
  }, ['criadoEm', 'atualizadoEm', 'desativadoEm', 'convite', 'convites', 'operacoes', 'emailDisponivel']),
  ConviteEquipe: obj({ id: uuid, email, papel, expiraEm: instante, criadoEm: instante, aceitoEm: quando, revogadoEm: quando,
    status: { type: 'string', enum: ['PENDENTE', 'ACEITO', 'EXPIRADO', 'REVOGADO'] } }),
  ConvitePublico: obj({ academia: obj(academia), papel, email, expiraEm: instante, contaExistente: booleano }),
  OperacaoEquipe: obj({ id: uuid, acao: texto, detalhes: { type: 'object' }, criadoEm: instante,
    autor: obj({ id: uuid, papel, usuario: obj({ nome: texto }) }) }),
  ConviteCriado: obj({
    convite: ref('ConviteEquipe'), membro: ref('Membro'), linkAceite: { ...texto, format: 'uri' },
    email: obj({ disponivel: booleano, estado: { type: 'string', enum: ['NAO_SOLICITADO', 'INDISPONIVEL', 'ACEITO_SMTP', 'FALHOU'] } }),
  }),
  ConviteAceito: obj({
    convite: obj({ id: uuid, aceitoEm: instante }), academia: obj(academia), usuario: ref('Usuario'),
    membro: obj({ ...membro, professor: nulo(ref('Professor')) }),
  }),
  Plano: obj({ ...plano, descricao: nota, valorCentavos: centavos, status: statusPlano, ...tempos, desativadoEm: quando }),
  Matricula: obj({
    id: uuid, status: statusMatricula, valorCentavos: centavos, periodicidade,
    inicioEm: instante, proximaCobrancaEm: instante, observacoes: nota, trancadaEm: quando,
    canceladaEm: quando, encerradaEm: quando, ...tempos, aluno: ref('AlunoAninhado'),
    plano: obj({ ...plano, descricao: nota, valorCentavos: centavos, status: statusPlano }),
    criadaPorMembro: ref('Autor'),
  }),
  Pagamento: obj({
    id: uuid, valorCentavos: centavos, formaPagamento, status: enumerar(enums.StatusPagamento),
    competenciaEm: quando, pagoEm: instante, referencia: nota, observacoes: nota,
    estornadoEm: quando, motivoEstorno: nota, ...tempos,
    matricula: obj({
      id: uuid, status: statusMatricula, valorCentavos: centavos, periodicidade, inicioEm: instante,
      aluno: ref('AlunoAninhado'), plano: obj(plano),
    }),
    registradoPorMembro: ref('Autor'), estornadoPorMembro: nulo(ref('Autor')),
  }),
  Exercicio: obj({
    ...nomeId, ordem: inteiro, grupoMuscular: nota, series: inteiro, repeticoes: texto,
    cargaKg: nulo(numero), descansoSegundos: nulo(inteiro), observacoes: nota,
  }),
  Treino: obj({
    ...ficha, descricao: nota, inicioEm: quando, fimEm: quando, status: enumerar(enums.StatusTreino),
    ...tempos, aluno: ref('AlunoAninhado'), criadoPorMembro: ref('Autor'), exercicios: lista(ref('Exercicio')),
  }, ['aluno', 'criadoPorMembro']),
  Execucao: obj({
    id: uuid, status: enumerar(enums.StatusExecucaoTreino), iniciadoEm: instante, finalizadoEm: quando,
    canceladoEm: quando, motivoCancelamento: nota, observacoes: nota, ...tempos, treino: obj(ficha),
    exercicios: lista(obj({
      id: uuid, concluido: booleano, seriesRealizadas: nulo(inteiro), repeticoesRealizadas: nota,
      cargaKg: nulo(numero), observacoes: nota, treinoExercicio: ref('Exercicio'),
    })),
  }),
  Qr: obj({ token: texto, expiraEm: instante }),
  Frequencia: obj({
    id: uuid, tipo: enumerar(enums.TipoFrequencia), entradaEm: instante, observacoes: nota,
    criadoEm: instante, aluno: ref('AlunoAninhado'), registradoPorMembro: ref('Autor'),
  }),
  Avaliacao: obj({
    id: uuid, ...medidas, observacoes: nota, avaliadoEm: instante, ...tempos,
    aluno: ref('AlunoAninhado'), avaliadoPorMembro: ref('Autor'),
  }),
  Aviso: obj({
    ...aviso, atualizadoEm: instante, _count: obj({ destinatarios: inteiro }),
    destinatarios: lista(obj({
      id: uuid, lidaEm: quando, criadoEm: instante,
      membro: obj({ id: uuid, papel, usuario: obj({ ...nomeId, email }), perfilAluno: nulo(obj(aluno)) }),
    })),
  }, ['atualizadoEm', '_count', 'destinatarios']),
  CaixaAvisos: obj({
    notificacoes: lista(obj({ ...aviso, destinatarioId: uuid, lidaEm: quando, recebidoEm: instante })),
    resumo: obj({ naoLidas: inteiro }), paginacao: ref('Paginacao'),
  }),
  AvisoLido: obj({ id: uuid, lidaEm: quando, criadoEm: instante, notificacao: obj(aviso) }),
  AvisosAtualizados: obj({ atualizadas: inteiro }),
  RiscoAluno: obj({
    aluno: obj({ ...nomeId, matricula: texto, email, matriculadoEm: instante }),
    score: { ...inteiro, minimum: 0, maximum: 100 },
    nivel: { type: 'string', enum: ['BAIXO', 'MEDIO', 'ALTO'] },
    ultimoCheckinEm: quando, diasSemFrequencia: nulo(inteiro),
    frequenciasUltimos30Dias: inteiro, treinosConcluidosUltimos30Dias: inteiro, motivos: lista(texto),
  }),
  ResumoDashboard: obj({
    academia: obj(nomeId),
    indicadores: obj({ alunosAtivos: inteiro, presencasHoje: inteiro, mensalidadesPendentes: inteiro, alunosEmAtencao: inteiro }),
    financeiro: obj({ receitaMesCentavos: centavos }),
    operacao: obj({ matriculasAtivas: inteiro, planosAtivos: inteiro, treinosConcluidosMes: inteiro, avaliacoesMes: inteiro }),
    riscoAbandono: obj({ alto: inteiro, medio: inteiro, totalEmAtencao: inteiro, maioresRiscos: lista(ref('RiscoAluno')) }),
    atualizadoEm: instante,
  }),
  RelatorioFinanceiro: obj({
    periodo,
    resumo: obj({
      pagamentosConfirmados: inteiro, receitaCentavos: centavos, pagamentosEstornados: inteiro,
      valorEstornadoCentavos: centavos, mensalidadesPendentes: inteiro, valorPendenteCentavos: centavos,
    }),
    porFormaPagamento: lista(obj({ formaPagamento, quantidade: inteiro, valorCentavos: centavos })),
    receitaPorDia: lista(obj({ data: dia, quantidade: inteiro, valorCentavos: centavos })),
    pendencias: lista(obj({
      matriculaId: uuid, aluno: obj({ ...nomeId, matricula: texto, email }),
      plano: obj(nomeId), periodicidade, valorCentavos: centavos, vencimento: instante, diasEmAtraso: inteiro,
    })),
  }),
  RelatorioFrequencia: obj({
    periodo,
    resumo: obj({
      totalPresencas: inteiro, alunosComPresenca: inteiro, alunosAtivos: inteiro,
      participacaoPercentual: numero, entradasQr: inteiro, entradasManuais: inteiro,
    }),
    presencasPorDia: lista(obj({ data: dia, quantidade: inteiro })),
    alunosMaisFrequentes: lista(obj({ ...nomeId, matricula: texto, email, presencas: inteiro })),
  }),
  RelatorioRisco: obj({
    metodologia: obj({
      tipo: { const: 'HEURISTICA' }, escala: texto,
      classificacao: obj({ baixo: texto, medio: texto, alto: texto }), fatores: lista(texto),
    }),
    resumo: obj({ ...niveis, total: inteiro, emAtencao: inteiro }),
    alunos: lista(ref('RiscoAluno')), paginacao: ref('Paginacao'),
  }),
}
