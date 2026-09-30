import { randomBytes } from 'node:crypto'

import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'

import type {
  AtualizarDadosAlunoInput,
  AtualizarStatusAlunoInput,
  CriarAlunoInput,
  ListarAlunosQuery,
} from './alunos.schema.js'

const alunoDetalhadoSelect = {
  id: true,
  matricula: true,
  status: true,
  cpf: true,
  telefone: true,
  dataNascimento: true,
  matriculadoEm: true,
  canceladoEm: true,
  criadoEm: true,
  atualizadoEm: true,
  membro: {
    select: {
      id: true,
      status: true,
      usuario: {
        select: {
          id: true,
          nome: true,
          email: true,
          status: true,
        },
      },
    },
  },
} as const

const alunoListagemSelect = {
  id: true,
  matricula: true,
  status: true,
  telefone: true,
  dataNascimento: true,
  matriculadoEm: true,
  criadoEm: true,
  membro: {
    select: {
      id: true,
      status: true,
      usuario: {
        select: {
          id: true,
          nome: true,
          email: true,
        },
      },
    },
  },
} as const

function gerarMatricula(): string {
  const codigo = randomBytes(4)
    .toString('hex')
    .toUpperCase()

  return `GZ-${codigo}`
}

function possuiCodigoPrisma(
  erro: unknown,
  codigo: string,
): boolean {
  if (
    typeof erro !== 'object' ||
    erro === null ||
    !('code' in erro)
  ) {
    return false
  }

  return (
    (erro as { code?: unknown }).code === codigo
  )
}

export async function criarAluno(
  academiaId: string,
  dados: CriarAlunoInput,
) {
  const matricula = dados.matricula ?? gerarMatricula()

  try {
    return await prisma.$transaction(
      async (transacao) => {
        const matriculaExistente =
          await transacao.aluno.findUnique({
            where: {
              academiaId_matricula: {
                academiaId,
                matricula,
              },
            },
            select: {
              id: true,
            },
          })

        if (matriculaExistente) {
          throw new AppError(
            'Esta matrícula já está sendo utilizada na academia.',
            409,
            'MATRICULA_JA_CADASTRADA',
          )
        }

        if (dados.cpf) {
          const cpfExistente =
            await transacao.aluno.findFirst({
              where: {
                academiaId,
                cpf: dados.cpf,
              },
              select: {
                id: true,
              },
            })

          if (cpfExistente) {
            throw new AppError(
              'Já existe um aluno com este CPF na academia.',
              409,
              'CPF_JA_CADASTRADO',
            )
          }
        }

        let usuario =
          await transacao.usuario.findUnique({
            where: {
              email: dados.email,
            },
            select: {
              id: true,
              status: true,
            },
          })

        if (
          usuario?.status === 'BLOQUEADO' ||
          usuario?.status === 'DESATIVADO'
        ) {
          throw new AppError(
            'O usuário associado a este e-mail não pode ser vinculado.',
            409,
            'USUARIO_NAO_DISPONIVEL',
          )
        }

        if (!usuario) {
          usuario = await transacao.usuario.create({
            data: {
              nome: dados.nome,
              email: dados.email,
              status: 'PENDENTE',
            },
            select: {
              id: true,
              status: true,
            },
          })
        }

        const vinculoExistente =
          await transacao.membroAcademia.findUnique({
            where: {
              academiaId_usuarioId: {
                academiaId,
                usuarioId: usuario.id,
              },
            },
            select: {
              id: true,
            },
          })

        if (vinculoExistente) {
          throw new AppError(
            'Este usuário já possui vínculo com a academia.',
            409,
            'USUARIO_JA_VINCULADO',
          )
        }

        const membro =
          await transacao.membroAcademia.create({
            data: {
              academiaId,
              usuarioId: usuario.id,
              papel: 'ALUNO',
              status: 'CONVIDADO',
            },
            select: {
              id: true,
            },
          })

        return transacao.aluno.create({
          data: {
            academiaId,
            membroId: membro.id,
            matricula,
            status: 'ATIVO',
            cpf: dados.cpf,
            telefone: dados.telefone,
            dataNascimento: dados.dataNascimento,
          },
          select: alunoDetalhadoSelect,
        })
      },
    )
  } catch (erro) {
    if (erro instanceof AppError) {
      throw erro
    }

    if (possuiCodigoPrisma(erro, 'P2002')) {
      throw new AppError(
        'Já existe um cadastro utilizando estes dados.',
        409,
        'CADASTRO_DUPLICADO',
      )
    }

    throw erro
  }
}

