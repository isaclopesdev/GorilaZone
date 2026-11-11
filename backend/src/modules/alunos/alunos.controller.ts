import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../../lib/app-error.js'

import {
  ativarContaAlunoSchema,
  alunoIdParamsSchema,
  atualizarDadosAlunoSchema,
  atualizarMeuPerfilSchema,
  atualizarStatusAlunoSchema,
  criarAlunoSchema,
  listarAlunosQuerySchema,
} from './alunos.schema.js'

import {
  ativarContaAluno,
  atualizarDadosAluno,
  atualizarMeuPerfilAluno,
  atualizarStatusAluno,
  buscarAlunoPorId,
  buscarMeuPerfilAluno,
  criarAluno,
  criarCodigoAtivacaoAluno,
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


function obterMembroId(request: Request): string {
  const membroId = request.autenticacao?.membroId

  if (!membroId) {
    throw new AppError(
      'O vínculo autenticado não está disponível.',
      401,
      'CONTEXTO_MEMBRO_AUSENTE',
    )
  }

  return membroId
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

export async function buscarAlunoPorIdController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const resultadoValidacao =
      alunoIdParamsSchema.safeParse(request.params)

    if (!resultadoValidacao.success) {
      const detalhes = resultadoValidacao.error.issues.map(
        (erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        }),
      )

      throw new AppError(
        'O identificador do aluno é inválido.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const academiaId = obterAcademiaId(request)

    const aluno = await buscarAlunoPorId(
      academiaId,
      resultadoValidacao.data.alunoId,
    )

    const { membro, ...dadosAluno } = aluno

    response.status(200).json({
      message: 'Aluno encontrado com sucesso.',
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

export async function atualizarMeuPerfilAlunoController(request: Request, response: Response) {
  const dados = atualizarMeuPerfilSchema.parse(request.body)
  const { academiaId, membroId, usuarioId } = request.autenticacao!
  const { membro, ...aluno } = await atualizarMeuPerfilAluno(academiaId, membroId, usuarioId, dados)
  response.status(200).json({
    message: 'Perfil atualizado.',
    data: { aluno: { ...aluno, usuario: membro.usuario, acesso: { membroId: membro.id, status: membro.status } } },
  })
}

export async function buscarMeuPerfilAlunoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const aluno = await buscarMeuPerfilAluno(
      obterAcademiaId(request),
      obterMembroId(request),
    )

    const { membro, ...dadosAluno } = aluno

    response.status(200).json({
      message: 'Perfil do aluno encontrado com sucesso.',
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

export async function criarCodigoAtivacaoAlunoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidacao =
      alunoIdParamsSchema.safeParse(request.params)

    if (!paramsValidacao.success) {
      throw new AppError(
        'O identificador do aluno é inválido.',
        422,
        'VALIDATION_ERROR',
        paramsValidacao.error.issues.map((erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        })),
      )
    }

    const ativacao = await criarCodigoAtivacaoAluno(
      obterAcademiaId(request),
      paramsValidacao.data.alunoId,
      obterMembroId(request),
    )

    response.status(201).json({
      message: 'Código de ativação gerado com sucesso.',
      data: {
        ativacao,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function ativarContaAlunoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const validacao =
      ativarContaAlunoSchema.safeParse(request.body)

    if (!validacao.success) {
      throw new AppError(
        'Os dados de ativação são inválidos.',
        422,
        'VALIDATION_ERROR',
        validacao.error.issues.map((erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        })),
      )
    }

    const resultado = await ativarContaAluno(validacao.data)

    response.status(200).json({
      message: 'Conta do aluno ativada com sucesso.',
      data: resultado,
    })
  } catch (error) {
    next(error)
  }
}

export async function atualizarStatusAlunoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidacao =
      alunoIdParamsSchema.safeParse(request.params)

    if (!paramsValidacao.success) {
      const detalhes = paramsValidacao.error.issues.map(
        (erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        }),
      )

      throw new AppError(
        'O identificador do aluno é inválido.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const bodyValidacao =
      atualizarStatusAlunoSchema.safeParse(request.body)

    if (!bodyValidacao.success) {
      const detalhes = bodyValidacao.error.issues.map(
        (erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        }),
      )

      throw new AppError(
        'Os dados de alteração de status são inválidos.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const academiaId = obterAcademiaId(request)

    const aluno = await atualizarStatusAluno(
      academiaId,
      paramsValidacao.data.alunoId,
      bodyValidacao.data,
    )

    const { membro, ...dadosAluno } = aluno

    response.status(200).json({
      message: 'Status do aluno atualizado com sucesso.',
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

export async function atualizarDadosAlunoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramsValidacao =
      alunoIdParamsSchema.safeParse(request.params)

    if (!paramsValidacao.success) {
      const detalhes = paramsValidacao.error.issues.map(
        (erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        }),
      )

      throw new AppError(
        'O identificador do aluno é inválido.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const bodyValidacao =
      atualizarDadosAlunoSchema.safeParse(request.body)

    if (!bodyValidacao.success) {
      const detalhes = bodyValidacao.error.issues.map(
        (erro) => ({
          campo: erro.path.join('.'),
          mensagem: erro.message,
        }),
      )

      throw new AppError(
        'Os dados de edição do aluno são inválidos.',
        422,
        'VALIDATION_ERROR',
        detalhes,
      )
    }

    const academiaId = obterAcademiaId(request)

    const aluno = await atualizarDadosAluno(
      academiaId,
      paramsValidacao.data.alunoId,
      bodyValidacao.data,
    )

    const { membro, ...dadosAluno } = aluno

    response.status(200).json({
      message: 'Dados do aluno atualizados com sucesso.',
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