import { definirAccessToken, obterVersaoSessao, removerAccessToken } from '@/core/http/access-token'
import { api } from '@/core/http/api'
import type { DadosAutenticacao, RespostaApi, SessaoAtual } from '@/features/auth/types/auth.types'
let saidaEmAndamento: Promise<void> | null = null
export type CredenciaisLogin = {
  email: string
  senha: string
  academiaSlug?: string
}
export async function realizarLogin(dados: CredenciaisLogin): Promise<DadosAutenticacao> {
  await saidaEmAndamento?.catch(() => undefined)
  removerAccessToken()
  const versao = obterVersaoSessao()
  const response = await api.post<RespostaApi<DadosAutenticacao>>('/auth/login', { email: dados.email.trim().toLowerCase(), senha: dados.senha, cliente: 'WEB', ...(dados.academiaSlug ? { academiaSlug: dados.academiaSlug } : {}) })
  if (versao !== obterVersaoSessao())
    throw new Error('A sessão mudou durante o acesso. Tente novamente.')
  definirAccessToken(response.data.data.accessToken)
  return response.data.data
}
export async function renovarSessao(): Promise<DadosAutenticacao> {
  const versao = obterVersaoSessao()
  const response = await api.post<RespostaApi<DadosAutenticacao>>('/auth/refresh', { cliente: 'WEB' })
  if (versao !== obterVersaoSessao())
    throw new Error('A sessão foi encerrada.')
  definirAccessToken(response.data.data.accessToken)
  return response.data.data
}
export async function obterSessaoAtual(): Promise<SessaoAtual> {
  const response = await api.get<RespostaApi<SessaoAtual>>('/auth/me')
  return response.data.data
}
let restauracao: {
  versao: number
  promise: Promise<SessaoAtual>
} | null = null
export function restaurarSessao(): Promise<SessaoAtual> {
  const versao = obterVersaoSessao()
  if (restauracao?.versao === versao)
    return restauracao.promise
  const promise: Promise<SessaoAtual> = (async () => {
    try {
      await renovarSessao()
      const sessao = await obterSessaoAtual()
      if (versao !== obterVersaoSessao())
        throw new Error('A sessão foi substituída.')
      return sessao
    }
    catch (error) {
      if (versao === obterVersaoSessao())
        removerAccessToken()
      throw error
    }
  })().finally(() => {
    if (restauracao?.promise === promise)
      restauracao = null
  })
  restauracao = { versao, promise }
  return promise
}
export function realizarLogout(): Promise<void> {
  if (saidaEmAndamento)
    return saidaEmAndamento
  const versao = obterVersaoSessao()
  const saida = api.post('/auth/logout', { cliente: 'WEB' })
    .then(() => undefined)
    .finally(() => {
      if (versao === obterVersaoSessao())
        removerAccessToken()
      if (saidaEmAndamento === saida)
        saidaEmAndamento = null
    })
  saidaEmAndamento = saida
  return saida
}
