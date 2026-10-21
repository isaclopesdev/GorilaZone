import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../../lib/app-error.js'

import {
  atualizarPlanoSchema,
  atualizarStatusPlanoSchema,
  criarPlanoSchema,
  listarPlanosQuerySchema,
  planoIdParamsSchema,
} from './planos.schema.js'

import {
  atualizarPlano,
  atualizarStatusPlano,
  buscarPlanoPorId,
  criarPlano,
  listarPlanos,
} from './planos.service.js'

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

function erroValidacao(
  mensagem: string,
  resultado: {
    error: {
      issues: Array<{
        path: PropertyKey[]
        message: string
      }>
    }
  },
): AppError {
  return new AppError(
    mensagem,
    422,
    'VALIDATION_ERROR',
    resultado.error.issues.map(
      (erro) => ({
        campo: erro.path.join('.'),
        mensagem: erro.message,
      }),
    ),
  )
}

export async function criarPlanoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      criarPlanoSchema.safeParse(
        request.body,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os dados do plano são inválidos.',
        validacao,
      )
    }

    const plano = await criarPlano(
      obterAcademiaId(request),
      validacao.data,
    )

    response.status(201).json({
      message:
        'Plano cadastrado com sucesso.',
      data: {
        plano,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarPlanosController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      listarPlanosQuerySchema.safeParse(
        request.query,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os parâmetros da consulta são inválidos.',
        validacao,
      )
    }

    const resultado =
      await listarPlanos(
        obterAcademiaId(request),
        validacao.data,
      )

    response.status(200).json({
      message:
        'Planos encontrados com sucesso.',
      data: resultado,
    })
  } catch (erro) {
    next(erro)
  }
}

export async function buscarPlanoPorIdController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      planoIdParamsSchema.safeParse(
        request.params,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'O identificador do plano é inválido.',
        validacao,
      )
    }

    const plano =
      await buscarPlanoPorId(
        obterAcademiaId(request),
        validacao.data.planoId,
      )

    response.status(200).json({
      message:
        'Plano encontrado com sucesso.',
      data: {
        plano,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function atualizarPlanoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      planoIdParamsSchema.safeParse(
        request.params,
      )

    if (!params.success) {
      throw erroValidacao(
        'O identificador do plano é inválido.',
        params,
      )
    }

    const body =
      atualizarPlanoSchema.safeParse(
        request.body,
      )

    if (!body.success) {
      throw erroValidacao(
        'Os dados de edição do plano são inválidos.',
        body,
      )
    }

    const plano =
      await atualizarPlano(
        obterAcademiaId(request),
        params.data.planoId,
        body.data,
      )

    response.status(200).json({
      message:
        'Plano atualizado com sucesso.',
      data: {
        plano,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function atualizarStatusPlanoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      planoIdParamsSchema.safeParse(
        request.params,
      )

    if (!params.success) {
      throw erroValidacao(
        'O identificador do plano é inválido.',
        params,
      )
    }

    const body =
      atualizarStatusPlanoSchema.safeParse(
        request.body,
      )

    if (!body.success) {
      throw erroValidacao(
        'O status informado é inválido.',
        body,
      )
    }

    const plano =
      await atualizarStatusPlano(
        obterAcademiaId(request),
        params.data.planoId,
        body.data,
      )

    response.status(200).json({
      message:
        'Status do plano atualizado com sucesso.',
      data: {
        plano,
      },
    })
  } catch (erro) {
    next(erro)
  }
}