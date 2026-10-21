import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

import type {
  AtualizarPlanoDados,
  CriarMatriculaDados,
  CriarPlanoDados,
  DadosListagemMatriculas,
  DadosListagemPlanos,
  ListarMatriculasFiltros,
  ListarPlanosFiltros,
  Matricula,
  Plano,
  StatusMatricula,
  StatusPlano,
} from '../types/planos-matriculas.types'

export async function listarPlanos(
  filtros: ListarPlanosFiltros = {},
): Promise<DadosListagemPlanos> {
  try {
    const response = await api.get<
      RespostaApi<DadosListagemPlanos>
    >('/planos', {
      params: {
        pagina: filtros.pagina ?? 1,
        limite: filtros.limite ?? 20,

        ...(filtros.busca
          ? {
              busca: filtros.busca,
            }
          : {}),

        ...(filtros.status
          ? {
              status: filtros.status,
            }
          : {}),

        ...(filtros.periodicidade
          ? {
              periodicidade: filtros.periodicidade,
            }
          : {}),
      },
    })

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function criarPlano(
  dados: CriarPlanoDados,
): Promise<Plano> {
  try {
    const response = await api.post<
      RespostaApi<{
        plano: Plano
      }>
    >('/planos', dados)

    return response.data.data.plano
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function atualizarPlano(
  planoId: string,
  dados: AtualizarPlanoDados,
): Promise<Plano> {
  try {
    const response = await api.patch<
      RespostaApi<{
        plano: Plano
      }>
    >(
      `/planos/${encodeURIComponent(planoId)}`,
      dados,
    )

    return response.data.data.plano
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function atualizarStatusPlano(
  planoId: string,
  status: StatusPlano,
): Promise<Plano> {
  try {
    const response = await api.patch<
      RespostaApi<{
        plano: Plano
      }>
    >(
      `/planos/${encodeURIComponent(planoId)}/status`,
      {
        status,
      },
    )

    return response.data.data.plano
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function listarMatriculas(
  filtros: ListarMatriculasFiltros = {},
): Promise<DadosListagemMatriculas> {
  try {
    const response = await api.get<
      RespostaApi<DadosListagemMatriculas>
    >('/matriculas', {
      params: {
        pagina: filtros.pagina ?? 1,
        limite: filtros.limite ?? 20,

        ...(filtros.busca
          ? {
              busca: filtros.busca,
            }
          : {}),

        ...(filtros.status
          ? {
              status: filtros.status,
            }
          : {}),

        ...(filtros.planoId
          ? {
              planoId: filtros.planoId,
            }
          : {}),

        ...(filtros.alunoId
          ? {
              alunoId: filtros.alunoId,
            }
          : {}),
      },
    })

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function criarMatricula(
  dados: CriarMatriculaDados,
): Promise<Matricula> {
  try {
    const response = await api.post<
      RespostaApi<{
        matricula: Matricula
      }>
    >('/matriculas', {
      alunoId: dados.alunoId,
      planoId: dados.planoId,

      ...(dados.inicioEm
        ? {
            inicioEm: dados.inicioEm,
          }
        : {}),

      ...(dados.observacoes?.trim()
        ? {
            observacoes: dados.observacoes.trim(),
          }
        : {}),
    })

    return response.data.data.matricula
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function atualizarStatusMatricula(
  matriculaId: string,
  status: StatusMatricula,
): Promise<Matricula> {
  try {
    const response = await api.patch<
      RespostaApi<{
        matricula: Matricula
      }>
    >(
      `/matriculas/${encodeURIComponent(
        matriculaId,
      )}/status`,
      {
        status,
      },
    )

    return response.data.data.matricula
  } catch (error) {
    throw normalizarErroApi(error)
  }
}