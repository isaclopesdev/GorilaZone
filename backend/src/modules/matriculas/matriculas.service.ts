import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'

import type {
  AtualizarMatriculaInput,
  AtualizarStatusMatriculaInput,
  CriarMatriculaInput,
  ListarMatriculasQuery,
} from './matriculas.schema.js'

const matriculaSelect = {
  id: true,
  status: true,
  valorCentavos: true,
  periodicidade: true,
  inicioEm: true,
  proximaCobrancaEm: true,
  observacoes: true,
  trancadaEm: true,
  canceladaEm: true,
  encerradaEm: true,
  criadoEm: true,
  atualizadoEm: true,

  aluno: {
    select: {
      id: true,
      matricula: true,
      status: true,

      membro: {
        select: {
          id: true,

          usuario: {
            select: {
              id: true,
              nome: true,
              email: true,
            },
          },
        },
      },
    },
  },

  plano: {
    select: {
      id: true,
      nome: true,
      descricao: true,
      valorCentavos: true,
      periodicidade: true,
      status: true,
    },
  },

  criadaPorMembro: {
    select: {
      id: true,
      papel: true,

      usuario: {
        select: {
          id: true,
          nome: true,
        },
      },
    },
  },
} as const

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
    erro as {
      code?: unknown
    }
  ).code === codigo
}

function inicioHoje(): Date {
  const agora = new Date()

  return new Date(
    Date.UTC(
      agora.getUTCFullYear(),
      agora.getUTCMonth(),
      agora.getUTCDate(),
    ),
  )
}

function adicionarMeses(
  data: Date,
  quantidadeMeses: number,
): Date {
  const ano = data.getUTCFullYear()
  const mes =
    data.getUTCMonth() +
    quantidadeMeses
  const dia = data.getUTCDate()

  const primeiroDiaMesDestino =
    new Date(
      Date.UTC(
        ano,
        mes,
        1,
      ),
    )

  const ultimoDiaMesDestino =
    new Date(
      Date.UTC(
        primeiroDiaMesDestino
          .getUTCFullYear(),
        primeiroDiaMesDestino
          .getUTCMonth() + 1,
        0,
      ),
    ).getUTCDate()

  return new Date(
    Date.UTC(
      primeiroDiaMesDestino
        .getUTCFullYear(),
      primeiroDiaMesDestino
        .getUTCMonth(),
      Math.min(
        dia,
        ultimoDiaMesDestino,
      ),
    ),
  )
}

function calcularProximaCobranca(
  inicioEm: Date,
  periodicidade:
    | 'MENSAL'
    | 'TRIMESTRAL'
    | 'SEMESTRAL'
    | 'ANUAL',
): Date {
  switch (periodicidade) {
    case 'MENSAL':
      return adicionarMeses(
        inicioEm,
        1,
      )

    case 'TRIMESTRAL':
      return adicionarMeses(
        inicioEm,
        3,
      )

    case 'SEMESTRAL':
      return adicionarMeses(
        inicioEm,
        6,
      )

    case 'ANUAL':
      return adicionarMeses(
        inicioEm,
        12,
      )
  }
}

async function executarComTratamentoMatriculaDuplicada<T>(
  operacao: () => Promise<T>,
): Promise<T> {
  try {
    return await operacao()
  } catch (erro) {
    const codigo =
      typeof erro === 'object' &&
      erro !== null &&
      'code' in erro
        ? (erro as { code?: unknown }).code
        : undefined

    if (codigo === 'P2002') {
      throw new AppError(
        'O aluno já possui uma matrícula ativa ou trancada.',
        409,
        'ALUNO_JA_POSSUI_MATRICULA_ATUAL',
      )
    }

    throw erro
  }
}

