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
  criarPagamentoSchema,
  estornarPagamentoSchema,
  listarPagamentosQuerySchema,
  pagamentoIdParamsSchema,
} from './pagamentos.schema.js'

import {
  buscarPagamentoPorId,
  criarPagamento,
  estornarPagamento,
  listarMeusPagamentos,
  listarPagamentos,
} from './pagamentos.service.js'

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

export async function criarPagamentoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      criarPagamentoSchema.safeParse(
        request.body,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os dados do pagamento são inválidos.',
        validacao.error,
      )
    }

    const pagamento =
      await criarPagamento(
        obterAcademiaId(request),
        obterMembroId(request),
        validacao.data,
      )

    response.status(201).json({
      message:
        'Pagamento registrado com sucesso.',

      data: {
        pagamento,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarPagamentosController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      listarPagamentosQuerySchema.safeParse(
        request.query,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os parâmetros da consulta são inválidos.',
        validacao.error,
      )
    }

    const resultado =
      await listarPagamentos(
        obterAcademiaId(request),
        validacao.data,
      )

    response.status(200).json({
      message:
        'Pagamentos encontrados com sucesso.',

      data:
        resultado,
    })
  } catch (erro) {
    next(erro)
  }
}

export async function buscarPagamentoPorIdController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      pagamentoIdParamsSchema.safeParse(
        request.params,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'O identificador do pagamento é inválido.',
        validacao.error,
      )
    }

    const pagamento =
      await buscarPagamentoPorId(
        obterAcademiaId(request),
        validacao.data.pagamentoId,
      )

    response.status(200).json({
      message:
        'Pagamento encontrado com sucesso.',

      data: {
        pagamento,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarMeusPagamentosController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const pagamentos =
      await listarMeusPagamentos(
        obterAcademiaId(request),
        obterMembroId(request),
      )

    response.status(200).json({
      message:
        'Pagamentos do aluno encontrados com sucesso.',

      data: {
        pagamentos,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function estornarPagamentoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      pagamentoIdParamsSchema.safeParse(
        request.params,
      )

    if (!params.success) {
      throw erroValidacao(
        'O identificador do pagamento é inválido.',
        params.error,
      )
    }

    const body =
      estornarPagamentoSchema.safeParse(
        request.body,
      )

    if (!body.success) {
      throw erroValidacao(
        'Os dados do estorno são inválidos.',
        body.error,
      )
    }

    const pagamento =
      await estornarPagamento(
        obterAcademiaId(request),
        obterMembroId(request),
        params.data.pagamentoId,
        body.data,
      )

    response.status(200).json({
      message:
        'Pagamento estornado com sucesso.',

      data: {
        pagamento,
      },
    })
  } catch (erro) {
    next(erro)
  }
}