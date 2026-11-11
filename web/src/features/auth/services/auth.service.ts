import {
  definirAccessToken,
  removerAccessToken,
} from '@/core/http/access-token'
import { api } from '@/core/http/api'
import type {
  DadosAutenticacao,
  RespostaApi,
  SessaoAtual,
} from '@/features/auth/types/auth.types'

export type CredenciaisLogin = {
  email: string
  senha: string
  academiaSlug?: string
}

export async function realizarLogin(
  credenciais: CredenciaisLogin,
): Promise<DadosAutenticacao> {
  const response = await api.post<
    RespostaApi<DadosAutenticacao>
  >('/auth/login', {
    email: credenciais.email.trim().toLowerCase(),
    senha: credenciais.senha,
    cliente: 'WEB',
    ...(credenciais.academiaSlug ? { academiaSlug: credenciais.academiaSlug } : {}),
  })

  const dados = response.data.data

  definirAccessToken(dados.accessToken)

  return dados
}

export async function renovarSessao(): Promise<DadosAutenticacao> {
  const response = await api.post<
    RespostaApi<DadosAutenticacao>
  >('/auth/refresh', {
    cliente: 'WEB',
  })

  const dados = response.data.data

  definirAccessToken(dados.accessToken)

  return dados
}

export async function obterSessaoAtual(): Promise<SessaoAtual> {
  const response = await api.get<
    RespostaApi<SessaoAtual>
  >('/auth/me')

  return response.data.data
}

let restauracaoEmAndamento: Promise<SessaoAtual> | null = null

export function restaurarSessao(): Promise<SessaoAtual> {
  if (restauracaoEmAndamento) {
    return restauracaoEmAndamento
  }

  restauracaoEmAndamento = (async () => {
    try {
      await renovarSessao()

      return await obterSessaoAtual()
    } catch (error) {
      removerAccessToken()
      throw error
    }
  })().finally(() => {
    restauracaoEmAndamento = null
  })

  return restauracaoEmAndamento
}

export async function realizarLogout(): Promise<void> {
  try {
    await api.post('/auth/logout', {
      cliente: 'WEB',
    })
  } finally {
    removerAccessToken()
  }
}