export async function criarMatricula(
  academiaId: string,
  criadaPorMembroId: string,
  dados: CriarMatriculaInput,
) {
  return executarComTratamentoMatriculaDuplicada(() =>
    prisma.$transaction(
    async (transacao) => {
      const [
        membroResponsavel,
        aluno,
        plano,
        matriculaAtual,
      ] = await Promise.all([
        transacao.membroAcademia.findFirst({
          where: {
            id: criadaPorMembroId,
            academiaId,
            status: 'ATIVO',
          },

          select: {
            id: true,
          },
        }),

        transacao.aluno.findFirst({
          where: {
            id: dados.alunoId,
            academiaId,
          },

          select: {
            id: true,
            status: true,

            membro: {
              select: {
                id: true,
                status: true,
                entrouEm: true,
                usuario: {
                  select: {
                    status: true,
                    senhaHash: true,
                  },
                },
              },
            },
          },
        }),

        transacao.plano.findFirst({
          where: {
            id: dados.planoId,
            academiaId,
          },

          select: {
            id: true,
            status: true,
            valorCentavos: true,
            periodicidade: true,
          },
        }),

        transacao.matricula.findFirst({
          where: {
            academiaId,
            alunoId: dados.alunoId,

            status: {
              in: [
                'ATIVA',
                'TRANCADA',
              ],
            },
          },

          select: {
            id: true,
            status: true,
          },
        }),
      ])

      if (!membroResponsavel) {
        throw new AppError(
          'O responsável pela matrícula não possui vínculo ativo com a academia.',
          403,
          'RESPONSAVEL_MATRICULA_INVALIDO',
        )
      }

      if (!aluno) {
        throw new AppError(
          'Aluno não encontrado.',
          404,
          'ALUNO_NAO_ENCONTRADO',
        )
      }

      if (aluno.membro.status === 'BLOQUEADO') {
        throw new AppError(
          'O acesso deste aluno está bloqueado e não permite uma nova matrícula.',
          409,
          'ALUNO_NAO_DISPONIVEL',
        )
      }

      if (
        aluno.membro.usuario.status === 'BLOQUEADO' ||
        aluno.membro.usuario.status === 'DESATIVADO'
      ) {
        throw new AppError(
          'A conta associada a este aluno não está disponível.',
          409,
          'USUARIO_NAO_DISPONIVEL',
        )
      }

      if (!plano) {
        throw new AppError(
          'Plano não encontrado.',
          404,
          'PLANO_NAO_ENCONTRADO',
        )
      }

      if (plano.status !== 'ATIVO') {
        throw new AppError(
          'Este plano está inativo e não pode receber novas matrículas.',
          409,
          'PLANO_INATIVO',
        )
      }

      if (matriculaAtual) {
        throw new AppError(
          'O aluno já possui uma matrícula ativa ou trancada.',
          409,
          'ALUNO_JA_POSSUI_MATRICULA_ATUAL',
        )
      }

      const inicioEm =
        dados.inicioEm ??
        inicioHoje()

      const proximaCobrancaEm =
        calcularProximaCobranca(
          inicioEm,
          plano.periodicidade,
        )

      await transacao.aluno.update({
        where: {
          id: aluno.id,
        },

        data: {
          status: 'ATIVO',
          canceladoEm: null,
        },
      })

      if (aluno.membro.status === 'INATIVO') {
        const contaPodeAcessar =
          aluno.membro.usuario.status === 'ATIVO' &&
          Boolean(aluno.membro.usuario.senhaHash)

        await transacao.membroAcademia.update({
          where: {
            id: aluno.membro.id,
          },
          data: {
            status: contaPodeAcessar ? 'ATIVO' : 'CONVIDADO',
            desativadoEm: null,
            ...(contaPodeAcessar && !aluno.membro.entrouEm
              ? {
                  entrouEm: new Date(),
                }
              : {}),
          },
        })
      }

      return transacao.matricula.create({
        data: {
          academiaId,
          alunoId: aluno.id,
          planoId: plano.id,
          criadaPorMembroId,
          status: 'ATIVA',
          valorCentavos:
            plano.valorCentavos,
          periodicidade:
            plano.periodicidade,
          inicioEm,
          proximaCobrancaEm,
          observacoes:
            dados.observacoes?.trim() ||
            null,
        },

        select: matriculaSelect,
      })
    },
  ))
}

