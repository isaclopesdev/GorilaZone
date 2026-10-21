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
  listarFrequenciasQuerySchema,
  registrarManualSchema,
  registrarQrSchema,
} from './frequencias.schema.js'

import {
  gerarMeuQr,
  listarFrequencias,
  listarMinhasFrequencias,
  registrarManual,
  registrarQr,
} from './frequencias.service.js'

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

export async function gerarMeuQrController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const qr =
      await gerarMeuQr(
        obterAcademiaId(request),
        obterMembroId(request),
      )

    response.status(200).json({
      message:
        'QR Code de acesso gerado com sucesso.',

      data: {
        qr,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function registrarManualController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      registrarManualSchema.safeParse(
        request.body,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os dados da frequência são inválidos.',
        validacao.error,
      )
    }

    const frequencia =
      await registrarManual(
        obterAcademiaId(request),
        obterMembroId(request),
        validacao.data,
      )

    response.status(201).json({
      message:
        'Entrada registrada manualmente com sucesso.',

      data: {
        frequencia,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function registrarQrController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      registrarQrSchema.safeParse(
        request.body,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os dados do QR Code são inválidos.',
        validacao.error,
      )
    }

    const frequencia =
      await registrarQr(
        obterAcademiaId(request),
        obterMembroId(request),
        validacao.data,
      )

    response.status(201).json({
      message:
        'Entrada por QR Code registrada com sucesso.',

      data: {
        frequencia,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarFrequenciasController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      listarFrequenciasQuerySchema.safeParse(
        request.query,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os parâmetros da consulta são inválidos.',
        validacao.error,
      )
    }

    const resultado =
      await listarFrequencias(
        obterAcademiaId(request),
        validacao.data,
      )

    response.status(200).json({
      message:
        'Frequências encontradas com sucesso.',

      data:
        resultado,
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarMinhasFrequenciasController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const frequencias =
      await listarMinhasFrequencias(
        obterAcademiaId(request),
        obterMembroId(request),
      )

    response.status(200).json({
      message:
        'Histórico de frequência encontrado com sucesso.',

      data: {
        frequencias,
      },
    })
  } catch (erro) {
    next(erro)
  }
}