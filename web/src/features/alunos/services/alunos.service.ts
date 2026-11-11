import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

import type {
  AtualizarDadosAlunoDados,
  AtualizarStatusAlunoDados,
  CriarAlunoDados,
  DadosCriacaoAluno,
  DadosDetalhesAluno,
  DadosListagemAlunos,
  ListarAlunosFiltros,
} from '../types/aluno.types'

export async function listarAlunos(
  filtros: ListarAlunosFiltros = {},
  signal?: AbortSignal,
): Promise<DadosListagemAlunos> {
  try {
    const response = await api.get<
      RespostaApi<DadosListagemAlunos>
    >('/alunos', {
      params: {
        pagina: filtros.pagina ?? 1,
        limite: filtros.limite ?? 20,
        ...(filtros.busca?.trim()
          ? {
              busca: filtros.busca.trim(),
            }
          : {}),
        ...(filtros.status
          ? {
              status: filtros.status,
            }
          : {}),
      },
      signal,
    })

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function criarAluno(
  dados: CriarAlunoDados,
): Promise<DadosCriacaoAluno> {
  try {
    const response = await api.post<
      RespostaApi<DadosCriacaoAluno>
    >('/alunos', {
      nome: dados.nome.trim(),
      email: dados.email.trim().toLowerCase(),

      ...(dados.matricula?.trim()
        ? {
            matricula: dados.matricula.trim(),
          }
        : {}),

      ...(dados.cpf?.trim()
        ? {
            cpf: dados.cpf.trim(),
          }
        : {}),

      ...(dados.telefone?.trim()
        ? {
            telefone: dados.telefone.trim(),
          }
        : {}),

      ...(dados.dataNascimento?.trim()
        ? {
            dataNascimento: dados.dataNascimento.trim(),
          }
        : {}),
    })

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function buscarAlunoPorId(
  alunoId: string,
  signal?: AbortSignal,
): Promise<DadosDetalhesAluno> {
  try {
    const response = await api.get<
      RespostaApi<DadosDetalhesAluno>
    >(`/alunos/${encodeURIComponent(alunoId)}`, { signal })

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function atualizarStatusAluno(
  alunoId: string,
  dados: AtualizarStatusAlunoDados,
): Promise<DadosDetalhesAluno> {
  try {
    const response = await api.patch<
      RespostaApi<DadosDetalhesAluno>
    >(`/alunos/${encodeURIComponent(alunoId)}/status`, {
      status: dados.status,
    })

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function atualizarDadosAluno(
  alunoId: string,
  dados: AtualizarDadosAlunoDados,
): Promise<DadosDetalhesAluno> {
  try {
    const response = await api.patch<
      RespostaApi<DadosDetalhesAluno>
    >(`/alunos/${encodeURIComponent(alunoId)}`, dados)

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function gerarAtivacaoAluno(alunoId: string) {
  try {
    const response = await api.post<
      RespostaApi<{ ativacao: { codigo: string; expiraEm: string } }>
    >(`/alunos/${encodeURIComponent(alunoId)}/ativacao`)

    return response.data.data.ativacao
  } catch (error) {
    throw normalizarErroApi(error)
  }
}