export async function listarMatriculas(
  academiaId: string,
  filtros: ListarMatriculasQuery,
) {
  const deslocamento =
    (filtros.pagina - 1) *
    filtros.limite

  const where = {
    academiaId,

    ...(filtros.status
      ? {
          status: filtros.status,
        }
      : {}),

    ...(filtros.planoId
      ? {
          planoId: filtros.planoId,
        }
      : {}),

    ...(filtros.alunoId
      ? {
          alunoId: filtros.alunoId,
        }
      : {}),

    ...(filtros.busca
      ? {
          OR: [
            {
              aluno: {
                matricula: {
                  contains:
                    filtros.busca,
                  mode:
                    'insensitive' as const,
                },
              },
            },

            {
              aluno: {
                membro: {
                  usuario: {
                    nome: {
                      contains:
                        filtros.busca,
                      mode:
                        'insensitive' as const,
                    },
                  },
                },
              },
            },

            {
              aluno: {
                membro: {
                  usuario: {
                    email: {
                      contains:
                        filtros.busca,
                      mode:
                        'insensitive' as const,
                    },
                  },
                },
              },
            },

            {
              plano: {
                nome: {
                  contains:
                    filtros.busca,
                  mode:
                    'insensitive' as const,
                },
              },
            },
          ],
        }
      : {}),
  }

  const [total, matriculas] =
    await prisma.$transaction([
      prisma.matricula.count({
        where,
      }),

      prisma.matricula.findMany({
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

        select: matriculaSelect,
      }),
    ])

  return {
    matriculas,

    paginacao: {
      pagina: filtros.pagina,
      limite: filtros.limite,
      total,
      totalPaginas:
        Math.ceil(
          total /
            filtros.limite,
        ),
    },
  }
}

export async function buscarMatriculaPorId(
  academiaId: string,
  matriculaId: string,
) {
  const matricula =
    await prisma.matricula.findFirst({
      where: {
        id: matriculaId,
        academiaId,
      },

      select: matriculaSelect,
    })

  if (!matricula) {
    throw new AppError(
      'Matrícula não encontrada.',
      404,
      'MATRICULA_NAO_ENCONTRADA',
    )
  }

  return matricula
}

export async function buscarMinhaMatricula(
  academiaId: string,
  membroId: string,
) {
  const aluno =
    await prisma.aluno.findFirst({
      where: {
        academiaId,
        membroId,
      },

      select: {
        id: true,
      },
    })

  if (!aluno) {
    throw new AppError(
      'Perfil de aluno não encontrado.',
      404,
      'ALUNO_NAO_ENCONTRADO',
    )
  }

  return prisma.matricula.findFirst({
    where: {
      academiaId,
      alunoId: aluno.id,
    },

    orderBy: [
      {
        criadoEm: 'desc',
      },
      {
        id: 'desc',
      },
    ],

    select: matriculaSelect,
  })
}

export async function atualizarMatricula(
  academiaId: string,
  matriculaId: string,
  dados: AtualizarMatriculaInput,
) {
  await buscarMatriculaPorId(
    academiaId,
    matriculaId,
  )

  try {
    return await prisma.matricula.update({
      where: {
        id: matriculaId,
        academiaId,
      },

      data: {
        ...(dados.observacoes !==
        undefined
          ? {
              observacoes:
                dados.observacoes
                  ?.trim() ||
                null,
            }
          : {}),
      },

      select: matriculaSelect,
    })
  } catch (erro) {
    if (
      possuiCodigoPrisma(
        erro,
        'P2025',
      )
    ) {
      throw new AppError(
        'Matrícula não encontrada.',
        404,
        'MATRICULA_NAO_ENCONTRADA',
      )
    }

    throw erro
  }
}

