import type {
  ErrorRequestHandler,
  RequestHandler,
} from 'express'
import { ZodError } from 'zod'
import { env } from '../config/env.js'
import { AppError } from '../lib/app-error.js'

export const rotaNaoEncontrada: RequestHandler = (
  request,
  response,
) => {
  return response.status(404).json({
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Rota ${request.method} ${request.originalUrl} não encontrada.`,
    },
  })
}

export const tratarErro: ErrorRequestHandler = (
  error,
  _request,
  response,
  _next,
) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Envie um corpo JSON válido.' } })
  }
  if (error instanceof AppError) {
    return response.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    })
  }

  if (error instanceof ZodError) {
    return response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Os dados enviados são inválidos.',
        details: error.issues.map((issue) => ({
          campo: issue.path.join('.'),
          mensagem: issue.message,
        })),
      },
    })
  }

  if (_request.path.includes('/equipe/convites')) {
    console.error('Falha interna em operação de convite.')
  } else {
    console.error('Erro não tratado:', error)
  }

  return response.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Ocorreu um erro interno no servidor.',
      ...(env.nodeEnv === 'development' && !_request.path.includes('/equipe/convites') && error instanceof Error
        ? { developmentMessage: error.message }
        : {}),
    },
  })
}
