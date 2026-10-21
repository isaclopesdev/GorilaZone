import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import type { ZodError } from 'zod'

import { AppError } from '../../lib/app-error.js'

import {
  atualizarMatriculaSchema,
  atualizarStatusMatriculaSchema,
  criarMatriculaSchema,
  listarMatriculasQuerySchema,
  matriculaIdParamsSchema,
} from './matriculas.schema.js'

import {
  atualizarMatricula,
  atualizarStatusMatricula,
  buscarMatriculaPorId,
  buscarMinhaMatricula,
  criarMatricula,
  listarMatriculas,
} from './matriculas.service.js'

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

export async function criarMatriculaController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      criarMatriculaSchema.safeParse(
        request.body,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os dados da matrícula são inválidos.',
        validacao.error,
      )
    }

    const matricula =
      await criarMatricula(
        obterAcademiaId(request),
        obterMembroId(request),
        validacao.data,
      )

    response.status(201).json({
      message:
        'Matrícula criada com sucesso.',
      data: {
        matricula,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarMatriculasController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      listarMatriculasQuerySchema.safeParse(
        request.query,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os parâmetros da consulta são inválidos.',
        validacao.error,
      )
    }

    const resultado =
      await listarMatriculas(
        obterAcademiaId(request),
        validacao.data,
      )

    response.status(200).json({
      message:
        'Matrículas encontradas com sucesso.',
      data: resultado,
    })
  } catch (erro) {
    next(erro)
  }
}

export async function buscarMinhaMatriculaController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const matricula =
      await buscarMinhaMatricula(
        obterAcademiaId(request),
        obterMembroId(request),
      )

    response.status(200).json({
      message:
        'Matrícula do aluno consultada com sucesso.',
      data: {
        matricula,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function buscarMatriculaPorIdController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      matriculaIdParamsSchema.safeParse(
        request.params,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'O identificador da matrícula é inválido.',
        validacao.error,
      )
    }

    const matricula =
      await buscarMatriculaPorId(
        obterAcademiaId(request),
        validacao.data.matriculaId,
      )

    response.status(200).json({
      message:
        'Matrícula encontrada com sucesso.',
      data: {
        matricula,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function atualizarMatriculaController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      matriculaIdParamsSchema.safeParse(
        request.params,
      )

    if (!params.success) {
      throw erroValidacao(
        'O identificador da matrícula é inválido.',
        params.error,
      )
    }

    const body =
      atualizarMatriculaSchema.safeParse(
        request.body,
      )

    if (!body.success) {
      throw erroValidacao(
        'Os dados da matrícula são inválidos.',
        body.error,
      )
    }

    const matricula =
      await atualizarMatricula(
        obterAcademiaId(request),
        params.data.matriculaId,
        body.data,
      )

    response.status(200).json({
      message:
        'Matrícula atualizada com sucesso.',
      data: {
        matricula,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function atualizarStatusMatriculaController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      matriculaIdParamsSchema.safeParse(
        request.params,
      )

    if (!params.success) {
      throw erroValidacao(
        'O identificador da matrícula é inválido.',
        params.error,
      )
    }

    const body =
      atualizarStatusMatriculaSchema.safeParse(
        request.body,
      )

    if (!body.success) {
      throw erroValidacao(
        'O status da matrícula é inválido.',
        body.error,
      )
    }

    const matricula =
      await atualizarStatusMatricula(
        obterAcademiaId(request),
        params.data.matriculaId,
        body.data,
      )

    response.status(200).json({
      message:
        'Status da matrícula atualizado com sucesso.',
      data: {
        matricula,
      },
    })
  } catch (erro) {
    next(erro)
  }
}