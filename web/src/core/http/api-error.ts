import axios from 'axios'

type CorpoErroApi = {
  error?: {
    code?: unknown
    message?: unknown
    details?: unknown
  }
}

export class ApiError extends Error {
  readonly code: string
  readonly statusCode: number | null
  readonly details?: unknown

  constructor(
    message: string,
    code = 'ERRO_INESPERADO',
    statusCode: number | null = null,
    details?: unknown,
  ) {
    super(message)

    this.name = 'ApiError'
    this.code = code
    this.statusCode = statusCode
    this.details = details
  }
}

export function normalizarErroApi(error: unknown): ApiError {
  if (!axios.isAxiosError<CorpoErroApi>(error)) {
    if (error instanceof ApiError) {
      return error
    }

    if (error instanceof Error) {
      return new ApiError(error.message)
    }

    return new ApiError('Ocorreu um erro inesperado.')
  }

  const statusCode = error.response?.status ?? null
  const erroRecebido = error.response?.data?.error

  if (
    erroRecebido &&
    typeof erroRecebido.message === 'string'
  ) {
    return new ApiError(
      erroRecebido.message,
      typeof erroRecebido.code === 'string'
        ? erroRecebido.code
        : 'ERRO_DA_API',
      statusCode,
      erroRecebido.details,
    )
  }

  if (error.code === 'ECONNABORTED') {
    return new ApiError(
      'O servidor demorou muito para responder.',
      'TEMPO_LIMITE_EXCEDIDO',
      statusCode,
    )
  }

  if (!error.response) {
    return new ApiError(
      'Não foi possível conectar ao servidor GorilaZone.',
      'SERVIDOR_INDISPONIVEL',
    )
  }

  return new ApiError(
    'Não foi possível concluir a operação.',
    'ERRO_DA_API',
    statusCode,
  )
}