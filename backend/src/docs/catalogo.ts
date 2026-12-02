import type { ZodType } from 'zod'

import * as acompanhamento from '../modules/acompanhamento/acompanhamento.schema.js'
import * as alunos from '../modules/alunos/alunos.schema.js'
import * as auth from '../modules/auth/auth.schema.js'
import * as avaliacoes from '../modules/avaliacoes/avaliacoes.schema.js'
import * as comercial from '../modules/comercial/comercial.schema.js'
import * as conta from '../modules/conta/conta.schema.js'
import * as equipe from '../modules/equipe/equipe.schema.js'
import * as frequencias from '../modules/frequencias/frequencias.schema.js'
import * as matriculas from '../modules/matriculas/matriculas.schema.js'
import * as notificacoes from '../modules/notificacoes/notificacoes.schema.js'
import * as pagamentos from '../modules/pagamentos/pagamentos.schema.js'
import * as planos from '../modules/planos/planos.schema.js'
import * as relatorios from '../modules/dashboard-relatorios/dashboard-relatorios.schema.js'
import * as treinos from '../modules/treinos/treinos.schema.js'
import { lista, nulo, obj, ref, type Schema } from './schemas.js'

const gestao = ['PROPRIETARIO', 'ADMINISTRADOR']
const recepcao = [...gestao, 'RECEPCIONISTA']
const instrucao = [...gestao, 'PROFESSOR']
const operacao = [...recepcao, 'PROFESSOR']
const aluno = ['ALUNO']
const autenticado = [...operacao, ...aluno]

type Opcoes = {
  repeticao?: boolean
  sucesso?: number
  corpo?: ZodType
  consulta?: ZodType
  papeis?: string[]
  erros?: number[]
  exemplo?: Record<string, unknown>
  descricao?: string
  cookie?: boolean
  retornaCookie?: boolean
  semEnvelope?: boolean
}
type Linha = [
  metodo: 'get' | 'post' | 'patch', caminho: string, resumo: string,
  dados?: Schema, opcoes?: Opcoes,
]

function grupo(tag: string, prefixo: string, linhas: Linha[]) {
  return linhas.map(([metodo, caminho, resumo, dados, opcoes]) => ({
    tag, metodo, caminho: prefixo + caminho, resumo, dados, ...opcoes,
  }))
}

const campo = (chave: string, nome: string) => obj({ [chave]: ref(nome) })
const colecao = (chave: string, nome: string) => obj({ [chave]: lista(ref(nome)) })
const paginada = (chave: string, nome: string) =>
  obj({ [chave]: lista(ref(nome)), paginacao: ref('Paginacao') })
const perfil = campo('aluno', 'Aluno')
const avaliacao = campo('avaliacao', 'Avaliacao')
const frequencia = campo('frequencia', 'Frequencia')
const matricula = campo('matricula', 'Matricula')
const pagamento = campo('pagamento', 'Pagamento')
const membro = campo('membro', 'Membro')
const plano = campo('plano', 'Plano')
const aviso = campo('notificacao', 'Aviso')
const treino = campo('treino', 'Treino')
const execucao = campo('execucao', 'Execucao')

