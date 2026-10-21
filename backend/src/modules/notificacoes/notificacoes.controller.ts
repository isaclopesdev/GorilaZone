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
  criarNotificacaoSchema,
  listarMinhasNotificacoesQuerySchema,
  listarNotificacoesQuerySchema,
  notificacaoIdParamsSchema,
} from './notificacoes.schema.js'

import {
  buscarNotificacaoPorId,
  criarNotificacao,
  listarMinhasNotificacoes,
  listarNotificacoes,
  marcarNotificacaoComoLida,
  marcarTodasComoLidas,
} from './notificacoes.service.js'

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

export async function criarNotificacaoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      criarNotificacaoSchema.safeParse(
        request.body,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os dados da notificação são inválidos.',
        validacao.error,
      )
    }

    const notificacao =
      await criarNotificacao(
        obterAcademiaId(request),
        obterMembroId(request),
        validacao.data,
      )

    response.status(201).json({
      message:
        'Notificação enviada com sucesso.',

      data: {
        notificacao,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarNotificacoesController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      listarNotificacoesQuerySchema.safeParse(
        request.query,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os parâmetros da consulta são inválidos.',
        validacao.error,
      )
    }

    const resultado =
      await listarNotificacoes(
        obterAcademiaId(request),
        validacao.data,
      )

    response.status(200).json({
      message:
        'Notificações encontradas com sucesso.',

      data:
        resultado,
    })
  } catch (erro) {
    next(erro)
  }
}

export async function buscarNotificacaoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      notificacaoIdParamsSchema.safeParse(
        request.params,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'O identificador da notificação é inválido.',
        validacao.error,
      )
    }

    const notificacao =
      await buscarNotificacaoPorId(
        obterAcademiaId(request),
        validacao.data.notificacaoId,
      )

    response.status(200).json({
      message:
        'Notificação encontrada com sucesso.',

      data: {
        notificacao,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarMinhasNotificacoesController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      listarMinhasNotificacoesQuerySchema.safeParse(
        request.query,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os parâmetros da consulta são inválidos.',
        validacao.error,
      )
    }

    const resultado =
      await listarMinhasNotificacoes(
        obterAcademiaId(request),
        obterMembroId(request),
        validacao.data,
      )

    response.status(200).json({
      message:
        'Notificações do aluno encontradas com sucesso.',

      data:
        resultado,
    })
  } catch (erro) {
    next(erro)
  }
}

export async function marcarNotificacaoComoLidaController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      notificacaoIdParamsSchema.safeParse(
        request.params,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'O identificador da notificação é inválido.',
        validacao.error,
      )
    }

    const notificacao =
      await marcarNotificacaoComoLida(
        obterAcademiaId(request),
        obterMembroId(request),
        validacao.data.notificacaoId,
      )

    response.status(200).json({
      message:
        'Notificação marcada como lida.',

      data: {
        notificacao,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function marcarTodasComoLidasController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const resultado =
      await marcarTodasComoLidas(
        obterAcademiaId(request),
        obterMembroId(request),
      )

    response.status(200).json({
      message:
        'Notificações marcadas como lidas.',

      data:
        resultado,
    })
  } catch (erro) {
    next(erro)
  }
}