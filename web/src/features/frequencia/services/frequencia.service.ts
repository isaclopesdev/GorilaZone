import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

import type {
  DadosListagemFrequencias,
  Frequencia,
  ListarFrequenciasFiltros,
} from '../types/frequencia.types'

export async function listarFrequencias(
  filtros: ListarFrequenciasFiltros = {},
): Promise<DadosListagemFrequencias> {
  try {
    const response = await api.get<
      RespostaApi<DadosListagemFrequencias>
    >('/frequencias', {
      params: {
        pagina: filtros.pagina ?? 1,
        limite: filtros.limite ?? 20,

        ...(filtros.busca
          ? {
              busca: filtros.busca,
            }
          : {}),

        ...(filtros.tipo
          ? {
              tipo: filtros.tipo,
            }
          : {}),

        ...(filtros.dataInicio
          ? {
              dataInicio: filtros.dataInicio,
            }
          : {}),

        ...(filtros.dataFim
          ? {
              dataFim: filtros.dataFim,
            }
          : {}),
      },
    })

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function registrarFrequenciaManual(
  alunoId: string,
  observacoes?: string,
): Promise<Frequencia> {
  try {
    const response = await api.post<
      RespostaApi<{
        frequencia: Frequencia
      }>
    >('/frequencias/manual', {
      alunoId,

      ...(observacoes?.trim()
        ? {
            observacoes:
              observacoes.trim(),
          }
        : {}),
    })

    return response.data.data.frequencia
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function registrarFrequenciaQr(
  token: string,
  observacoes?: string,
): Promise<Frequencia> {
  try {
    const response = await api.post<
      RespostaApi<{
        frequencia: Frequencia
      }>
    >('/frequencias/qr', {
      token: token.trim(),

      ...(observacoes?.trim()
        ? {
            observacoes:
              observacoes.trim(),
          }
        : {}),
    })

    return response.data.data.frequencia
  } catch (error) {
    throw normalizarErroApi(error)
  }
}