import { env } from '../../config/env.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { AppError } from '../../lib/app-error.js'
import { emailContaDisponivel, enviarEmailConviteEquipe } from '../../lib/email-conta.js'
import { criarHashSenha, verificarSenha } from '../../lib/password.js'
import { prisma } from '../../lib/prisma.js'
import { criarHashToken, criarTokenOpaco } from '../../lib/tokens.js'
import { travarUsuario } from '../../lib/travar-usuario.js'
import { senhaNovaEquipeSchema, type AceitarConviteEquipeInput, type AtualizarMembroEquipeInput,
  type AtualizarStatusMembroEquipeInput, type CriarConviteEquipeInput, type ListarEquipeQuery } from './equipe.schema.js'

type Db = Prisma.TransactionClient
export type ContextoEquipe = { academiaId: string; membroSolicitanteId: string; papelSolicitante: string }
const membroSelect = {
  id: true, papel: true, status: true, entrouEm: true, criadoEm: true, atualizadoEm: true, desativadoEm: true,
  usuario: { select: { id: true, nome: true, email: true, status: true, emailVerificadoEm: true, ultimoLoginEm: true } },
  perfilProfessor: { select: { id: true, cref: true, especialidades: true, observacoes: true, criadoEm: true, atualizadoEm: true } },
} as const
const conviteSelect = { id: true, email: true, papel: true, expiraEm: true, aceitoEm: true, revogadoEm: true, criadoEm: true } as const
type Convite = Prisma.ConviteAcademiaGetPayload<{ select: typeof conviteSelect }>
type Membro = Prisma.MembroAcademiaGetPayload<{ select: typeof membroSelect }>
function statusConvite(c: Convite) { return c.aceitoEm ? 'ACEITO' : c.revogadoEm ? 'REVOGADO' : c.expiraEm <= new Date() ? 'EXPIRADO' : 'PENDENTE' }
const resumoConvite = (c: Convite) => ({ ...c, status: statusConvite(c) })
function erro(mensagem: string, status: number, codigo: string): never { throw new AppError(mensagem, status, codigo) }
async function travarConvites(db: Db, academiaId: string, email: string) {
  // Serialize all invitation transitions for the same academy and email.
  await db.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${academiaId + ':' + email}, 0))`
}
async function autorizar(db: Db, c: ContextoEquipe, alvo?: { id: string; papel: string }, status = false) {
  const autor = await db.membroAcademia.findFirst({ where: { id: c.membroSolicitanteId, academiaId: c.academiaId, status: 'ATIVO', academia: { status: 'ATIVA' } } })
  if (!autor || !['PROPRIETARIO', 'ADMINISTRADOR'].includes(autor.papel)) erro('Você não possui permissão para gerenciar a equipe.', 403, 'PERMISSAO_NEGADA')
  if (alvo && autor.papel === 'ADMINISTRADOR' && (alvo.papel === 'PROPRIETARIO' || (alvo.papel === 'ADMINISTRADOR' && (status || alvo.id !== autor.id)))) erro('Administradores não podem gerenciar o proprietário ou outros administradores.', 403, 'HIERARQUIA_EQUIPE_NEGADA')
  if (status && alvo && (alvo.papel === 'PROPRIETARIO' || alvo.id === autor.id)) erro('Não é permitido alterar a situação do proprietário ou do próprio vínculo.', 403, 'ALTERACAO_STATUS_NEGADA')
  return autor
}
async function registrar(db: Db, c: ContextoEquipe, alvoMembroId: string, acao: string, detalhes: Prisma.InputJsonObject = {}, conviteId?: string) {
  await db.operacaoEquipe.create({ data: { academiaId: c.academiaId, autorMembroId: c.membroSolicitanteId, alvoMembroId, acao, detalhes, conviteId } })
}
async function tratarDuplicidade<T>(operacao: () => Promise<T>): Promise<T> {
  try { return await operacao() } catch (e) {
    if (e && typeof e === 'object' && 'code' in e && e.code === 'P2002') erro('Já existe um cadastro com este e-mail ou CREF na academia.', 409, 'CADASTRO_DUPLICADO')
    throw e
  }
}
async function membroNaAcademia(db: Db, academiaId: string, membroId: string) {
  const membro = await db.membroAcademia.findFirst({ where: { id: membroId, academiaId, papel: { not: 'ALUNO' } }, select: membroSelect })
  if (!membro) erro('Membro da equipe não encontrado.', 404, 'MEMBRO_EQUIPE_NAO_ENCONTRADO')
  return membro
}
async function adicionarConvites(db: Db, academiaId: string, membros: Membro[]) {
  const convites = await db.conviteAcademia.findMany({ where: { academiaId, email: { in: membros.map(m => m.usuario.email) } }, select: conviteSelect, orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }] })
  return membros.map(m => { const convite = convites.find(c => c.email === m.usuario.email); return { ...m, convite: convite ? resumoConvite(convite) : null } })
}
export async function listarEquipe(academiaId: string, f: ListarEquipeQuery) {
  const where: Prisma.MembroAcademiaWhereInput = { academiaId, papel: f.papel ?? { not: 'ALUNO' }, ...(f.status ? { status: f.status } : {}),
    ...(f.busca ? { OR: [{ usuario: { nome: { contains: f.busca, mode: 'insensitive' } } }, { usuario: { email: { contains: f.busca, mode: 'insensitive' } } }, { perfilProfessor: { is: { cref: { contains: f.busca, mode: 'insensitive' } } } }] } : {}) }
  return prisma.$transaction(async db => {
    const total = await db.membroAcademia.count({ where })
    const membros = await db.membroAcademia.findMany({ where, select: membroSelect, skip: (f.pagina - 1) * f.limite, take: f.limite, orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }] })
    return { membros: await adicionarConvites(db, academiaId, membros), paginacao: { pagina: f.pagina, limite: f.limite, total, totalPaginas: Math.ceil(total / f.limite) }, emailDisponivel: emailContaDisponivel }
  }, { isolationLevel: 'RepeatableRead' })
}
export async function buscarMembroEquipePorId(academiaId: string, membroId: string) {
  const membro = await membroNaAcademia(prisma, academiaId, membroId)
  const [decorados, operacoes, convites] = await Promise.all([
    adicionarConvites(prisma, academiaId, [membro]),
    prisma.operacaoEquipe.findMany({ where: { academiaId, alvoMembroId: membroId }, orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }], take: 50,
      select: { id: true, acao: true, detalhes: true, criadoEm: true, autor: { select: { id: true, papel: true, usuario: { select: { nome: true } } } } } }),
    prisma.conviteAcademia.findMany({ where: { academiaId, email: membro.usuario.email }, select: conviteSelect, orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }], take: 50 }),
  ])
  return { ...decorados[0]!, operacoes, convites: convites.map(resumoConvite), emailDisponivel: emailContaDisponivel }
}
async function disponibilizarConvite(r: { convite: Convite; membro: Membro; token: string; academia: string }, enviarEmail: boolean) {
  const linkAceite = new URL('/convites/equipe', env.webUrl); linkAceite.hash = r.token
  let estado: 'NAO_SOLICITADO' | 'INDISPONIVEL' | 'ACEITO_SMTP' | 'FALHOU' = 'NAO_SOLICITADO'
  if (enviarEmail) {
    estado = 'INDISPONIVEL'
    if (emailContaDisponivel) {
      try { estado = await enviarEmailConviteEquipe(r.convite.email, r.academia, r.convite.papel.toLowerCase(), linkAceite.toString()) ? 'ACEITO_SMTP' : 'FALHOU' }
      catch { estado = 'FALHOU' } // SMTP errors can contain secrets; return only a safe outcome.
    }
  }
  return { convite: resumoConvite(r.convite), membro: r.membro, linkAceite: linkAceite.toString(), email: { disponivel: emailContaDisponivel, estado } }
}
export async function criarConviteEquipe(c: ContextoEquipe, dados: CriarConviteEquipeInput) {
  const token = criarTokenOpaco()
  const resultado = await tratarDuplicidade(() => prisma.$transaction(async db => {
    await travarConvites(db, c.academiaId, dados.email)
    const autor = await autorizar(db, c)
    if (dados.papel === 'ADMINISTRADOR' && autor.papel !== 'PROPRIETARIO') erro('Somente o proprietário pode convidar administradores.', 403, 'CONVITE_ADMINISTRADOR_NEGADO')
    const anterior = await db.conviteAcademia.findFirst({ where: { academiaId: c.academiaId, email: dados.email }, orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }] })
    if (anterior && statusConvite(anterior) === 'PENDENTE') erro('Já existe um convite pendente. Use reemitir para substituí-lo.', 409, 'CONVITE_PENDENTE_EXISTENTE')
    let usuario = await db.usuario.findUnique({ where: { email: dados.email } })
    if (!usuario) usuario = await db.usuario.create({ data: { nome: dados.nome, email: dados.email, status: 'PENDENTE' } })
    await travarUsuario(db, usuario.id)
    if (['BLOQUEADO', 'DESATIVADO'].includes(usuario.status)) erro('Esta conta não está disponível para convites.', 409, 'USUARIO_NAO_DISPONIVEL')
    let membro = await db.membroAcademia.findUnique({ where: { academiaId_usuarioId: { academiaId: c.academiaId, usuarioId: usuario.id } }, select: membroSelect })
    if (membro && (membro.status !== 'CONVIDADO' || membro.papel !== dados.papel)) erro('Esta conta já possui um vínculo na academia. Gerencie o vínculo existente.', 409, 'USUARIO_JA_VINCULADO')
    if (!membro) membro = await db.membroAcademia.create({ data: { academiaId: c.academiaId, usuarioId: usuario.id, papel: dados.papel, status: 'CONVIDADO' }, select: membroSelect })
    if (dados.papel === 'PROFESSOR') await db.professor.upsert({ where: { academiaId_membroId: { academiaId: c.academiaId, membroId: membro.id } }, create: { academiaId: c.academiaId, membroId: membro.id, ...dados.professor }, update: dados.professor ?? {} })
    const agora = new Date(Math.max(Date.now(), (anterior?.criadoEm.getTime() ?? 0) + 1))
    await db.conviteAcademia.updateMany({ where: { academiaId: c.academiaId, email: dados.email, aceitoEm: null, revogadoEm: null }, data: { revogadoEm: agora } })
    const convite = await db.conviteAcademia.create({ data: { academiaId: c.academiaId, criadoPorMembroId: autor.id, email: dados.email, papel: dados.papel, tokenHash: criarHashToken(token), expiraEm: new Date(agora.getTime() + 7 * 86400000), criadoEm: agora }, select: conviteSelect })
    await registrar(db, c, membro.id, 'CONVIDAR', { papel: dados.papel }, convite.id)
    const academia = await db.academia.findUniqueOrThrow({ where: { id: c.academiaId }, select: { nome: true } })
    return { convite, membro: await membroNaAcademia(db, c.academiaId, membro.id), token, academia: academia.nome }
  }))
  return disponibilizarConvite(resultado, dados.enviarEmail ?? false)
}
export async function gerenciarConviteEquipe(c: ContextoEquipe, conviteId: string, acao: 'REEMITIR' | 'REVOGAR', enviarEmail = false) {
  const resultado = await prisma.$transaction(async db => {
    const inicial = await db.conviteAcademia.findFirst({ where: { id: conviteId, academiaId: c.academiaId } })
    if (!inicial) erro('Convite não encontrado.', 404, 'CONVITE_INVALIDO')
    await travarConvites(db, c.academiaId, inicial.email)
    const convite = await db.conviteAcademia.findUniqueOrThrow({ where: { id: conviteId } })
    const membro = await db.membroAcademia.findFirst({ where: { academiaId: c.academiaId, usuario: { email: convite.email } }, select: membroSelect })
    if (!membro) erro('Vínculo do convite não encontrado.', 409, 'VINCULO_CONVITE_INVALIDO')
    await autorizar(db, c, membro, true)
    if (convite.aceitoEm || membro.status !== 'CONVIDADO') erro('O convite já foi utilizado ou o vínculo não aguarda aceite.', 409, 'CONVITE_JA_ACEITO')
    if (acao === 'REVOGAR' && convite.revogadoEm) return { convite: resumoConvite(convite) }
    const atual = await db.conviteAcademia.findFirst({ where: { academiaId: c.academiaId, email: convite.email }, orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }] })
    if (atual?.id !== convite.id) erro('Este convite foi substituído. Atualize os detalhes do funcionário.', 409, 'CONVITE_SUBSTITUIDO')
    const agora = new Date(Math.max(Date.now(), convite.criadoEm.getTime() + 1))
    await db.conviteAcademia.update({ where: { id: convite.id }, data: { revogadoEm: convite.revogadoEm ?? agora } })
    if (acao === 'REVOGAR') { await registrar(db, c, membro.id, 'REVOGAR_CONVITE', {}, convite.id); return { convite: resumoConvite({ ...convite, revogadoEm: convite.revogadoEm ?? agora }) } }
    const token = criarTokenOpaco()
    const novo = await db.conviteAcademia.create({ data: { academiaId: c.academiaId, criadoPorMembroId: c.membroSolicitanteId, email: convite.email, papel: convite.papel, tokenHash: criarHashToken(token), expiraEm: new Date(agora.getTime() + 7 * 86400000), criadoEm: agora }, select: conviteSelect })
    await registrar(db, c, membro.id, 'REEMITIR_CONVITE', { anteriorId: convite.id }, novo.id)
    const academia = await db.academia.findUniqueOrThrow({ where: { id: c.academiaId }, select: { nome: true } })
    return { convite: novo, membro, token, academia: academia.nome }
  })
  if (resultado.token && resultado.membro && resultado.academia) return disponibilizarConvite({ convite: resultado.convite, token: resultado.token, membro: resultado.membro, academia: resultado.academia }, enviarEmail)
  return { convite: resultado.convite }
}
async function consultarDisponivel(db: Db, token: string) {
  const convite = await db.conviteAcademia.findUnique({ where: { tokenHash: criarHashToken(token) }, include: { academia: { select: { id: true, nome: true, slug: true, status: true } } } })
  if (!convite) erro('O convite informado é inválido.', 404, 'CONVITE_INVALIDO')
  const situacao = statusConvite(convite)
  if (situacao === 'ACEITO') erro('Este convite já foi utilizado. Entre com sua conta.', 409, 'CONVITE_JA_ACEITO')
  if (situacao !== 'PENDENTE') erro(situacao === 'REVOGADO' ? 'Este convite foi revogado. Solicite um novo convite.' : 'Este convite expirou. Solicite um novo convite.', 410, 'CONVITE_' + situacao)
  if (convite.academia.status !== 'ATIVA') erro('A academia do convite não está ativa.', 409, 'ACADEMIA_NAO_ATIVA')
  return convite
}
export async function consultarConviteEquipe(token: string) {
  const convite = await consultarDisponivel(prisma, token)
  const usuario = await prisma.usuario.findUnique({ where: { email: convite.email }, select: { senhaHash: true } })
  return { academia: convite.academia, papel: convite.papel, email: convite.email, expiraEm: convite.expiraEm, contaExistente: Boolean(usuario?.senhaHash) }
}
export async function aceitarConviteEquipe(dados: AceitarConviteEquipeInput) {
  const inicial = await consultarDisponivel(prisma, dados.token)
  return prisma.$transaction(async db => {
    await travarConvites(db, inicial.academiaId, inicial.email)
    const inicialUsuario = await db.usuario.findUniqueOrThrow({ where: { email: inicial.email }, select: { id: true } })
    await travarUsuario(db, inicialUsuario.id)
    const convite = await consultarDisponivel(db, dados.token)
    const usuario = await db.usuario.findUniqueOrThrow({ where: { id: inicialUsuario.id } })
    if (['BLOQUEADO', 'DESATIVADO'].includes(usuario.status)) erro('Esta conta não pode aceitar o convite.', 403, 'USUARIO_NAO_DISPONIVEL')
    const membro = await db.membroAcademia.findUnique({ where: { academiaId_usuarioId: { academiaId: convite.academiaId, usuarioId: usuario.id } } })
    if (!membro || membro.status !== 'CONVIDADO' || membro.papel !== convite.papel) erro('O vínculo não está aguardando este convite.', 409, 'VINCULO_CONVITE_INVALIDO')
    let senhaHash = usuario.senhaHash
    if (senhaHash) { if (!await verificarSenha(dados.senha, senhaHash)) erro('A senha atual está incorreta.', 401, 'SENHA_ATUAL_INVALIDA') }
    else {
      if (!senhaNovaEquipeSchema.safeParse(dados.senha).success) erro('Use pelo menos 10 caracteres, com mai?scula, min?scula e n?mero.', 422, 'SENHA_FRACA')
      if (dados.confirmacaoSenha !== dados.senha) erro('Confirme a mesma senha nos dois campos.', 422, 'CONFIRMACAO_SENHA_INVALIDA')
      senhaHash = await criarHashSenha(dados.senha)
    }
    const agora = new Date()
    const aceite = await db.conviteAcademia.updateMany({ where: { id: convite.id, aceitoEm: null, revogadoEm: null, expiraEm: { gt: agora } }, data: { aceitoEm: agora } })
    if (aceite.count !== 1) erro('O convite não está mais disponível.', 409, 'CONVITE_NAO_DISPONIVEL')
    const usuarioAtualizado = await db.usuario.update({ where: { id: usuario.id }, data: { senhaHash, status: 'ATIVO', emailVerificadoEm: usuario.emailVerificadoEm ?? agora }, select: { id: true, nome: true, email: true, status: true, emailVerificadoEm: true } })
    const membroAtualizado = await db.membroAcademia.update({ where: { id: membro.id }, data: { status: 'ATIVO', entrouEm: agora, desativadoEm: null }, select: membroSelect })
    await registrar(db, { academiaId: convite.academiaId, membroSolicitanteId: membro.id, papelSolicitante: membro.papel }, membro.id, 'ACEITAR_CONVITE', {}, convite.id)
    return { convite: { id: convite.id, aceitoEm: agora }, academia: convite.academia, usuario: usuarioAtualizado, membro: membroAtualizado }
  }, { timeout: 15000 })
}
export async function atualizarMembroEquipe(c: ContextoEquipe, membroId: string, dados: AtualizarMembroEquipeInput) {
  await tratarDuplicidade(() => prisma.$transaction(async db => {
    const inicial = await membroNaAcademia(db, c.academiaId, membroId); await travarUsuario(db, inicial.usuario.id)
    const membro = await membroNaAcademia(db, c.academiaId, membroId); await autorizar(db, c, membro)
    if (dados.professor && membro.papel !== 'PROFESSOR') erro('Dados profissionais são exclusivos do vínculo de professor.', 422, 'DADOS_PROFESSOR_NAO_PERMITIDOS')
    if (dados.nome !== undefined) await db.usuario.update({ where: { id: membro.usuario.id }, data: { nome: dados.nome } })
    if (dados.professor) await db.professor.upsert({ where: { academiaId_membroId: { academiaId: c.academiaId, membroId } }, create: { academiaId: c.academiaId, membroId, ...dados.professor, especialidades: dados.professor.especialidades ?? [] }, update: dados.professor })
    await registrar(db, c, membroId, 'EDITAR_DADOS', { campos: Object.keys(dados), camposProfessor: Object.keys(dados.professor ?? {}) })
  }))
  return buscarMembroEquipePorId(c.academiaId, membroId)
}
export async function atualizarStatusMembroEquipe(c: ContextoEquipe, membroId: string, dados: AtualizarStatusMembroEquipeInput) {
  await prisma.$transaction(async db => {
    const inicial = await membroNaAcademia(db, c.academiaId, membroId); await travarUsuario(db, inicial.usuario.id)
    const membro = await membroNaAcademia(db, c.academiaId, membroId); await autorizar(db, c, membro, true)
    if (membro.status === 'CONVIDADO') erro('Este vínculo ainda aguarda o aceite do convite.', 409, 'MEMBRO_AGUARDANDO_CONVITE')
    if (membro.status === dados.status) return
    const agora = new Date()
    await db.membroAcademia.update({ where: { id: membroId }, data: { status: dados.status, desativadoEm: dados.status === 'INATIVO' ? agora : null } })
    await db.sessaoUsuario.updateMany({ where: { membroAcademiaId: membroId, revogadaEm: null }, data: { revogadaEm: agora, motivoRevogacao: 'SITUACAO_VINCULO_ALTERADA' } })
    await registrar(db, c, membroId, 'ALTERAR_SITUACAO', { anterior: membro.status, atual: dados.status })
  })
  return buscarMembroEquipePorId(c.academiaId, membroId)
}
