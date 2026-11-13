import axios, { CanceledError, type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { env } from '@/core/config/env'
import { definirAccessToken, obterAccessToken, obterVersaoSessao, removerAccessToken } from '@/core/http/access-token'
export const EVENTO_SESSAO_EXPIRADA = 'gorilazone:sessao-expirada'
type ConfigSessao = InternalAxiosRequestConfig & {
  _gorilaZoneTentativaRenovacao?: boolean
  _gorilaZoneVersaoSessao?: number
}
type RespostaRenovacao = {
  data: {
    accessToken: string
  }
}
const config = { baseURL: env.apiUrl, timeout: 10000, withCredentials: true, headers: { Accept: 'application/json' } }
export const api = axios.create(config)
const clienteRenovacao = axios.create(config)
let renovacao: {
  versao: number
  promise: Promise<string>
} | null = null
function obterNovoAccessToken(): Promise<string> {
  const versao = obterVersaoSessao()
  if (renovacao?.versao === versao)
    return renovacao.promise
  const promise: Promise<string> = (async () => {
    const response = await clienteRenovacao.post<RespostaRenovacao>('/auth/refresh', { cliente: 'WEB' })
    if (versao !== obterVersaoSessao())
      throw new CanceledError('A sessão foi substituída.')
    const token = response.data.data.accessToken
    if (typeof token !== 'string' || !token.trim())
      throw new Error('O servidor retornou um token inválido.')
    definirAccessToken(token)
    return token
  })().finally(() => {
    if (renovacao?.promise === promise)
      renovacao = null
  })
  renovacao = { versao, promise }
  return promise
}
api.interceptors.request.use((request) => {
  const config = request as ConfigSessao
  config._gorilaZoneVersaoSessao ??= obterVersaoSessao()
  if (config._gorilaZoneVersaoSessao !== obterVersaoSessao())
    throw new CanceledError('A sessão foi substituída.')
  const token = obterAccessToken()
  if (token)
    config.headers.Authorization = 'Bearer ' + token
  return config
})
api.interceptors.response.use(response => {
  const config = response.config as ConfigSessao
  if (config._gorilaZoneVersaoSessao !== obterVersaoSessao())
    throw new CanceledError('A sessão foi substituída.')
  return response
}, async (error: AxiosError) => {
  const config = error.config as ConfigSessao | undefined
  const authRoute = /\/auth\/(login|refresh|logout)(?:$|\?)/.test(config?.url ?? '') || (config?.url ?? '').includes('/public/equipe/convites/')
  if (error.response?.status !== 401 || !config || authRoute || config._gorilaZoneTentativaRenovacao || config._gorilaZoneVersaoSessao !== obterVersaoSessao() || config.signal?.aborted)
    throw error
  config._gorilaZoneTentativaRenovacao = true
  const versao = obterVersaoSessao()
  let token: string
  try {
    token = await obterNovoAccessToken()
  }
  catch (refreshError) {
    if (versao === obterVersaoSessao()) {
      removerAccessToken()
      window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA))
    }
    throw refreshError
  }
  if (versao !== obterVersaoSessao() || config.signal?.aborted) {
    throw new CanceledError('A sessão foi substituída.')
  }
  config.headers.Authorization = 'Bearer ' + token
  return api.request(config)
})
