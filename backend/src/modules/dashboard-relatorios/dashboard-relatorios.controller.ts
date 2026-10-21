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
  periodoRelatorioSchema,
  riscoAbandonoQuerySchema,
} from './dashboard-relatorios.schema.js'

import {
  gerarRelatorioFinanceiro,
  gerarRelatorioFrequencia,
  gerarRelatorioRiscoAbandono,
  obterResumoDashboard,
} from './dashboard-relatorios.service.js'

function obterAcademiaId(
  request: Request,
): string {
  const academiaId =
    request.autenticacao
      ?.academiaId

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
  erro: ZodError,
): AppError {
  return new AppError(
    mensagem,
    422,
    'VALIDATION_ERROR',
    erro.issues.map(
      (issue) => ({
        campo:
          issue.path.join(
            '.',
          ),

        mensagem:
          issue.message,
      }),
    ),
  )
}

export async function resumoDashboardController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const resumo =
      await obterResumoDashboard(
        obterAcademiaId(
          request,
        ),
      )

    response
      .status(200)
      .json({
        message:
          'Dashboard carregado com sucesso.',

        data: {
          resumo,
        },
      })
  } catch (erro) {
    next(erro)
  }
}

export async function relatorioFinanceiroController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      periodoRelatorioSchema.safeParse(
        request.query,
      )

    if (
      !validacao.success
    ) {
      throw erroValidacao(
        'Os parâmetros do relatório financeiro são inválidos.',
        validacao.error,
      )
    }

    const relatorio =
      await gerarRelatorioFinanceiro(
        obterAcademiaId(
          request,
        ),
        validacao.data,
      )

    response
      .status(200)
      .json({
        message:
          'Relatório financeiro gerado com sucesso.',

        data: {
          relatorio,
        },
      })
  } catch (erro) {
    next(erro)
  }
}

export async function relatorioFrequenciaController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      periodoRelatorioSchema.safeParse(
        request.query,
      )

    if (
      !validacao.success
    ) {
      throw erroValidacao(
        'Os parâmetros do relatório de frequência são inválidos.',
        validacao.error,
      )
    }

    const relatorio =
      await gerarRelatorioFrequencia(
        obterAcademiaId(
          request,
        ),
        validacao.data,
      )

    response
      .status(200)
      .json({
        message:
          'Relatório de frequência gerado com sucesso.',

        data: {
          relatorio,
        },
      })
  } catch (erro) {
    next(erro)
  }
}

export async function relatorioRiscoAbandonoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      riscoAbandonoQuerySchema.safeParse(
        request.query,
      )

    if (
      !validacao.success
    ) {
      throw erroValidacao(
        'Os parâmetros do relatório de risco são inválidos.',
        validacao.error,
      )
    }

    const relatorio =
      await gerarRelatorioRiscoAbandono(
        obterAcademiaId(
          request,
        ),
        validacao.data,
      )

    response
      .status(200)
      .json({
        message:
          'Relatório de risco de abandono gerado com sucesso.',

        data: {
          relatorio,
        },
      })
  } catch (erro) {
    next(erro)
  }
}