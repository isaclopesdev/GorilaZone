import { createHash } from 'node:crypto'
import { Prisma, type CategoriaTarefa, type TarefaAcompanhamento } from '../../generated/prisma/client.js'
import type { ContextoAutenticacao as Contexto } from '../../types/express.js'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import { riscoParaAcompanhamento } from '../dashboard-relatorios/dashboard-relatorios.service.js'
import type { Criacao, Filtros, Interacao, Pagina } from './acompanhamento.schema.js'

type Tx = Prisma.TransactionClient
const negado = () => new AppError('Seu perfil não pode realizar esta ação.', 403, 'PERMISSAO_NEGADA')
const ausente = () => new AppError('Tarefa não encontrada.', 404, 'TAREFA_NAO_ENCONTRADA')
const conflito = (mensagem: string) => new AppError(mensagem, 409, 'CONFLITO_TAREFA')
const gestao = (c: Contexto) => c.papel === 'PROPRIETARIO' || c.papel === 'ADMINISTRADOR'
const dataCivil = (dia: string) => new Date(dia + 'T00:00:00Z')
const encerrada = (situacao: string) => situacao === 'CANCELADA' || situacao === 'CONCLUIDA'
const membro = { select: { id: true, status: true, papel: true, usuario: { select: { nome: true, status: true } } } } as const
const campos = {
  id: true, categoria: true, titulo: true, prioridade: true, prazo: true, situacao: true, versao: true,
  proximaAcao: true, proximaData: true, criadoEm: true, atualizadoEm: true, responsavel: membro,
  aluno: { select: { id: true, matricula: true, membro: { select: { usuario: { select: { nome: true } } } } } },
} as const
function escopo(c: Contexto): Prisma.TarefaAcompanhamentoWhereInput {
  if (gestao(c)) return { academiaId: c.academiaId }
  if (c.papel === 'RECEPCIONISTA') return { academiaId: c.academiaId, categoria: 'ADMINISTRATIVA' }
  if (c.papel === 'PROFESSOR') return { academiaId: c.academiaId, categoria: 'TECNICA', responsavelId: c.membroId }
  throw negado()
}
const paginacao = (p: Pagina, total: number) => ({ pagina: p.pagina, limite: p.limite, total, totalPaginas: Math.ceil(total / p.limite) })

