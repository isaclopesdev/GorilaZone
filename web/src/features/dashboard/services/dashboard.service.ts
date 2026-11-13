import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

import type {
  DadosResumoDashboard,
} from '../types/dashboard.types'

export async function buscarResumoDashboard(signal?: AbortSignal): Promise<DadosResumoDashboard> {
  try {
    const response = await api.get<
      RespostaApi<DadosResumoDashboard>
    >('/dashboard/resumo', { signal })

    return response.data.data
  } catch (error) {
    throw normalizarErroApi(error)
  }
}
