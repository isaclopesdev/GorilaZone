import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

import type {
  CriarPagamentoDados,
  DadosListagemPagamentos,
  ListarPagamentosFiltros,
  Pagamento,
} from '../types/pagamento.types'

export async function listarPagamentos(
  filtros: ListarPagamentosFiltros = {},
): Promise<DadosListagemPagamentos> {
  try {
    const response = await api.get<
      RespostaApi<DadosListagemPagamentos>
    >('/pagamentos', {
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

        ...(filtros.formaPagamento
          ? {
              formaPagamento:
                filtros.formaPagamento,
            }
          : {}),

        ...(filtros.dataInicio
          ? {
              dataInicio:
                filtros.dataInicio,
            }
          : {}),

        ...(filtros.dataFim
          ? {
              dataFim:
                filtros.dataFim,
            }
          : {}),
      },
    })

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function criarPagamento(
  dados: CriarPagamentoDados,
): Promise<Pagamento> {
  try {
    const response = await api.post<
      RespostaApi<{
        pagamento: Pagamento
      }>
    >('/pagamentos', dados)

    return response.data.data.pagamento
  } catch (error) {
    throw normalizarErroApi(error)
  }
}

export async function estornarPagamento(
  pagamentoId: string,
  motivo: string,
): Promise<Pagamento> {
  try {
    const response = await api.post<
      RespostaApi<{
        pagamento: Pagamento
      }>
    >(
      `/pagamentos/${encodeURIComponent(
        pagamentoId,
      )}/estornar`,
      {
        motivo,
      },
    )

    return response.data.data.pagamento
  } catch (error) {
    throw normalizarErroApi(error)
  }
}