export async function listar(c: Contexto, f: Filtros) {
  const filtro: Prisma.TarefaAcompanhamentoWhereInput = {
    alunoId: f.alunoId, categoria: f.categoria, situacao: f.situacao, prioridade: f.prioridade,
    responsavelId: f.responsavelId === 'SEM' ? null : f.responsavelId, nivelRisco: f.risco,
  }
  if (f.busca) {
    const texto = { contains: f.busca, mode: 'insensitive' } as const
    filtro.OR = [{ titulo: texto }, { aluno: { membro: { usuario: { nome: texto } } } }, { aluno: { matricula: texto } }]
  }
  const condicoes: Prisma.TarefaAcompanhamentoWhereInput[] = [escopo(c), filtro]
  if (f.prazo) {
    const academia = await prisma.academia.findUniqueOrThrow({ where: { id: c.academiaId }, select: { fusoHorario: true } })
    const hoje = dataCivil(new Intl.DateTimeFormat('sv-SE', { timeZone: academia.fusoHorario }).format(new Date()))
    condicoes.push({ prazo: f.prazo === 'HOJE' ? hoje : { lt: hoje }, situacao: { notIn: ['CONCLUIDA', 'CANCELADA'] } })
  }
  const where = { AND: condicoes }
  const [total, tarefas] = await prisma.$transaction([
    prisma.tarefaAcompanhamento.count({ where }),
    prisma.tarefaAcompanhamento.findMany({ where, select: campos, orderBy: [{ prazo: 'asc' }, { prioridade: 'desc' }, { id: 'asc' }],
      skip: (f.pagina - 1) * f.limite, take: f.limite }),
  ], { isolationLevel: 'RepeatableRead' })
  return { tarefas, paginacao: paginacao(f, total) }
}
export async function detalhar(c: Contexto, id: string, p: Pagina) {
  const tarefa = await prisma.tarefaAcompanhamento.findFirst({
    where: { AND: [escopo(c), { id }] },
    select: { ...campos, ...(c.papel === 'RECEPCIONISTA' ? {} : { evidencia: true }), _count: { select: { historico: true } },
      historico: { orderBy: { versao: 'desc' }, skip: (p.pagina - 1) * p.limite, take: p.limite,
        select: { id: true, versao: true, acao: true, proximaAcao: true, dataPrevista: true, resultado: true, observacao: true, canal: true, criadoEm: true,
          autor: { select: { id: true, usuario: { select: { nome: true } } } } } },
    },
  })
  if (!tarefa) throw ausente()
  const { _count, historico, ...dados } = tarefa
  return { tarefa: dados, historico, paginacao: paginacao(p, _count.historico) }
}
async function responsavelAtivo(tx: Tx, academiaId: string, id: string, categoria: CategoriaTarefa) {
  // Impede que a inativação do membro ou do usuário ocorra durante a atribuição.
  const linhas = await tx.$queryRaw<{ nome: string }[]> `
    SELECT u.nome FROM membros_academias m JOIN usuarios u ON u.id = m.usuario_id
    WHERE m.academia_id = ${academiaId}::uuid AND m.id = ${id}::uuid AND m.status = 'ATIVO' AND u.status = 'ATIVO'
      AND (m.papel IN ('ADMINISTRADOR', 'PROPRIETARIO') OR m.papel::text = ${categoria === 'TECNICA' ? 'PROFESSOR' : 'RECEPCIONISTA'})
    FOR SHARE OF m, u`
  if (!linhas[0]) throw new AppError('Escolha um responsável ativo da categoria e da academia.', 422, 'RESPONSAVEL_INVALIDO')
  return linhas[0].nome
}
async function travar(tx: Tx, chave: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${chave}, 0))`
}
async function recibo(tx: Tx, c: Contexto, dados: Criacao | Interacao, id = '') {
  const assinatura = createHash('sha256').update(JSON.stringify([id, dados])).digest('hex')
  const chave = { academiaId: c.academiaId, autorId: c.membroId, operacaoId: dados.operacaoId }
  await travar(tx, [chave.academiaId, chave.autorId, chave.operacaoId].join('/'))
  const anterior = await tx.eventoAcompanhamento.findUnique({ where: { academiaId_autorId_operacaoId: chave } })
  if (anterior && assinatura !== anterior.assinatura) throw conflito('Esta operação já foi usada com outros dados.')
  return { chave: { ...chave, assinatura }, anterior }
}

export async function criarTarefa(c: Contexto, d: Criacao) {
  if (!gestao(c)) throw negado()
  return prisma.$transaction(async tx => {
    const { chave, anterior } = await recibo(tx, c, d)
    if (anterior) return { id: anterior.tarefaId, reutilizada: true }
    let evidencia: Awaited<ReturnType<typeof riscoParaAcompanhamento>> | undefined
    if (d.origem === 'RETENCAO' && d.alunoId) {
      evidencia = await riscoParaAcompanhamento(c.academiaId, d.alunoId, tx)
      const origem = { academiaId: c.academiaId, alunoId: d.alunoId, categoria: d.categoria, episodio: evidencia.episodio }
      await travar(tx, Object.values(origem).join('/'))
      const existente = await tx.tarefaAcompanhamento.findFirst({ where: origem, select: { id: true } })
      if (existente) return { id: existente.id, reutilizada: true }
      if (evidencia.nivel === 'BAIXO') throw conflito('O aluno já não apresenta sinal de atenção.')
    } else if (d.alunoId && !await tx.aluno.findFirst({ where: { academiaId: c.academiaId, id: d.alunoId }, select: { id: true } })) {
      throw new AppError('Aluno não encontrado nesta academia.', 404, 'ALUNO_NAO_ENCONTRADO')
    }
    const nome = d.responsavelId ? await responsavelAtivo(tx, c.academiaId, d.responsavelId, d.categoria) : null
    const tarefa = await tx.tarefaAcompanhamento.create({ data: {
      academiaId: c.academiaId, criadorId: c.membroId, categoria: d.categoria, titulo: d.titulo, prazo: dataCivil(d.prazo),
      alunoId: d.alunoId, responsavelId: d.responsavelId, prioridade: d.prioridade, evidencia,
      episodio: evidencia?.episodio, nivelRisco: evidencia?.nivel,
    }, select: { id: true } })
    await tx.eventoAcompanhamento.create({ data: { ...chave, tarefaId: tarefa.id, versao: 1, acao: 'CRIAR', dataPrevista: dataCivil(d.prazo),
      resultado: nome ? 'Tarefa atribuída a ' + nome + '.' : 'Tarefa aberta sem responsável.', observacao: d.observacao } })
    return { id: tarefa.id, reutilizada: false }
  })
}

async function aplicarAcao(tx: Tx, c: Contexto, t: TarefaAcompanhamento, d: Interacao) {
  const mudancas: Prisma.TarefaAcompanhamentoUncheckedUpdateManyInput = { versao: { increment: 1 } }
  if (!gestao(c) && (t.responsavelId !== c.membroId || ['ATRIBUIR','CANCELAR','REABRIR'].includes(d.acao))) throw negado()
  if (encerrada(t.situacao) !== (d.acao === 'REABRIR')) throw conflito('A situação atual não permite esta ação.')
  let resultado = 'resultado' in d ? d.resultado : ''
  switch (d.acao) {
    case 'ATRIBUIR': {
      const nome = d.responsavelId ? await responsavelAtivo(tx, c.academiaId, d.responsavelId, t.categoria) : null
      if (!nome && t.situacao !== 'ABERTA') throw conflito('Uma tarefa em andamento precisa de responsável.')
      mudancas.responsavelId = d.responsavelId
      resultado = nome ? 'Responsável definido como ' + nome + '.' : 'Atribuição removida.'
      break
    }
    case 'INICIAR':
    case 'AGUARDAR':
      if (!t.responsavelId) throw conflito('Atribua um responsável antes de iniciar ou marcar retorno.')
      await responsavelAtivo(tx, c.academiaId, t.responsavelId, t.categoria)
      if (d.acao === 'INICIAR') {
        if (t.situacao === 'EM_ANDAMENTO') throw conflito('A tarefa já está em andamento.')
        mudancas.situacao = 'EM_ANDAMENTO'; mudancas.proximaAcao = null; mudancas.proximaData = null
        resultado = 'Atendimento iniciado.'
      } else {
        mudancas.situacao = 'AGUARDANDO_RETORNO'; mudancas.proximaAcao = d.proximaAcao
        mudancas.proximaData = dataCivil(d.proximaData); mudancas.prazo = dataCivil(d.proximaData)
      }
      break
    case 'REAGENDAR':
      mudancas.prazo = dataCivil(d.prazo)
      if (t.situacao === 'AGUARDANDO_RETORNO') mudancas.proximaData = dataCivil(d.prazo)
      break
    case 'CONCLUIR':
    case 'CANCELAR':
    case 'REABRIR':
      mudancas.situacao = { CONCLUIR: 'CONCLUIDA', CANCELAR: 'CANCELADA', REABRIR: 'ABERTA' }[d.acao] as 'CONCLUIDA' | 'CANCELADA' | 'ABERTA'
      mudancas.proximaAcao = null; mudancas.proximaData = null
      break
    case 'REGISTRAR': break
  }
  return { mudancas, resultado }
}
export async function registrar(c: Contexto, tarefaId: string, d: Interacao) {
  return prisma.$transaction(async tx => {
    const { chave, anterior } = await recibo(tx, c, d, tarefaId)
    const where = { AND: [escopo(c), { id: tarefaId }] }
    const atual = await tx.tarefaAcompanhamento.findFirst({ where })
    if (!atual) throw ausente()
    if (anterior) return { id: tarefaId, reutilizada: true }
    if (atual.versao !== d.versao) throw conflito('Outra pessoa atualizou a tarefa. Recarregue o histórico.')
    const { mudancas, resultado } = await aplicarAcao(tx, c, atual, d)
    const gravada = await tx.tarefaAcompanhamento.updateMany({ where: { ...where, versao: d.versao }, data: mudancas })
    if (!gravada.count) throw conflito('Outra pessoa atualizou a tarefa. Recarregue o histórico.')
    await tx.eventoAcompanhamento.create({ data: { ...chave, tarefaId, versao: d.versao + 1, acao: d.acao,
      resultado, observacao: d.observacao, canal: 'canal' in d ? d.canal : null,
      proximaAcao: d.acao === 'AGUARDAR' ? d.proximaAcao : null,
      dataPrevista: d.acao === 'AGUARDAR' ? dataCivil(d.proximaData) : d.acao === 'REAGENDAR' ? dataCivil(d.prazo) : null } })
    return { id: tarefaId, reutilizada: false }
  })
}
