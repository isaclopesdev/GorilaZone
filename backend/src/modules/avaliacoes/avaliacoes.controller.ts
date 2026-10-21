import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import type {
  ZodError,
} from 'zod'

import { AppError } from '../../lib/app-error.js'

import {
  atualizarAvaliacaoSchema,
  avaliacaoIdParamsSchema,
  criarAvaliacaoSchema,
  listarAvaliacoesQuerySchema,
} from './avaliacoes.schema.js'

import {
  atualizarAvaliacao,
  buscarAvaliacaoPorId,
  criarAvaliacao,
  listarAvaliacoes,
  listarMinhasAvaliacoes,
} from './avaliacoes.service.js'

function obterAcademiaId(
  request: Request,
): string {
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

function obterMembroId(
  request: Request,
): string {
  const membroId =
    request.autenticacao?.membroId

  if (!membroId) {
    throw new AppError(
      'O vínculo autenticado não está disponível.',
      401,
      'CONTEXTO_MEMBRO_AUSENTE',
    )
  }

  return membroId
}

function erroValidacao(
  mensagem: string,
  erro: ZodError,
): AppError {
  return new AppError(
    mensagem,
    422,
    'VALIDATION_ERROR',
    erro.issues.map(
      (issue) => ({
        campo:
          issue.path.join('.'),

        mensagem:
          issue.message,
      }),
    ),
  )
}

export async function criarAvaliacaoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      criarAvaliacaoSchema.safeParse(
        request.body,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os dados da avaliação física são inválidos.',
        validacao.error,
      )
    }

    const avaliacao =
      await criarAvaliacao(
        obterAcademiaId(request),
        obterMembroId(request),
        validacao.data,
      )

    response.status(201).json({
      message:
        'Avaliação física registrada com sucesso.',

      data: {
        avaliacao,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarAvaliacoesController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      listarAvaliacoesQuerySchema.safeParse(
        request.query,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os parâmetros da consulta são inválidos.',
        validacao.error,
      )
    }

    const resultado =
      await listarAvaliacoes(
        obterAcademiaId(request),
        validacao.data,
      )

    response.status(200).json({
      message:
        'Avaliações físicas encontradas com sucesso.',

      data:
        resultado,
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarMinhasAvaliacoesController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const avaliacoes =
      await listarMinhasAvaliacoes(
        obterAcademiaId(request),
        obterMembroId(request),
      )

    response.status(200).json({
      message:
        'Avaliações físicas do aluno encontradas com sucesso.',

      data: {
        avaliacoes,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function buscarAvaliacaoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      avaliacaoIdParamsSchema.safeParse(
        request.params,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'O identificador da avaliação é inválido.',
        validacao.error,
      )
    }

    const avaliacao =
      await buscarAvaliacaoPorId(
        obterAcademiaId(request),
        validacao.data.avaliacaoId,
      )

    response.status(200).json({
      message:
        'Avaliação física encontrada com sucesso.',

      data: {
        avaliacao,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function atualizarAvaliacaoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      avaliacaoIdParamsSchema.safeParse(
        request.params,
      )

    if (!params.success) {
      throw erroValidacao(
        'O identificador da avaliação é inválido.',
        params.error,
      )
    }

    const body =
      atualizarAvaliacaoSchema.safeParse(
        request.body,
      )

    if (!body.success) {
      throw erroValidacao(
        'Os dados da avaliação física são inválidos.',
        body.error,
      )
    }

    const avaliacao =
      await atualizarAvaliacao(
        obterAcademiaId(request),
        params.data.avaliacaoId,
        body.data,
      )

    response.status(200).json({
      message:
        'Avaliação física atualizada com sucesso.',

      data: {
        avaliacao,
      },
    })
  } catch (erro) {
    next(erro)
  }
}