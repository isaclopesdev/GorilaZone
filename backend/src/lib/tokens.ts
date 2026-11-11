import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import { env } from '../config/env.js'

const algoritmoAccessToken = 'HS256'
const chaveAccessToken = new TextEncoder().encode(env.jwtAccessSecret)

export type DadosAccessToken = {
  usuarioId: string
  sessaoId: string
  academiaId?: string
  membroId?: string
  papel?: string
}

export async function criarAccessToken(
  dados: DadosAccessToken,
): Promise<string> {
  const payload: Record<string, string> = {
    sid: dados.sessaoId,
  }

  if (dados.academiaId) {
    payload.academiaId = dados.academiaId
  }

  if (dados.membroId) {
    payload.membroId = dados.membroId
  }

  if (dados.papel) {
    payload.papel = dados.papel
  }

  return new SignJWT(payload)
    .setProtectedHeader({
      alg: algoritmoAccessToken,
      typ: 'JWT',
    })
    .setSubject(dados.usuarioId)
    .setIssuer(env.jwtIssuer)
    .setAudience(env.jwtAudience)
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${env.accessTokenTtlMinutes}m`)
    .sign(chaveAccessToken)
}

export async function verificarAccessToken(
  token: string,
): Promise<DadosAccessToken> {
  const { payload } = await jwtVerify(token, chaveAccessToken, {
    algorithms: [algoritmoAccessToken],
    issuer: env.jwtIssuer,
    audience: env.jwtAudience,
    clockTolerance: 5,
  })

  if (typeof payload.sub !== 'string' || typeof payload.sid !== 'string') {
    throw new Error('Access token inválido.')
  }

  const dados: DadosAccessToken = {
    usuarioId: payload.sub,
    sessaoId: payload.sid,
  }

  if (typeof payload.academiaId === 'string') {
    dados.academiaId = payload.academiaId
  }

  if (typeof payload.membroId === 'string') {
    dados.membroId = payload.membroId
  }

  if (typeof payload.papel === 'string') {
    dados.papel = payload.papel
  }

  return dados
}

export function criarTokenOpaco(): string {
  return randomBytes(48).toString('base64url')
}

export function criarHashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

export function criarHashCodigoAtivacao(codigo: string): string {
  return createHmac('sha256', env.jwtAccessSecret)
    .update('gorilazone:ativacao-aluno:' + codigo, 'utf8')
    .digest('hex')
}

export function criarFamiliaSessaoId(): string {
  return randomUUID()
}