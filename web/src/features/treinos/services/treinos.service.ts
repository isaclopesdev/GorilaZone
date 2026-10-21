import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

import type {
  AtualizarTreinoDados,
  CriarTreinoDados,
  DadosListagemTreinos,
  ListarTreinosFiltros,
  StatusTreino,
  Treino,
} from '../types/treino.types'

export async function listarTreinos(
  filtros: ListarTreinosFiltros = {},
): Promise<DadosListagemTreinos> {
  try {
    const response = await api.get<
      RespostaApi<DadosListagemTreinos>
    >('/treinos', {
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

        ...(filtros.status
          ? {
              status: filtros.status,
            }
          : {}),
      },
    })

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function criarTreino(
  dados: CriarTreinoDados,
): Promise<Treino> {
  try {
    const response = await api.post<
      RespostaApi<{
        treino: Treino
      }>
    >('/treinos', dados)

    return response.data.data.treino
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function atualizarTreino(
  treinoId: string,
  dados: AtualizarTreinoDados,
): Promise<Treino> {
  try {
    const response = await api.patch<
      RespostaApi<{
        treino: Treino
      }>
    >(
      `/treinos/${encodeURIComponent(
        treinoId,
      )}`,
      dados,
    )

    return response.data.data.treino
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function atualizarStatusTreino(
  treinoId: string,
  status: StatusTreino,
): Promise<Treino> {
  try {
    const response = await api.patch<
      RespostaApi<{
        treino: Treino
      }>
    >(
      `/treinos/${encodeURIComponent(
        treinoId,
      )}/status`,
      {
        status,
      },
    )

    return response.data.data.treino
  } catch (error) {
    throw normalizarErroApi(error)
  }
}