import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

import type {
  CriarNotificacaoDados,
  DadosNotificacoes,
  Notificacao,
  TipoNotificacao,
} from '../types/comunicacao.types'

export async function listarNotificacoes(
  pagina = 1,
  busca?: string,
  tipo?: TipoNotificacao,
): Promise<DadosNotificacoes> {
  try {
    const response = await api.get<
      RespostaApi<DadosNotificacoes>
    >('/notificacoes', {
      params: {
        pagina,
        limite: 15,

        ...(busca
          ? { busca }
          : {}),

        ...(tipo
          ? { tipo }
          : {}),
      },
    })

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function criarNotificacao(
  dados: CriarNotificacaoDados,
): Promise<Notificacao> {
  try {
    const response = await api.post<
      RespostaApi<{
        notificacao: Notificacao
      }>
    >('/notificacoes', dados)

    return response.data.data.notificacao
  } catch (error) {
    throw normalizarErroApi(error)
  }
}