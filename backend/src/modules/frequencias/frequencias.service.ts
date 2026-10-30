import {
  gerarCheckinToken,
  verificarCheckinToken,
} from '../../lib/checkin-token.js'

import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'

import type {
  ListarFrequenciasQuery,
  RegistrarManualInput,
  RegistrarQrInput,
} from './frequencias.schema.js'

const frequenciaSelect = {
  id: true,
  tipo: true,
  entradaEm: true,
  observacoes: true,
  criadoEm: true,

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

  registradoPorMembro: {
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

function adicionarUmDia(
  data: Date,
): Date {
  const resultado =
    new Date(data)

  resultado.setUTCDate(
    resultado.getUTCDate() + 1,
  )

  return resultado
}

async function verificarAlunoDisponivel(
  transacao: Parameters<
    Parameters<
      typeof prisma.$transaction
    >[0]
  >[0],
  academiaId: string,
  alunoId: string,
) {
  const aluno =
    await transacao.aluno.findFirst({
      where: {
        id:
          alunoId,
        academiaId,
      },

      select: {
        id: true,
        status: true,


        membro: {
          select: {
            id: true,
            status: true,
          },
        },

        vinculosPlanos: {
          where: {
            status:
              'ATIVA',
          },

          take: 1,

          select: {
            id: true,
          },
        },
      },
    })

  if (!aluno) {
    throw new AppError(
      'Aluno não encontrado.',
      404,
      'ALUNO_NAO_ENCONTRADO',
    )
  }

  if (
    aluno.status !==
    'ATIVO'
  ) {
    throw new AppError(
      'O aluno não está ativo.',
      409,
      'ALUNO_INATIVO',
    )
  }

  if (aluno.membro.status !== 'ATIVO') {
    throw new AppError(
      'O vínculo do aluno com a academia não está ativo.',
      409,
      'VINCULO_ALUNO_INATIVO',
    )
  }

  if (
    aluno.vinculosPlanos.length ===
    0
  ) {
    throw new AppError(
      'O aluno não possui matrícula ativa.',
      409,
      'MATRICULA_ATIVA_NAO_ENCONTRADA',
    )
  }

  return aluno
}

async function registrarEntrada(
  academiaId: string,
  registradoPorMembroId: string,
  alunoId: string,
  tipo:
    | 'QR'
    | 'MANUAL',
  observacoes?: string,
) {
  return prisma.$transaction(
    async (transacao) => {
      const responsavel =
        await transacao.membroAcademia.findFirst({
          where: {
            id:
              registradoPorMembroId,
            academiaId,
            status:
              'ATIVO',
          },

          select: {
            id: true,
          },
        })

      if (!responsavel) {
        throw new AppError(
          'O responsável pelo registro não possui vínculo ativo com a academia.',
          403,
          'RESPONSAVEL_FREQUENCIA_INVALIDO',
        )
      }

      // Bloqueia a linha do aluno até o fim da transação.
      // Assim, dois check-ins simultâneos do mesmo aluno não passam
      // juntos pela consulta de duplicidade.
      const alunoReservado =
        await transacao.aluno.updateMany({
          where: {
            id: alunoId,
            academiaId,
            status: 'ATIVO',
          },
          data: {
            atualizadoEm: new Date(),
          },
        })

      if (alunoReservado.count !== 1) {
        throw new AppError(
          'O aluno não está ativo.',
          409,
          'ALUNO_INATIVO',
        )
      }

      await verificarAlunoDisponivel(
        transacao,
        academiaId,
        alunoId,
      )

      const cincoMinutosAtras =
        new Date(
          Date.now() -
            5 *
              60 *
              1000,
        )

      const entradaRecente =
        await transacao.frequencia.findFirst({
          where: {
            academiaId,
            alunoId,

            entradaEm: {
              gte:
                cincoMinutosAtras,
            },
          },

          select: {
            id: true,
            entradaEm: true,
          },
        })

      if (entradaRecente) {
        throw new AppError(
          'Este aluno já possui uma entrada registrada recentemente.',
          409,
          'FREQUENCIA_RECENTE',
        )
      }

      return transacao.frequencia.create({
        data: {
          academiaId,
          alunoId,
          registradoPorMembroId,
          tipo,

          observacoes:
            observacoes ??
            null,
        },

        select:
          frequenciaSelect,
      })
    },
  )
}

export async function gerarMeuQr(
  academiaId: string,
  membroId: string,
) {
  const aluno =
    await prisma.aluno.findFirst({
      where: {
        academiaId,
        membroId,
        status:
          'ATIVO',
      },

      select: {
        id: true,
        membroId: true,

        vinculosPlanos: {
          where: {
            status:
              'ATIVA',
          },

          take: 1,

          select: {
            id: true,
          },
        },
      },
    })

  if (!aluno) {
    throw new AppError(
      'Perfil de aluno ativo não encontrado.',
      404,
      'ALUNO_NAO_ENCONTRADO',
    )
  }

  if (
    aluno.vinculosPlanos.length ===
    0
  ) {
    throw new AppError(
      'O aluno não possui matrícula ativa.',
      409,
      'MATRICULA_ATIVA_NAO_ENCONTRADA',
    )
  }

  return gerarCheckinToken({
    academiaId,
    alunoId:
      aluno.id,
    membroId:
      aluno.membroId,
  })
}

export async function registrarManual(
  academiaId: string,
  registradoPorMembroId: string,
  dados: RegistrarManualInput,
) {
  return registrarEntrada(
    academiaId,
    registradoPorMembroId,
    dados.alunoId,
    'MANUAL',
    dados.observacoes,
  )
}

export async function registrarQr(
  academiaId: string,
  registradoPorMembroId: string,
  dados: RegistrarQrInput,
) {
  const token =
    verificarCheckinToken(
      dados.token,
    )

  if (
    token.academiaId !==
    academiaId
  ) {
    throw new AppError(
      'Este QR Code pertence a outra academia.',
      403,
      'QR_OUTRA_ACADEMIA',
    )
  }

  const aluno =
    await prisma.aluno.findFirst({
      where: {
        id:
          token.alunoId,

        academiaId,

        membroId:
          token.membroId,

        membro: {
          status:
            'ATIVO',
        },
      },

      select: {
        id: true,
      },
    })

  if (!aluno) {
    throw new AppError(
      'O QR Code não corresponde a um aluno ativo.',
      403,
      'QR_ALUNO_INVALIDO',
    )
  }

  return registrarEntrada(
    academiaId,
    registradoPorMembroId,
    aluno.id,
    'QR',
    dados.observacoes,
  )
}

export async function listarFrequencias(
  academiaId: string,
  filtros: ListarFrequenciasQuery,
) {
  const deslocamento =
    (filtros.pagina - 1) *
    filtros.limite

  const where = {
    academiaId,

    ...(filtros.alunoId
      ? {
          alunoId:
            filtros.alunoId,
        }
      : {}),

    ...(filtros.tipo
      ? {
          tipo:
            filtros.tipo,
        }
      : {}),

    ...(filtros.dataInicio ||
    filtros.dataFim
      ? {
          entradaEm: {
            ...(filtros.dataInicio
              ? {
                  gte:
                    filtros.dataInicio,
                }
              : {}),

            ...(filtros.dataFim
              ? {
                  lt:
                    adicionarUmDia(
                      filtros.dataFim,
                    ),
                }
              : {}),
          },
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
          ],
        }
      : {}),
  }

  const [
    total,
    frequencias,
  ] =
    await prisma.$transaction([
      prisma.frequencia.count({
        where,
      }),

      prisma.frequencia.findMany({
        where,

        skip:
          deslocamento,

        take:
          filtros.limite,

        orderBy: [
          {
            entradaEm:
              'desc',
          },
          {
            id:
              'desc',
          },
        ],

        select:
          frequenciaSelect,
      }),
    ])

  return {
    frequencias,

    paginacao: {
      pagina:
        filtros.pagina,

      limite:
        filtros.limite,

      total,

      totalPaginas:
        Math.ceil(
          total /
            filtros.limite,
        ),
    },
  }
}

export async function listarMinhasFrequencias(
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

  return prisma.frequencia.findMany({
    where: {
      academiaId,
      alunoId:
        aluno.id,
    },

    orderBy: {
      entradaEm:
        'desc',
    },

    take: 100,

    select:
      frequenciaSelect,
  })
}