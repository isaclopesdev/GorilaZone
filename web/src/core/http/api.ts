import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'

import { env } from '@/core/config/env'
import {
  definirAccessToken,
  obterAccessToken,
  removerAccessToken,
} from '@/core/http/access-token'

export const EVENTO_SESSAO_EXPIRADA =
  'gorilazone:sessao-expirada'

type ConfiguracaoComNovaTentativa =
  InternalAxiosRequestConfig & {
    _gorilaZoneTentativaRenovacao?: boolean
  }

type RespostaRenovacao = {
  data: {
    accessToken: string
  }
}

export const api = axios.create({
  baseURL: env.apiUrl,
  timeout: 10_000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
})

const clienteRenovacao = axios.create({
  baseURL: env.apiUrl,
  timeout: 10_000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
})

let renovacaoEmAndamento: Promise<string> | null = null

async function solicitarNovoAccessToken(): Promise<string> {
  const response =
    await clienteRenovacao.post<RespostaRenovacao>(
      '/auth/refresh',
      {
        cliente: 'WEB',
      },
    )

  const novoAccessToken = response.data.data.accessToken

  if (
    typeof novoAccessToken !== 'string' ||
    novoAccessToken.trim() === ''
  ) {
    throw new Error(
      'O servidor retornou um access token inválido.',
    )
  }

  definirAccessToken(novoAccessToken)

  return novoAccessToken
}

function obterNovoAccessToken(): Promise<string> {
  if (renovacaoEmAndamento) {
    return renovacaoEmAndamento
  }

  renovacaoEmAndamento =
    solicitarNovoAccessToken().finally(() => {
      renovacaoEmAndamento = null
    })

  return renovacaoEmAndamento
}

api.interceptors.request.use((config) => {
  const accessToken = obterAccessToken()

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as
      | ConfiguracaoComNovaTentativa
      | undefined

    const rota = config?.url ?? ''

    const rotaSemRenovacao =
      rota.includes('/auth/login') ||
      rota.includes('/auth/refresh') ||
      rota.includes('/auth/logout') || rota.includes('/public/equipe/convites/')

    if (
      error.response?.status !== 401 ||
      !config ||
      config._gorilaZoneTentativaRenovacao ||
      rotaSemRenovacao
    ) {
      throw error
    }

    config._gorilaZoneTentativaRenovacao = true

    try {
      const novoAccessToken =
        await obterNovoAccessToken()

      config.headers.Authorization =
        `Bearer ${novoAccessToken}`

      return await api.request(config)
    } catch (erroRenovacao) {
      removerAccessToken()

      window.dispatchEvent(
        new Event(EVENTO_SESSAO_EXPIRADA),
      )

      throw erroRenovacao
    }
  },
)