export const catalogo = [
  ...grupo('Acompanhamento', '/acompanhamento', [
    ['get', '', 'Listar tarefas visíveis da academia', paginada('tarefas', 'TarefaInterna'), {
      consulta: acompanhamento.filtros, papeis: operacao, descricao: 'Recepção consulta administrativas. Professor consulta as técnicas atribuídas ao próprio vínculo.',
    }],
    ['post', '', 'Criar tarefa ou converter um alerta de retenção', ref('ReciboTarefa'), {
      sucesso: 201, repeticao: true, corpo: acompanhamento.criar, papeis: gestao, erros: [404, 409],
    }],
    ['get', '/{tarefaId}', 'Consultar tarefa e histórico interno', ref('DetalheTarefa'), {
      consulta: acompanhamento.pagina, papeis: operacao, erros: [404],
    }],
    ['post', '/{tarefaId}/interacoes', 'Registrar ação, atribuição ou conclusão', ref('ReciboTarefa'), {
      corpo: acompanhamento.interagir, papeis: operacao, erros: [404, 409],
      descricao: 'Atribuir, cancelar e reabrir exigem gestão. O responsável pode registrar o resultado de um contato realizado por uma pessoa. Cada ação usa a versão lida e uma chave de operação.',
    }],
  ]),
  ...grupo('Sistema', '', [
    ['get', '/', 'Apresentação da API'],
    ['get', '/health', 'Verificar a API e o PostgreSQL', ref('Saude'), { semEnvelope: true, erros: [503] }],
  ]),
  ...grupo('Autenticação', '/auth', [
    ['post', '/cadastro-academia', 'Cadastrar academia e proprietário', ref('CadastroAcademia'), {
      sucesso: 201, corpo: auth.cadastroAcademiaSchema, erros: [409, 429],
      exemplo: { academia: { nome: 'Academia Exemplo' }, proprietario: {
        nome: 'Responsável de teste', email: 'proprietario@example.com', senha: 'SenhaDemo2026!',
      } },
    }],
    ['post', '/login', 'Entrar no painel ou no app', ref('Login'), {
      corpo: auth.loginSchema, erros: [401, 403, 409, 429], retornaCookie: true,
      exemplo: { email: 'proprietario@example.com', senha: 'SenhaDemo2026!', cliente: 'WEB' },
      descricao: 'WEB recebe cookie HttpOnly. MOBILE devolve o refresh token no JSON e exige vínculo de aluno. Com vários vínculos ativos, informe academiaSlug da resposta ACADEMIA_SELECAO_NECESSARIA.',
    }],
    ['post', '/refresh', 'Renovar a sessão da academia ativa', ref('Login'), {
      corpo: auth.renovarSessaoSchema, erros: [401, 403, 429], cookie: true, retornaCookie: true,
      exemplo: { cliente: 'WEB' },
      descricao: 'Use o cookie em WEB ou refreshToken no corpo em MOBILE. A renovação mantém o vínculo escolhido.',
    }],
    ['post', '/logout', 'Encerrar a sessão', undefined, {
      corpo: auth.encerrarSessaoSchema, cookie: true, retornaCookie: true, exemplo: { cliente: 'WEB' },
      descricao: 'WEB usa o cookie. MOBILE envia o refreshToken para revogar a família da sessão.',
    }],
    ['get', '/me', 'Consultar identidade e academia da sessão', ref('Sessao'), { papeis: autenticado, erros: [404] }],
  ]),
  ...grupo('Segurança da conta', '/conta', [
    ['get', '/seguranca', 'Consultar e-mail e verificação', ref('Seguranca'), { papeis: autenticado }],
    ['post', '/email/solicitar', 'Enviar código ao e-mail da conta', undefined, {
      papeis: autenticado, sucesso: 202, erros: [409, 429, 503],
      descricao: 'Requer SMTP configurado. O código vale por 15 minutos.',
    }],
    ['post', '/email/confirmar', 'Confirmar a posse do e-mail', ref('EmailVerificado'), {
      papeis: autenticado, corpo: conta.confirmarEmailSchema, erros: [422, 429],
      exemplo: { codigo: '1A2B-3C4D-5E6F-7081-92AB' },
    }],
    ['patch', '/senha', 'Alterar senha com a senha atual', undefined, {
      papeis: autenticado, corpo: conta.alterarSenhaSchema, erros: [409, 422, 429],
      descricao: 'Revoga as sessões da conta depois da alteração.',
    }],
    ['post', '/recuperacao', 'Solicitar recuperação de senha', undefined, {
      sucesso: 202, corpo: conta.pedirRecuperacaoSchema, erros: [429, 503], exemplo: { email: 'aluno@example.com' },
      descricao: 'O retorno é igual para qualquer e-mail válido. O envio ocorre para contas ativas com endereço verificado.',
    }],
    ['post', '/recuperacao/confirmar', 'Redefinir senha com código de uso único', undefined, {
      corpo: conta.confirmarRecuperacaoSchema, erros: [422, 429],
      exemplo: { email: 'aluno@example.com', codigo: '1A2B-3C4D-5E6F-7081-92AB', novaSenha: 'SenhaNova2026!' },
      descricao: 'O código expira em 15 minutos. A redefinição revoga as sessões da conta.',
    }],
  ]),
  ...grupo('Público', '/public', [
    ['post', '/leads', 'Enviar interesse comercial', ref('Lead'), {
      sucesso: 201, corpo: comercial.criarLeadComercialSchema, erros: [429],
    }],
    ['post', '/alunos/ativar', 'Ativar o primeiro acesso do aluno', ref('AcessoAtivado'), {
      corpo: alunos.ativarContaAlunoSchema, erros: [403, 404, 409, 410, 429],
      exemplo: { codigo: '123456789012', senha: 'SenhaDemo2026!' },
      descricao: 'Use o código emitido no painel. Se a conta já tem senha, omita o campo senha.',
    }],
    ['post', '/equipe/convites/consultar', 'Consultar convite sem expor token na URL', campo('convite', 'ConvitePublico'), { corpo: equipe.consultarConviteEquipeSchema, erros: [404, 409, 410, 429] }],
    ['post', '/equipe/convites/aceitar', 'Aceitar convite de equipe', ref('ConviteAceito'), {
      corpo: equipe.aceitarConviteEquipeSchema, erros: [401, 403, 404, 409, 410, 422, 429], descricao: 'Conta nova exige senha forte e confirmacaoSenha. Conta existente exige a senha atual, preservada com seus demais vínculos.',
    }],
  ]),
  ...grupo('Alunos', '/alunos', [
    ['get', '', 'Listar alunos da academia', paginada('alunos', 'AlunoListagem'), {
      papeis: operacao, consulta: alunos.listarAlunosQuerySchema,
    }],
    ['post', '', 'Cadastrar aluno', perfil, {
      papeis: recepcao, sucesso: 201, corpo: alunos.criarAlunoSchema, erros: [409],
      exemplo: { nome: 'Aluno de teste', email: 'aluno@example.com' },
    }],
    ['get', '/meu-perfil', 'Consultar o próprio cadastro', perfil, { papeis: aluno, erros: [404] }],
    ['patch', '/meu-perfil', 'Editar o próprio nome e telefone', perfil, {
      papeis: aluno, corpo: alunos.atualizarMeuPerfilSchema, erros: [404],
      exemplo: { nome: 'Nome atualizado', telefone: '11900000000' },
      descricao: 'O nome pertence à conta. O telefone pertence ao cadastro na academia ativa. Envie null para remover o telefone.',
    }],
    ['get', '/{alunoId}', 'Consultar aluno por ID', perfil, { papeis: operacao, erros: [404] }],
    ['patch', '/{alunoId}', 'Atualizar dados cadastrais', perfil, {
      papeis: recepcao, corpo: alunos.atualizarDadosAlunoSchema, erros: [404, 409],
    }],
    ['patch', '/{alunoId}/status', 'Alterar situação do aluno', perfil, {
      papeis: recepcao, corpo: alunos.atualizarStatusAlunoSchema, erros: [404, 409],
    }],
    ['post', '/{alunoId}/ativacao', 'Emitir código de primeiro acesso', campo('ativacao', 'Ativacao'), {
      papeis: recepcao, sucesso: 201, erros: [404, 409],
      descricao: 'Para cadastro ativo com vínculo convidado. O código de 12 dígitos vale por 24 horas.',
    }],
  ]),
  ...grupo('Equipe', '/equipe', [
    ['get', '', 'Listar equipe', obj({ membros: lista(ref('Membro')), paginacao: ref('Paginacao'), emailDisponivel: { type: 'boolean' } }), { papeis: gestao, consulta: equipe.listarEquipeQuerySchema }],
    ['post', '/convites', 'Criar convite de equipe', ref('ConviteCriado'), {
      papeis: gestao, sucesso: 201, corpo: equipe.criarConviteEquipeSchema, erros: [409],
      descricao: 'O convite vale por sete dias. linkAceite permite compartilhamento manual, com token apenas no fragmento. enviarEmail solicita envio; ACEITO_SMTP confirma aceite pelo servidor SMTP, não entrega na caixa do destinatário.',
    }],
    ['post', '/convites/{conviteId}/reemitir', 'Substituir convite e invalidar o link anterior', ref('ConviteCriado'), { papeis: gestao, corpo: equipe.reemitirConviteEquipeSchema, erros: [404, 409] }],
    ['post', '/convites/{conviteId}/revogar', 'Revogar convite pendente', campo('convite', 'ConviteEquipe'), { papeis: gestao, erros: [404, 409] }],
    ['get', '/{membroId}', 'Consultar membro da equipe', membro, { papeis: gestao, erros: [404] }],
    ['patch', '/{membroId}', 'Atualizar membro e perfil do professor', membro, {
      papeis: gestao, corpo: equipe.atualizarMembroEquipeSchema, erros: [404, 409],
    }],
    ['patch', '/{membroId}/status', 'Alterar situação do membro', membro, {
      papeis: gestao, corpo: equipe.atualizarStatusMembroEquipeSchema, erros: [404, 409],
    }],
  ]),
  ...grupo('Planos', '/planos', [
    ['get', '', 'Listar planos', paginada('planos', 'Plano'), { papeis: recepcao, consulta: planos.listarPlanosQuerySchema }],
    ['post', '', 'Criar plano', plano, {
      papeis: gestao, sucesso: 201, corpo: planos.criarPlanoSchema, erros: [409],
      exemplo: { nome: 'Plano mensal', valorCentavos: 9900, periodicidade: 'MENSAL' },
    }],
    ['get', '/{planoId}', 'Consultar plano', plano, { papeis: recepcao, erros: [404] }],
    ['patch', '/{planoId}', 'Atualizar plano', plano, { papeis: gestao, corpo: planos.atualizarPlanoSchema, erros: [404, 409] }],
    ['patch', '/{planoId}/status', 'Ativar ou inativar plano', plano, {
      papeis: gestao, corpo: planos.atualizarStatusPlanoSchema, erros: [404, 409],
    }],
  ]),
  ...grupo('Matrículas', '/matriculas', [
    ['get', '', 'Listar matrículas', paginada('matriculas', 'Matricula'), {
      papeis: recepcao, consulta: matriculas.listarMatriculasQuerySchema,
    }],
    ['get', '/minha', 'Consultar a própria matrícula mais recente', obj({ matricula: nulo(ref('Matricula')) }), {
      papeis: aluno, erros: [404], descricao: 'Retorna matrícula igual a null quando ainda não existe registro para este vínculo.',
    }],
    ['post', '', 'Vincular aluno ao plano', matricula, {
      papeis: recepcao, sucesso: 201, corpo: matriculas.criarMatriculaSchema, erros: [404, 409],
    }],
    ['get', '/{matriculaId}', 'Consultar matrícula', matricula, { papeis: recepcao, erros: [404] }],
    ['patch', '/{matriculaId}', 'Atualizar matrícula', matricula, {
      papeis: recepcao, corpo: matriculas.atualizarMatriculaSchema, erros: [404, 409],
    }],
    ['patch', '/{matriculaId}/status', 'Alterar status da matrícula', matricula, {
      papeis: recepcao, corpo: matriculas.atualizarStatusMatriculaSchema, erros: [404, 409],
    }],
  ]),
  ...grupo('Pagamentos', '/pagamentos', [
    ['get', '', 'Listar registros financeiros', paginada('pagamentos', 'Pagamento'), {
      papeis: recepcao, consulta: pagamentos.listarPagamentosQuerySchema,
    }],
    ['get', '/meus', 'Consultar o próprio extrato', colecao('pagamentos', 'Pagamento'), { papeis: aluno, erros: [404] }],
    ['post', '', 'Registrar um pagamento recebido', pagamento, {
      papeis: recepcao, sucesso: 201, corpo: pagamentos.criarPagamentoSchema, erros: [404, 409],
      descricao: 'O valor é informado em centavos e o registro representa um recebimento lançado pela equipe.',
    }],
    ['get', '/{pagamentoId}', 'Consultar pagamento', pagamento, { papeis: recepcao, erros: [404] }],
    ['post', '/{pagamentoId}/estornar', 'Registrar estorno', pagamento, {
      papeis: gestao, corpo: pagamentos.estornarPagamentoSchema, erros: [404, 409],
    }],
  ]),
  ...grupo('Treinos', '/treinos', [
    ['get', '', 'Listar fichas de treino', paginada('treinos', 'Treino'), { papeis: instrucao, consulta: treinos.listarTreinosQuerySchema }],
    ['post', '', 'Criar ficha para um aluno', treino, { papeis: instrucao, sucesso: 201, corpo: treinos.criarTreinoSchema, erros: [404, 409] }],
    ['get', '/meus', 'Consultar minhas fichas ativas', colecao('treinos', 'Treino'), { papeis: aluno, erros: [404] }],
    ['get', '/hoje', 'Consultar fichas do dia no fuso da academia', colecao('treinos', 'Treino'), { papeis: aluno, erros: [404] }],
    ['get', '/meu-historico', 'Consultar treinos concluídos', colecao('execucoes', 'Execucao'), { papeis: aluno, erros: [404] }],
    ['get', '/execucoes/em-andamento', 'Consultar execução para retomar', obj({ execucao: nulo(ref('Execucao')) }), { papeis: aluno, erros: [404] }],
    ['get', '/{treinoId}', 'Consultar ficha de treino', treino, { papeis: instrucao, erros: [404] }],
    ['patch', '/{treinoId}', 'Atualizar ficha e exercícios', treino, { papeis: instrucao, corpo: treinos.atualizarTreinoSchema, erros: [404, 409] }],
    ['patch', '/{treinoId}/status', 'Ativar ou inativar ficha', treino, { papeis: instrucao, corpo: treinos.atualizarStatusTreinoSchema, erros: [404, 409] }],
    ['post', '/{treinoId}/execucoes', 'Iniciar execução da ficha', execucao, { papeis: aluno, sucesso: 201, erros: [404, 409] }],
    ['patch', '/execucoes/{execucaoId}/progresso', 'Salvar séries, repetições e cargas', execucao, {
      papeis: aluno, corpo: treinos.atualizarProgressoExecucaoSchema, erros: [404, 409],
      descricao: 'Campos omitidos preservam o valor existente. Envie null nos campos opcionais para limpar um registro.',
    }],
    ['patch', '/execucoes/{execucaoId}/finalizar', 'Concluir treino e registrar histórico', execucao, {
      papeis: aluno, corpo: treinos.finalizarExecucaoSchema, erros: [404, 409],
    }],
    ['patch', '/execucoes/{execucaoId}/cancelar', 'Cancelar execução', execucao, {
      papeis: aluno, corpo: treinos.cancelarExecucaoSchema, erros: [404, 409], exemplo: {},
    }],
  ]),
  ...grupo('Presença', '/frequencias', [
    ['get', '', 'Listar entradas da academia', paginada('frequencias', 'Frequencia'), {
      papeis: recepcao, consulta: frequencias.listarFrequenciasQuerySchema,
    }],
    ['get', '/meu-qr', 'Gerar QR temporário de entrada', campo('qr', 'Qr'), {
      papeis: aluno, erros: [404, 409], descricao: 'Requer matrícula ativa. O código assinado vale por 120 segundos.',
    }],
    ['get', '/minhas', 'Consultar meu histórico de presença', colecao('frequencias', 'Frequencia'), { papeis: aluno, erros: [404] }],
    ['post', '/manual', 'Registrar entrada manual', frequencia, {
      papeis: recepcao, sucesso: 201, corpo: frequencias.registrarManualSchema, erros: [404, 409],
    }],
    ['post', '/qr', 'Registrar entrada por QR', frequencia, {
      papeis: recepcao, sucesso: 201, corpo: frequencias.registrarQrSchema, erros: [404, 409, 410],
      descricao: 'O token deve pertencer a um aluno da academia ativa. Entradas duplicadas são rejeitadas.',
    }],
  ]),
  ...grupo('Avaliações', '/avaliacoes', [
    ['get', '', 'Listar avaliações da academia', paginada('avaliacoes', 'Avaliacao'), {
      papeis: instrucao, consulta: avaliacoes.listarAvaliacoesQuerySchema,
    }],
    ['get', '/minhas', 'Consultar minhas avaliações', colecao('avaliacoes', 'Avaliacao'), { papeis: aluno, erros: [404] }],
    ['post', '', 'Registrar avaliação física', avaliacao, {
      papeis: instrucao, sucesso: 201, corpo: avaliacoes.criarAvaliacaoSchema, erros: [404, 409],
    }],
    ['get', '/{avaliacaoId}', 'Consultar avaliação', avaliacao, { papeis: instrucao, erros: [404] }],
    ['patch', '/{avaliacaoId}', 'Atualizar medidas da avaliação', avaliacao, {
      papeis: instrucao, corpo: avaliacoes.atualizarAvaliacaoSchema, erros: [404, 409],
    }],
  ]),
  ...grupo('Comunicação', '/notificacoes', [
    ['get', '', 'Listar avisos enviados', paginada('notificacoes', 'Aviso'), {
      papeis: operacao, consulta: notificacoes.listarNotificacoesQuerySchema,
    }],
    ['post', '', 'Enviar aviso para alunos da academia', aviso, {
      papeis: operacao, sucesso: 201, corpo: notificacoes.criarNotificacaoSchema, erros: [404, 409],
      exemplo: { tipo: 'GERAL', titulo: 'Horário de sábado', mensagem: 'A academia abre às 8h.', todosAlunos: true },
      descricao: 'Use todosAlunos ou alunoIds. O aviso entra na caixa do aplicativo.',
    }],
    ['get', '/{notificacaoId}', 'Consultar aviso e destinatários', aviso, { papeis: operacao, erros: [404] }],
    ['get', '/minhas', 'Consultar minha caixa de avisos', ref('CaixaAvisos'), {
      papeis: aluno, consulta: notificacoes.listarMinhasNotificacoesQuerySchema,
    }],
    ['patch', '/minhas/{notificacaoId}/lida', 'Marcar um aviso como lido', campo('notificacao', 'AvisoLido'), {
      papeis: aluno, erros: [404],
    }],
    ['patch', '/minhas/lidas', 'Marcar todos os meus avisos como lidos', ref('AvisosAtualizados'), { papeis: aluno }],
  ]),
  ...grupo('Gestão e relatórios', '', [
    ['get', '/dashboard/resumo', 'Consultar indicadores da academia', campo('resumo', 'ResumoDashboard'), { papeis: recepcao, erros: [404] }],
    ['get', '/relatorios/financeiro', 'Gerar relatório financeiro', campo('relatorio', 'RelatorioFinanceiro'), {
      papeis: gestao, consulta: relatorios.periodoRelatorioSchema, erros: [404],
    }],
    ['get', '/relatorios/frequencia', 'Gerar relatório de frequência', campo('relatorio', 'RelatorioFrequencia'), {
      papeis: recepcao, consulta: relatorios.periodoRelatorioSchema, erros: [404],
    }],
    ['get', '/relatorios/risco-abandono', 'Consultar sinais de risco de abandono', campo('relatorio', 'RelatorioRisco'), {
      papeis: instrucao, consulta: relatorios.riscoAbandonoQuerySchema,
      descricao: 'Pontuação heurística baseada em frequência, treinos e tempo de matrícula.',
    }],
  ]),
]
export type Operacao = (typeof catalogo)[number]
