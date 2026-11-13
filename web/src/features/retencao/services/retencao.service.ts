import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

import type {
  NivelRisco,
  RelatorioRisco,
} from '../types/retencao.types'

export async function buscarRiscoAbandono(
  pagina = 1,
  nivel?: NivelRisco,
  busca?: string,
): Promise<RelatorioRisco> {
  try {
    const response = await api.get<
      RespostaApi<{
        relatorio: RelatorioRisco
      }>
    >('/relatorios/risco-abandono', {
      params: {
        pagina,
        limite: 20,

        ...(nivel
          ? { nivel }
          : {}),

        ...(busca
          ? { busca }
          : {}),
      },
    })

    return response.data.data.relatorio
  } catch (error) {
    throw normalizarErroApi(error)
  }
}