export async function listarAlunos(
  academiaId: string,
  filtros: ListarAlunosQuery,
) {
  const deslocamento =
    (filtros.pagina - 1) * filtros.limite

  const where = {
    academiaId,

    ...(filtros.status
      ? {
          status: filtros.status,
        }
      : {}),

    ...(filtros.busca
      ? {
          OR: [
            {
              matricula: {
                contains: filtros.busca,
                mode: 'insensitive' as const,
              },
            },
            {
              membro: {
                usuario: {
                  nome: {
                    contains: filtros.busca,
                    mode: 'insensitive' as const,
                  },
                },
              },
            },
            {
              membro: {
                usuario: {
                  email: {
                    contains: filtros.busca,
                    mode: 'insensitive' as const,
                  },
                },
              },
            },
          ],
        }
      : {}),
  }

  const [total, alunos] = await prisma.$transaction([
    prisma.aluno.count({
      where,
    }),

    prisma.aluno.findMany({
      where,
      skip: deslocamento,
      take: filtros.limite,
      orderBy: [
        {
          criadoEm: 'desc',
        },
        {
          id: 'desc',
        },
      ],
      select: alunoListagemSelect,
    }),
  ])

  return {
    alunos,
    paginacao: {
      pagina: filtros.pagina,
      limite: filtros.limite,
      total,
      totalPaginas: Math.ceil(total / filtros.limite),
    },
  }
}

export async function buscarAlunoPorId(
  academiaId: string,
  alunoId: string,
) {
  const aluno = await prisma.aluno.findFirst({
    where: {
      id: alunoId,
      academiaId,
    },
    select: alunoDetalhadoSelect,
  })

  if (!aluno) {
    throw new AppError(
      'Aluno não encontrado.',
      404,
      'ALUNO_NAO_ENCONTRADO',
    )
  }

  return aluno
}

export async function atualizarStatusAluno(
  academiaId: string,
  alunoId: string,
  dados: AtualizarStatusAlunoInput,
) {
  try {
    return await prisma.$transaction(async (transacao) => {
      const aluno = await transacao.aluno.findFirst({
        where: {
          id: alunoId,
          academiaId,
        },
        select: {
          id: true,
          canceladoEm: true,
        },
      })

      if (!aluno) {
        throw new AppError(
          'Aluno não encontrado.',
          404,
          'ALUNO_NAO_ENCONTRADO',
        )
      }

      return transacao.aluno.update({
        where: {
          id: alunoId,
          academiaId,
        },
        data: {
          status: dados.status,
          canceladoEm:
            dados.status === 'CANCELADO'
              ? aluno.canceladoEm ?? new Date()
              : null,
        },
        select: alunoDetalhadoSelect,
      })
    })
  } catch (erro) {
    if (possuiCodigoPrisma(erro, 'P2025')) {
      throw new AppError(
        'Aluno não encontrado.',
        404,
        'ALUNO_NAO_ENCONTRADO',
      )
    }

    throw erro
  }
}

export async function atualizarDadosAluno(
  academiaId: string,
  alunoId: string,
  dados: AtualizarDadosAlunoInput,
) {
  try {
    return await prisma.aluno.update({
      where: {
        id: alunoId,
        academiaId,
      },
      data: {
        ...(dados.cpf !== undefined
          ? { cpf: dados.cpf }
          : {}),

        ...(dados.telefone !== undefined
          ? { telefone: dados.telefone }
          : {}),

        ...(dados.dataNascimento !== undefined
          ? { dataNascimento: dados.dataNascimento }
          : {}),
      },
      select: alunoDetalhadoSelect,
    })
  } catch (erro) {
    if (possuiCodigoPrisma(erro, 'P2025')) {
      throw new AppError(
        'Aluno não encontrado.',
        404,
        'ALUNO_NAO_ENCONTRADO',
      )
    }

    if (possuiCodigoPrisma(erro, 'P2002')) {
      throw new AppError(
        'Já existe um aluno com este CPF na academia.',
        409,
        'CPF_JA_CADASTRADO',
      )
    }

    throw erro
  }
}