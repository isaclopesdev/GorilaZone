import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

import type {
  RelatorioFinanceiro,
  RelatorioFrequencia,
} from '../types/relatorio.types'

export async function buscarRelatorioFinanceiro(
  dataInicio?: string,
  dataFim?: string,
): Promise<RelatorioFinanceiro> {
  try {
    const response = await api.get<
      RespostaApi<{
        relatorio: RelatorioFinanceiro
      }>
    >('/relatorios/financeiro', {
      params: {
        ...(dataInicio
          ? {
              dataInicio,
            }
          : {}),

        ...(dataFim
          ? {
              dataFim,
            }
          : {}),
      },
    })

    return response.data.data.relatorio
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function buscarRelatorioFrequencia(
  dataInicio?: string,
  dataFim?: string,
): Promise<RelatorioFrequencia> {
  try {
    const response = await api.get<
      RespostaApi<{
        relatorio: RelatorioFrequencia
      }>
    >('/relatorios/frequencia', {
      params: {
        ...(dataInicio
          ? {
              dataInicio,
            }
          : {}),

        ...(dataFim
          ? {
              dataFim,
            }
          : {}),
      },
    })

    return response.data.data.relatorio
  } catch (error) {
    throw normalizarErroApi(error)
  }
}