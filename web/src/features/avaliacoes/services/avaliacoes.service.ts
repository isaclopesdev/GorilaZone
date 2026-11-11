import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

import type {
  AvaliacaoFisica,
  DadosAvaliacao,
  DadosListagemAvaliacoes,
  ListarAvaliacoesFiltros,
} from '../types/avaliacao.types'

export async function listarAvaliacoes(
  filtros: ListarAvaliacoesFiltros = {},
): Promise<DadosListagemAvaliacoes> {
  try {
    const response = await api.get<
      RespostaApi<DadosListagemAvaliacoes>
    >('/avaliacoes', {
      params: {
        pagina: filtros.pagina ?? 1,
        limite: filtros.limite ?? 20,

        ...(filtros.busca
          ? {
              busca: filtros.busca,
            }
          : {}),

        ...(filtros.alunoId
          ? {
              alunoId: filtros.alunoId,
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

export async function criarAvaliacao(
  dados: DadosAvaliacao & {
    alunoId: string
  },
): Promise<AvaliacaoFisica> {
  try {
    const response = await api.post<
      RespostaApi<{
        avaliacao: AvaliacaoFisica
      }>
    >('/avaliacoes', dados)

    return response.data.data.avaliacao
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function atualizarAvaliacao(
  avaliacaoId: string,
  dados: DadosAvaliacao,
): Promise<AvaliacaoFisica> {
  try {
    const response = await api.patch<
      RespostaApi<{
        avaliacao: AvaliacaoFisica
      }>
    >(
      `/avaliacoes/${encodeURIComponent(
        avaliacaoId,
      )}`,
      dados,
    )

    return response.data.data.avaliacao
  } catch (error) {
    throw normalizarErroApi(error)
  }
}