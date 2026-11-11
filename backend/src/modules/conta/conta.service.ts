import { createHash, randomBytes } from 'node:crypto'

import type { Prisma } from '../../generated/prisma/client.js'
import type { FinalidadeCodigoConta } from '../../generated/prisma/enums.js'
import { AppError } from '../../lib/app-error.js'
import { emailContaDisponivel, enviarCodigoConta, exigirEmailConta } from '../../lib/email-conta.js'
import { criarHashSenha, verificarSenha } from '../../lib/password.js'
import { prisma } from '../../lib/prisma.js'
import { travarUsuario } from '../../lib/travar-usuario.js'

function hashCodigo(finalidade: FinalidadeCodigoConta, codigo: string) {
  return createHash('sha256').update(`${finalidade}:${codigo}`).digest('hex')
}

function codigoInvalido() {
  return new AppError('Código inválido ou expirado. Solicite um novo código.', 422, 'CODIGO_CONTA_INVALIDO')
}

export async function consultarSeguranca(usuarioId: string) {
  const usuario = await prisma.usuario.findUniqueOrThrow({
    where: { id: usuarioId },
    select: { email: true, emailRecuperacaoVerificadoEm: true },
  })
  return {
    email: usuario.email,
    emailVerificadoEm: usuario.emailRecuperacaoVerificadoEm,
    emailDisponivel: emailContaDisponivel,
  }
}

async function emitirCodigo(usuarioId: string, finalidade: FinalidadeCodigoConta) {
  exigirEmailConta()
  const codigo = randomBytes(10).toString('hex').toUpperCase()
  const codigoHash = hashCodigo(finalidade, codigo)
  const verificacao = finalidade === 'VERIFICAR_EMAIL'
  const email = await prisma.$transaction(async (transacao) => {
    await travarUsuario(transacao, usuarioId)
    const usuario = await transacao.usuario.findUnique({
      where: { id: usuarioId },
      select: { email: true, emailRecuperacaoVerificadoEm: true, senhaHash: true, status: true },
    })
    if (usuario?.status !== 'ATIVO' || !usuario.senhaHash || (!verificacao && !usuario.emailRecuperacaoVerificadoEm)) {
      return null
    }
    if (verificacao && usuario.emailRecuperacaoVerificadoEm) {
      throw new AppError('Seu e-mail já está verificado.', 409, 'EMAIL_JA_VERIFICADO')
    }
    const agora = new Date()
    const chave = { usuarioId, finalidade }
    const anterior = await transacao.codigoConta.findUnique({
      where: { usuarioId_finalidade: chave }, select: { criadoEm: true },
    })
    if (anterior && agora.getTime() - anterior.criadoEm.getTime() < 60_000) {
      if (!verificacao) return null
      throw new AppError('Aguarde um minuto para solicitar outro código.', 429, 'CODIGO_RECENTE')
    }
    const dados = { codigoHash, criadoEm: agora, expiraEm: new Date(agora.getTime() + 15 * 60_000) }
    await transacao.codigoConta.upsert({
      where: { usuarioId_finalidade: chave },
      create: { ...chave, ...dados },
      update: dados,
    })
    return usuario.email
  })
  if (!email) return
  try {
    await enviarCodigoConta(email, codigo, verificacao)
  } catch {
    await prisma.codigoConta.deleteMany({ where: { codigoHash } })
    throw new AppError('Não foi possível enviar o e-mail. Tente novamente.', 503, 'EMAIL_INDISPONIVEL')
  }
}

export async function solicitarVerificacaoEmail(usuarioId: string) {
  await emitirCodigo(usuarioId, 'VERIFICAR_EMAIL')
}

export async function solicitarRecuperacao(email: string) {
  const usuario = await prisma.usuario.findUnique({ where: { email }, select: { id: true } })
  if (usuario) await emitirCodigo(usuario.id, 'RECUPERAR_SENHA')
}

async function consumirCodigo(
  transacao: Prisma.TransactionClient,
  usuarioId: string,
  finalidade: FinalidadeCodigoConta,
  codigo: string,
) {
  const resultado = await transacao.codigoConta.deleteMany({
    where: {
      usuarioId, finalidade, codigoHash: hashCodigo(finalidade, codigo),
      expiraEm: { gt: new Date() },
    },
  })
  if (resultado.count !== 1) throw codigoInvalido()
}

export async function confirmarEmail(usuarioId: string, codigo: string) {
  return prisma.$transaction(async (transacao) => {
    await travarUsuario(transacao, usuarioId)
    await consumirCodigo(transacao, usuarioId, 'VERIFICAR_EMAIL', codigo)
    const emailVerificadoEm = new Date()
    const resultado = await transacao.usuario.updateMany({
      where: { id: usuarioId, status: 'ATIVO', emailRecuperacaoVerificadoEm: null },
      data: { emailVerificadoEm, emailRecuperacaoVerificadoEm: emailVerificadoEm },
    })
    if (resultado.count !== 1) throw codigoInvalido()
    return { emailVerificadoEm }
  })
}

async function revogarSessoesAposSenha(transacao: Prisma.TransactionClient, usuarioId: string) {
  await transacao.sessaoUsuario.updateMany({
    where: { usuarioId, revogadaEm: null },
    data: { revogadaEm: new Date(), motivoRevogacao: 'SENHA_ALTERADA' },
  })
  await transacao.codigoConta.deleteMany({ where: { usuarioId, finalidade: 'RECUPERAR_SENHA' } })
}

export async function alterarSenha(usuarioId: string, senhaAtual: string, novaSenha: string) {
  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId }, select: { senhaHash: true },
  })
  if (!usuario?.senhaHash || !await verificarSenha(senhaAtual, usuario.senhaHash)) {
    throw new AppError('A senha atual está incorreta.', 422, 'SENHA_ATUAL_INVALIDA')
  }
  const senhaHash = await criarHashSenha(novaSenha)
  await prisma.$transaction(async (transacao) => {
    const alteracao = await transacao.usuario.updateMany({
      where: { id: usuarioId, senhaHash: usuario.senhaHash, status: 'ATIVO' }, data: { senhaHash },
    })
    if (alteracao.count !== 1) {
      throw new AppError('Sua conta foi alterada. Entre novamente.', 409, 'CONTA_ALTERADA')
    }
    await revogarSessoesAposSenha(transacao, usuarioId)
  })
}

export async function confirmarRecuperacao(email: string, codigo: string, novaSenha: string) {
  const usuario = await prisma.usuario.findFirst({
    where: {
      email, status: 'ATIVO', emailRecuperacaoVerificadoEm: { not: null },
      codigosConta: { some: {
        finalidade: 'RECUPERAR_SENHA', codigoHash: hashCodigo('RECUPERAR_SENHA', codigo),
        expiraEm: { gt: new Date() },
      } },
    },
    select: { id: true },
  })
  if (!usuario) throw codigoInvalido()
  const senhaHash = await criarHashSenha(novaSenha)
  await prisma.$transaction(async (transacao) => {
    await travarUsuario(transacao, usuario.id)
    await consumirCodigo(transacao, usuario.id, 'RECUPERAR_SENHA', codigo)
    const alteracao = await transacao.usuario.updateMany({
      where: { id: usuario.id, email, status: 'ATIVO', emailRecuperacaoVerificadoEm: { not: null } },
      data: { senhaHash },
    })
    if (alteracao.count !== 1) throw codigoInvalido()
    await revogarSessoesAposSenha(transacao, usuario.id)
  })
}
