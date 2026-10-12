import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { env } from '../../config/env.js'
import { AppError } from '../../lib/app-error.js'

import {
  aceitarConviteEquipeSchema,
  atualizarMembroEquipeSchema,
  atualizarStatusMembroEquipeSchema,
  criarConviteEquipeSchema,
  listarEquipeQuerySchema,
  membroEquipeIdParamsSchema,
} from './equipe.schema.js'

import {
  aceitarConviteEquipe,
  atualizarMembroEquipe,
  atualizarStatusMembroEquipe,
  buscarMembroEquipePorId,
  criarConviteEquipe,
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

function obterContextoAutenticacao(
  request: Request,
): {
  academiaId: string
  membroId: string
  papel: string
} {
  const autenticacao =
    request.autenticacao

  if (
    !autenticacao?.academiaId ||
    !autenticacao.membroId ||
    !autenticacao.papel
  ) {
    throw new AppError(
      'O contexto de autenticação não está disponível.',
      401,
      'CONTEXTO_AUTENTICACAO_AUSENTE',
    )
  }

  return {
    academiaId:
      autenticacao.academiaId,
    membroId:
      autenticacao.membroId,
    papel:
      autenticacao.papel,
  }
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

    const resultado =
      await listarEquipe(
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

export async function buscarMembroEquipePorIdController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const resultadoValidacao =
      membroEquipeIdParamsSchema.safeParse(
        request.params,
      )

    if (!resultadoValidacao.success) {
      const detalhes =
        resultadoValidacao.error.issues.map(
          (erro) => ({
            campo: erro.path.join('.'),
            mensagem: erro.message,
          }),
        )

      throw new AppError(
        'O identificador do membro da equipe é inválido.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const academiaId =
      obterAcademiaId(request)

    const membro =
      await buscarMembroEquipePorId(
        academiaId,
        resultadoValidacao.data.membroId,
      )

    const {
      usuario,
      perfilProfessor,
      ...dadosMembro
    } = membro

    response.status(200).json({
      message:
        'Membro da equipe encontrado com sucesso.',

      data: {
        membro: {
          ...dadosMembro,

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
        },
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function atualizarMembroEquipeController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidacao =
      membroEquipeIdParamsSchema.safeParse(
        request.params,
      )

    if (!paramsValidacao.success) {
      const detalhes =
        paramsValidacao.error.issues.map(
          (erro) => ({
            campo: erro.path.join('.'),
            mensagem: erro.message,
          }),
        )

      throw new AppError(
        'O identificador do membro da equipe é inválido.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const bodyValidacao =
      atualizarMembroEquipeSchema.safeParse(
        request.body,
      )

    if (!bodyValidacao.success) {
      const detalhes =
        bodyValidacao.error.issues.map(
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
        'Os dados de edição do membro da equipe são inválidos.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const autenticacao =
      obterContextoAutenticacao(request)

    const membro =
      await atualizarMembroEquipe(
        {
          academiaId:
            autenticacao.academiaId,

          membroSolicitanteId:
            autenticacao.membroId,

          papelSolicitante:
            autenticacao.papel,
        },

        paramsValidacao.data.membroId,
        bodyValidacao.data,
      )

    const {
      usuario,
      perfilProfessor,
      ...dadosMembro
    } = membro

    response.status(200).json({
      message:
        'Membro da equipe atualizado com sucesso.',

      data: {
        membro: {
          ...dadosMembro,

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
        },
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function atualizarStatusMembroEquipeController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidacao =
      membroEquipeIdParamsSchema.safeParse(
        request.params,
      )

    if (!paramsValidacao.success) {
      const detalhes =
        paramsValidacao.error.issues.map(
          (erro) => ({
            campo: erro.path.join('.'),
            mensagem: erro.message,
          }),
        )

      throw new AppError(
        'O identificador do membro da equipe é inválido.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const bodyValidacao =
      atualizarStatusMembroEquipeSchema.safeParse(
        request.body,
      )

    if (!bodyValidacao.success) {
      const detalhes =
        bodyValidacao.error.issues.map(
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
        'Os dados de alteração de status são inválidos.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const autenticacao =
      obterContextoAutenticacao(request)

    const membro =
      await atualizarStatusMembroEquipe(
        {
          academiaId:
            autenticacao.academiaId,

          membroSolicitanteId:
            autenticacao.membroId,

          papelSolicitante:
            autenticacao.papel,
        },

        paramsValidacao.data.membroId,
        bodyValidacao.data,
      )

    const {
      usuario,
      perfilProfessor,
      ...dadosMembro
    } = membro

    response.status(200).json({
      message:
        'Status do membro da equipe atualizado com sucesso.',

      data: {
        membro: {
          ...dadosMembro,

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
        },
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function criarConviteEquipeController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const resultadoValidacao =
      criarConviteEquipeSchema.safeParse(
        request.body,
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
        'Os dados do convite são inválidos.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const autenticacao =
      obterContextoAutenticacao(request)

    const resultado =
      await criarConviteEquipe(
        {
          academiaId:
            autenticacao.academiaId,

          criadoPorMembroId:
            autenticacao.membroId,

          papelSolicitante:
            autenticacao.papel,
        },
        resultadoValidacao.data,
      )

    const {
      perfilProfessor,
      ...membro
    } = resultado.membro

    response.status(201).json({
      message:
        'Convite criado com sucesso.',

      data: {
        convite:
          resultado.convite,

        membro: {
          ...membro,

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
                }
              : null,
        },

        ...(env.isProduction
          ? {}
          : {
              desenvolvimento: {
                tokenConvite:
                  resultado.token,
              },
            }),
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function aceitarConviteEquipeController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const resultadoValidacao =
      aceitarConviteEquipeSchema.safeParse(
        request.body,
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
        'Os dados para aceitar o convite são inválidos.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const resultado =
      await aceitarConviteEquipe(
        resultadoValidacao.data,
      )

    const {
      perfilProfessor,
      ...membro
    } = resultado.membro

    response.status(200).json({
      message:
        'Convite aceito com sucesso.',

      data: {
        convite:
          resultado.convite,

        academia:
          resultado.academia,

        usuario:
          resultado.usuario,

        membro: {
          ...membro,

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
                }
              : null,
        },
      },
    })
  } catch (error) {
    next(error)
  }
}