import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../../lib/app-error.js'

import {
  listarEquipeQuerySchema,
} from './equipe.schema.js'

import {
  listarEquipe,
} from './equipe.service.js'

function obterAcademiaId(request: Request): string {
  const academiaId =
    request.autenticacao?.academiaId

  if (!academiaId) {
    throw new AppError(
      'O contexto da academia não está disponível.',
      401,
      'CONTEXTO_ACADEMIA_AUSENTE',
    )
  }

  return academiaId
}

export async function listarEquipeController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const resultadoValidacao =
      listarEquipeQuerySchema.safeParse(
        request.query,
      )

    if (!resultadoValidacao.success) {
      const detalhes =
        resultadoValidacao.error.issues.map(
          (erro) => {
            const campo =
              erro.path.join('.')

            if (campo) {
              return {
                campo,
                mensagem: erro.message,
              }
            }

            return {
              mensagem: erro.message,
            }
          },
        )

      throw new AppError(
        'Os parâmetros da consulta são inválidos.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const academiaId =
      obterAcademiaId(request)

    const resultado = await listarEquipe(
      academiaId,
      resultadoValidacao.data,
    )

    response.status(200).json({
      message:
        'Equipe encontrada com sucesso.',

      data: {
        membros: resultado.membros.map(
          ({
            usuario,
            perfilProfessor,
            ...membro
          }) => ({
            ...membro,

            usuario,

            professor:
              perfilProfessor
                ? {
                    id:
                      perfilProfessor.id,
                    cref:
                      perfilProfessor.cref,
                    especialidades:
                      perfilProfessor.especialidades,
                    observacoes:
                      perfilProfessor.observacoes,
                    criadoEm:
                      perfilProfessor.criadoEm,
                    atualizadoEm:
                      perfilProfessor.atualizadoEm,
                  }
                : null,
          }),
        ),

        paginacao:
          resultado.paginacao,
      },
    })
  } catch (error) {
    next(error)
  }
}