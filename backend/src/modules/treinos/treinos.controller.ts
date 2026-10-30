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
  atualizarProgressoExecucaoSchema,
  cancelarExecucaoSchema,
  atualizarStatusTreinoSchema,
  atualizarTreinoSchema,
  criarTreinoSchema,
  execucaoIdParamsSchema,
  finalizarExecucaoSchema,
  listarTreinosQuerySchema,
  treinoIdParamsSchema,
} from './treinos.schema.js'

import {
  atualizarProgressoExecucaoTreino,
  buscarExecucaoEmAndamento,
  cancelarExecucaoTreino,
  atualizarStatusTreino,
  atualizarTreino,
  buscarTreinoHoje,
  buscarTreinoPorId,
  criarTreino,
  finalizarExecucaoTreino,
  iniciarExecucaoTreino,
  listarMeuHistoricoTreinos,
  listarMeusTreinos,
  listarTreinos,
} from './treinos.service.js'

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

export async function criarTreinoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      criarTreinoSchema.safeParse(
        request.body,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os dados do treino são inválidos.',
        validacao.error,
      )
    }

    const treino =
      await criarTreino(
        obterAcademiaId(request),
        obterMembroId(request),
        validacao.data,
      )

    response.status(201).json({
      message:
        'Treino criado com sucesso.',
      data: {
        treino,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarTreinosController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      listarTreinosQuerySchema.safeParse(
        request.query,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'Os parâmetros da consulta são inválidos.',
        validacao.error,
      )
    }

    const resultado =
      await listarTreinos(
        obterAcademiaId(request),
        validacao.data,
      )

    response.status(200).json({
      message:
        'Treinos encontrados com sucesso.',
      data:
        resultado,
    })
  } catch (erro) {
    next(erro)
  }
}

export async function buscarTreinoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      treinoIdParamsSchema.safeParse(
        request.params,
      )

    if (!validacao.success) {
      throw erroValidacao(
        'O identificador do treino é inválido.',
        validacao.error,
      )
    }

    const treino =
      await buscarTreinoPorId(
        obterAcademiaId(request),
        validacao.data.treinoId,
      )

    response.status(200).json({
      message:
        'Treino encontrado com sucesso.',
      data: {
        treino,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarMeusTreinosController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const treinos =
      await listarMeusTreinos(
        obterAcademiaId(request),
        obterMembroId(request),
      )

    response.status(200).json({
      message:
        'Treinos do aluno encontrados com sucesso.',
      data: {
        treinos,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function buscarTreinoHojeController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const treinos =
      await buscarTreinoHoje(
        obterAcademiaId(request),
        obterMembroId(request),
      )

    response.status(200).json({
      message:
        'Treino do dia consultado com sucesso.',
      data: {
        treinos,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function atualizarTreinoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      treinoIdParamsSchema.safeParse(
        request.params,
      )

    if (!params.success) {
      throw erroValidacao(
        'O identificador do treino é inválido.',
        params.error,
      )
    }

    const body =
      atualizarTreinoSchema.safeParse(
        request.body,
      )

    if (!body.success) {
      throw erroValidacao(
        'Os dados do treino são inválidos.',
        body.error,
      )
    }

    const treino =
      await atualizarTreino(
        obterAcademiaId(request),
        params.data.treinoId,
        body.data,
      )

    response.status(200).json({
      message:
        'Treino atualizado com sucesso.',
      data: {
        treino,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function atualizarStatusTreinoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      treinoIdParamsSchema.safeParse(
        request.params,
      )

    if (!params.success) {
      throw erroValidacao(
        'O identificador do treino é inválido.',
        params.error,
      )
    }

    const body =
      atualizarStatusTreinoSchema.safeParse(
        request.body,
      )

    if (!body.success) {
      throw erroValidacao(
        'O status do treino é inválido.',
        body.error,
      )
    }

    const treino =
      await atualizarStatusTreino(
        obterAcademiaId(request),
        params.data.treinoId,
        body.data,
      )

    response.status(200).json({
      message:
        'Status do treino atualizado com sucesso.',
      data: {
        treino,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function iniciarExecucaoTreinoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      treinoIdParamsSchema.safeParse(
        request.params,
      )

    if (!params.success) {
      throw erroValidacao(
        'O identificador do treino é inválido.',
        params.error,
      )
    }

    const execucao =
      await iniciarExecucaoTreino(
        obterAcademiaId(request),
        obterMembroId(request),
        params.data.treinoId,
      )

    response.status(201).json({
      message:
        'Treino iniciado com sucesso.',
      data: {
        execucao,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function buscarExecucaoEmAndamentoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const execucao = await buscarExecucaoEmAndamento(
      obterAcademiaId(request),
      obterMembroId(request),
    )

    response.status(200).json({
      message: execucao
        ? 'Execução em andamento encontrada.'
        : 'Nenhuma execução em andamento.',
      data: {
        execucao,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function atualizarProgressoExecucaoTreinoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = execucaoIdParamsSchema.safeParse(request.params)

    if (!params.success) {
      throw erroValidacao(
        'O identificador da execução é inválido.',
        params.error,
      )
    }

    const body = atualizarProgressoExecucaoSchema.safeParse(
      request.body,
    )

    if (!body.success) {
      throw erroValidacao(
        'Os dados de progresso são inválidos.',
        body.error,
      )
    }

    const execucao = await atualizarProgressoExecucaoTreino(
      obterAcademiaId(request),
      obterMembroId(request),
      params.data.execucaoId,
      body.data,
    )

    response.status(200).json({
      message: 'Progresso do treino salvo com sucesso.',
      data: {
        execucao,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function cancelarExecucaoTreinoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params = execucaoIdParamsSchema.safeParse(request.params)

    if (!params.success) {
      throw erroValidacao(
        'O identificador da execução é inválido.',
        params.error,
      )
    }

    const body = cancelarExecucaoSchema.safeParse(
      request.body ?? {},
    )

    if (!body.success) {
      throw erroValidacao(
        'Os dados de cancelamento são inválidos.',
        body.error,
      )
    }

    const execucao = await cancelarExecucaoTreino(
      obterAcademiaId(request),
      obterMembroId(request),
      params.data.execucaoId,
      body.data,
    )

    response.status(200).json({
      message: 'Execução cancelada com sucesso.',
      data: {
        execucao,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function finalizarExecucaoTreinoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const params =
      execucaoIdParamsSchema.safeParse(
        request.params,
      )

    if (!params.success) {
      throw erroValidacao(
        'O identificador da execução é inválido.',
        params.error,
      )
    }

    const body =
      finalizarExecucaoSchema.safeParse(
        request.body,
      )

    if (!body.success) {
      throw erroValidacao(
        'Os dados da execução são inválidos.',
        body.error,
      )
    }

    const execucao =
      await finalizarExecucaoTreino(
        obterAcademiaId(request),
        obterMembroId(request),
        params.data.execucaoId,
        body.data,
      )

    response.status(200).json({
      message:
        'Treino finalizado com sucesso.',
      data: {
        execucao,
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function listarMeuHistoricoTreinosController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const execucoes =
      await listarMeuHistoricoTreinos(
        obterAcademiaId(request),
        obterMembroId(request),
      )

    response.status(200).json({
      message:
        'Histórico de treinos encontrado com sucesso.',
      data: {
        execucoes,
      },
    })
  } catch (erro) {
    next(erro)
  }
}