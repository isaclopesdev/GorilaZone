import type { RequestHandler } from 'express'

import { AppError } from '../lib/app-error.js'

export type PapelAutorizado =
  | 'PROPRIETARIO'
  | 'ADMINISTRADOR'
  | 'RECEPCIONISTA'
  | 'PROFESSOR'
  | 'ALUNO'

export function autorizarPapeis(
  ...papeisPermitidos: PapelAutorizado[]
): RequestHandler {
  const papeisAutorizados = new Set<string>(papeisPermitidos)

  return (request, _response, next) => {
    const autenticacao = request.autenticacao

    if (!autenticacao) {
      next(
        new AppError(
          'É necessário estar autenticado para acessar este recurso.',
          401,
          'AUTENTICACAO_NECESSARIA',
        ),
      )

      return
    }

    if (!papeisAutorizados.has(autenticacao.papel)) {
      next(
        new AppError(
          'Você não possui permissão para realizar esta ação.',
          403,
          'PERMISSAO_NEGADA',
        ),
      )

      return
    }

    next()
  }
}