export async function atualizarStatusMatricula(
  academiaId: string,
  matriculaId: string,
  dados: AtualizarStatusMatriculaInput,
) {
  return executarComTratamentoMatriculaDuplicada(() =>
    prisma.$transaction(
    async (transacao) => {
      const matricula =
        await transacao.matricula.findFirst({
          where: {
            id: matriculaId,
            academiaId,
          },
          select: {
            id: true,
            alunoId: true,
            status: true,
            aluno: {
              select: {
                membro: {
                  select: {
                    id: true,
                    status: true,
                    entrouEm: true,
                    desativadoEm: true,
                    usuario: {
                      select: {
                        status: true,
                        senhaHash: true,
                      },
                    },
                  },
                },
              },
            },
          },
        })

      if (!matricula) {
        throw new AppError(
          'Matrícula não encontrada.',
          404,
          'MATRICULA_NAO_ENCONTRADA',
        )
      }

      if (matricula.status === dados.status) {
        return transacao.matricula.findUniqueOrThrow({
          where: {
            id: matricula.id,
          },
          select: matriculaSelect,
        })
      }

      if (
        matricula.status === 'CANCELADA' ||
        matricula.status === 'ENCERRADA'
      ) {
        throw new AppError(
          'Uma matrícula cancelada ou encerrada não pode ter seu status alterado.',
          409,
          'MATRICULA_FINALIZADA',
        )
      }

      const agora = new Date()

      await transacao.matricula.update({
        where: {
          id: matricula.id,
        },
        data: {
          status: dados.status,
          trancadaEm:
            dados.status === 'TRANCADA'
              ? agora
              : null,
          canceladaEm:
            dados.status === 'CANCELADA'
              ? agora
              : null,
          encerradaEm:
            dados.status === 'ENCERRADA'
              ? agora
              : null,
        },
      })

      const matriculasAtuais =
        await transacao.matricula.findMany({
          where: {
            academiaId,
            alunoId: matricula.alunoId,
            status: {
              in: ['ATIVA', 'TRANCADA'],
            },
          },
          select: {
            status: true,
          },
        })

      const statusAluno =
        matriculasAtuais.some((item) => item.status === 'ATIVA')
          ? 'ATIVO'
          : matriculasAtuais.some((item) => item.status === 'TRANCADA')
            ? 'TRANCADO'
            : 'CANCELADO'

      await transacao.aluno.update({
        where: {
          id: matricula.alunoId,
        },
        data: {
          status: statusAluno,
          canceladoEm: statusAluno === 'CANCELADO' ? agora : null,
        },
      })

      const membro = matricula.aluno.membro

      if (
        statusAluno === 'CANCELADO' &&
        membro.status !== 'BLOQUEADO'
      ) {
        await transacao.membroAcademia.update({
          where: {
            id: membro.id,
          },
          data: {
            status: 'INATIVO',
            desativadoEm: membro.desativadoEm ?? agora,
          },
        })
      } else if (
        statusAluno === 'ATIVO' &&
        membro.status === 'INATIVO'
      ) {
        const contaPodeAcessar =
          membro.usuario.status === 'ATIVO' &&
          Boolean(membro.usuario.senhaHash)

        await transacao.membroAcademia.update({
          where: {
            id: membro.id,
          },
          data: {
            status: contaPodeAcessar ? 'ATIVO' : 'CONVIDADO',
            desativadoEm: null,
            ...(contaPodeAcessar && !membro.entrouEm
              ? {
                  entrouEm: agora,
                }
              : {}),
          },
        })
      }

      if (statusAluno !== 'ATIVO') {
        await transacao.execucaoTreino.updateMany({
          where: {
            academiaId,
            alunoId: matricula.alunoId,
            status: 'EM_ANDAMENTO',
          },
          data: {
            status: 'CANCELADO',
            canceladoEm: agora,
            motivoCancelamento:
              statusAluno === 'TRANCADO'
                ? 'Execução encerrada porque a matrícula do aluno foi trancada.'
                : 'Execução encerrada porque o aluno não possui matrícula ativa.',
          },
        })
      }

      return transacao.matricula.findUniqueOrThrow({
        where: {
          id: matricula.id,
        },
        select: matriculaSelect,
      })
    },
  ))
}
