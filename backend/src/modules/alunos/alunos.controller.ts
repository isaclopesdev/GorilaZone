import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../../lib/app-error.js'

import {
  criarAlunoSchema,
  listarAlunosQuerySchema,
} from './alunos.schema.js'

import {
  criarAluno,
  listarAlunos,
} from './alunos.service.js'

function obterAcademiaId(request: Request): string {
  const academiaId = request.autenticacao?.academiaId

  if (!academiaId) {
    throw new AppError(
      'O contexto da academia não está disponível.',
      401,
      'CONTEXTO_ACADEMIA_AUSENTE',
    )
  }

  return academiaId
}

export async function criarAlunoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const resultadoValidacao = criarAlunoSchema.safeParse(
      request.body,
    )

    if (!resultadoValidacao.success) {
      const detalhes = resultadoValidacao.error.issues.map(
        (erro) => {
          const campo = erro.path.join('.')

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
        'Os dados do aluno são inválidos.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const academiaId = obterAcademiaId(request)

    const aluno = await criarAluno(
      academiaId,
      resultadoValidacao.data,
    )

    const { membro, ...dadosAluno } = aluno

    response.status(201).json({
      message: 'Aluno cadastrado com sucesso.',
      data: {
        aluno: {
          ...dadosAluno,
          usuario: membro.usuario,
          acesso: {
            membroId: membro.id,
            status: membro.status,
          },
        },
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function listarAlunosController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const resultadoValidacao =
      listarAlunosQuerySchema.safeParse(request.query)

    if (!resultadoValidacao.success) {
      const detalhes = resultadoValidacao.error.issues.map(
        (erro) => {
          const campo = erro.path.join('.')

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

    const academiaId = obterAcademiaId(request)

    const resultado = await listarAlunos(
      academiaId,
      resultadoValidacao.data,
    )

    response.status(200).json({
      message: 'Alunos encontrados com sucesso.',
      data: {
        alunos: resultado.alunos.map(
          ({ membro, ...aluno }) => ({
            ...aluno,
            usuario: membro.usuario,
            acesso: {
              membroId: membro.id,
              status: membro.status,
            },
          }),
        ),
        paginacao: resultado.paginacao,
      },
    })
  } catch (error) {
    next(error)
  }
}