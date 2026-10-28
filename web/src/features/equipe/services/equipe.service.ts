import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

import type {
  AtualizarMembroEquipeDados,
  AtualizarStatusMembroEquipeDados,
  CriarConviteEquipeDados,
  DadosCriacaoConviteEquipe,
  DadosDetalhesMembroEquipe,
  DadosListagemEquipe,
  ListarEquipeFiltros,
} from '../types/equipe.types'

export async function listarEquipe(
  filtros: ListarEquipeFiltros = {},
): Promise<DadosListagemEquipe> {
  try {
    const response = await api.get<
      RespostaApi<DadosListagemEquipe>
    >('/equipe', {
      params: {
        pagina: filtros.pagina ?? 1,
        limite: filtros.limite ?? 20,

        ...(filtros.busca?.trim()
          ? {
              busca: filtros.busca.trim(),
            }
          : {}),

        ...(filtros.papel
          ? {
              papel: filtros.papel,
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

export async function buscarMembroEquipePorId(
  membroId: string,
): Promise<DadosDetalhesMembroEquipe> {
  try {
    const response = await api.get<
      RespostaApi<DadosDetalhesMembroEquipe>
    >(
      `/equipe/${encodeURIComponent(membroId)}`,
    )

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function criarConviteEquipe(
  dados: CriarConviteEquipeDados,
): Promise<DadosCriacaoConviteEquipe> {
  try {
    const response = await api.post<
      RespostaApi<DadosCriacaoConviteEquipe>
    >('/equipe/convites', dados)

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function atualizarMembroEquipe(
  membroId: string,
  dados: AtualizarMembroEquipeDados,
): Promise<DadosDetalhesMembroEquipe> {
  try {
    const response = await api.patch<
      RespostaApi<DadosDetalhesMembroEquipe>
    >(
      `/equipe/${encodeURIComponent(membroId)}`,
      dados,
    )

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function atualizarStatusMembroEquipe(
  membroId: string,
  dados: AtualizarStatusMembroEquipeDados,
): Promise<DadosDetalhesMembroEquipe> {
  try {
    const response = await api.patch<
      RespostaApi<DadosDetalhesMembroEquipe>
    >(
      `/equipe/${encodeURIComponent(
        membroId,
      )}/status`,
      dados,
    )

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}