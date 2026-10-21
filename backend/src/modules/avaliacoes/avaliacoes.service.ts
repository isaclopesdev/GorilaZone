import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'

import type {
  AtualizarAvaliacaoInput,
  CriarAvaliacaoInput,
  ListarAvaliacoesQuery,
} from './avaliacoes.schema.js'

const avaliacaoSelect = {
  id: true,
  pesoKg: true,
  alturaCm: true,
  imc: true,
  gorduraPercentual: true,
  massaMuscularKg: true,
  cinturaCm: true,
  quadrilCm: true,
  peitoralCm: true,
  bracoDireitoCm: true,
  bracoEsquerdoCm: true,
  coxaDireitaCm: true,
  coxaEsquerdaCm: true,
  panturrilhaDireitaCm: true,
  panturrilhaEsquerdaCm: true,
  observacoes: true,
  avaliadoEm: true,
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

  avaliadoPorMembro: {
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

function calcularImc(
  pesoKg?: number | null,
  alturaCm?: number | null,
): number | null {
  if (
    !pesoKg ||
    !alturaCm
  ) {
    return null
  }

  const alturaMetros =
    alturaCm / 100

  const imc =
    pesoKg /
    (alturaMetros *
      alturaMetros)

  return Number(
    imc.toFixed(2),
  )
}

function hojeUtc(): Date {
  const agora =
    new Date()

  return new Date(
    Date.UTC(
      agora.getUTCFullYear(),
      agora.getUTCMonth(),
      agora.getUTCDate(),
    ),
  )
}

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

async function obterAlunoPorMembro(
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

  return aluno
}

export async function criarAvaliacao(
  academiaId: string,
  avaliadoPorMembroId: string,
  dados: CriarAvaliacaoInput,
) {
  return prisma.$transaction(
    async (transacao) => {
      const [
        responsavel,
        aluno,
      ] = await Promise.all([
        transacao.membroAcademia.findFirst({
          where: {
            id:
              avaliadoPorMembroId,
            academiaId,
            status:
              'ATIVO',
          },

          select: {
            id: true,
          },
        }),

        transacao.aluno.findFirst({
          where: {
            id:
              dados.alunoId,
            academiaId,
          },

          select: {
            id: true,
          },
        }),
      ])

      if (!responsavel) {
        throw new AppError(
          'O responsável pela avaliação não possui vínculo ativo com a academia.',
          403,
          'RESPONSAVEL_AVALIACAO_INVALIDO',
        )
      }

      if (!aluno) {
        throw new AppError(
          'Aluno não encontrado.',
          404,
          'ALUNO_NAO_ENCONTRADO',
        )
      }

      return transacao.avaliacaoFisica.create({
        data: {
          academiaId,
          alunoId:
            aluno.id,

          avaliadoPorMembroId,

          pesoKg:
            dados.pesoKg ??
            null,

          alturaCm:
            dados.alturaCm ??
            null,

          imc:
            calcularImc(
              dados.pesoKg,
              dados.alturaCm,
            ),

          gorduraPercentual:
            dados.gorduraPercentual ??
            null,

          massaMuscularKg:
            dados.massaMuscularKg ??
            null,

          cinturaCm:
            dados.cinturaCm ??
            null,

          quadrilCm:
            dados.quadrilCm ??
            null,

          peitoralCm:
            dados.peitoralCm ??
            null,

          bracoDireitoCm:
            dados.bracoDireitoCm ??
            null,

          bracoEsquerdoCm:
            dados.bracoEsquerdoCm ??
            null,

          coxaDireitaCm:
            dados.coxaDireitaCm ??
            null,

          coxaEsquerdaCm:
            dados.coxaEsquerdaCm ??
            null,

          panturrilhaDireitaCm:
            dados.panturrilhaDireitaCm ??
            null,

          panturrilhaEsquerdaCm:
            dados.panturrilhaEsquerdaCm ??
            null,

          observacoes:
            dados.observacoes ??
            null,

          avaliadoEm:
            dados.avaliadoEm ??
            hojeUtc(),
        },

        select:
          avaliacaoSelect,
      })
    },
  )
}

export async function listarAvaliacoes(
  academiaId: string,
  filtros: ListarAvaliacoesQuery,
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

    ...(filtros.dataInicio ||
    filtros.dataFim
      ? {
          avaliadoEm: {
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
    avaliacoes,
  ] =
    await prisma.$transaction([
      prisma.avaliacaoFisica.count({
        where,
      }),

      prisma.avaliacaoFisica.findMany({
        where,

        skip:
          deslocamento,

        take:
          filtros.limite,

        orderBy: [
          {
            avaliadoEm:
              'desc',
          },
          {
            criadoEm:
              'desc',
          },
        ],

        select:
          avaliacaoSelect,
      }),
    ])

  return {
    avaliacoes,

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

export async function buscarAvaliacaoPorId(
  academiaId: string,
  avaliacaoId: string,
) {
  const avaliacao =
    await prisma.avaliacaoFisica.findFirst({
      where: {
        id:
          avaliacaoId,
        academiaId,
      },

      select:
        avaliacaoSelect,
    })

  if (!avaliacao) {
    throw new AppError(
      'Avaliação física não encontrada.',
      404,
      'AVALIACAO_NAO_ENCONTRADA',
    )
  }

  return avaliacao
}

export async function listarMinhasAvaliacoes(
  academiaId: string,
  membroId: string,
) {
  const aluno =
    await obterAlunoPorMembro(
      academiaId,
      membroId,
    )

  return prisma.avaliacaoFisica.findMany({
    where: {
      academiaId,
      alunoId:
        aluno.id,
    },

    orderBy: [
      {
        avaliadoEm:
          'desc',
      },
      {
        criadoEm:
          'desc',
      },
    ],

    select:
      avaliacaoSelect,
  })
}

export async function atualizarAvaliacao(
  academiaId: string,
  avaliacaoId: string,
  dados: AtualizarAvaliacaoInput,
) {
  const avaliacao =
    await prisma.avaliacaoFisica.findFirst({
      where: {
        id:
          avaliacaoId,
        academiaId,
      },

      select: {
        id: true,
        pesoKg: true,
        alturaCm: true,
      },
    })

  if (!avaliacao) {
    throw new AppError(
      'Avaliação física não encontrada.',
      404,
      'AVALIACAO_NAO_ENCONTRADA',
    )
  }

  const pesoKg =
    dados.pesoKg !== undefined
      ? dados.pesoKg
      : avaliacao.pesoKg

  const alturaCm =
    dados.alturaCm !== undefined
      ? dados.alturaCm
      : avaliacao.alturaCm

  return prisma.avaliacaoFisica.update({
    where: {
      id:
        avaliacao.id,
    },

    data: {
      ...(dados.pesoKg !==
      undefined
        ? {
            pesoKg:
              dados.pesoKg,
          }
        : {}),

      ...(dados.alturaCm !==
      undefined
        ? {
            alturaCm:
              dados.alturaCm,
          }
        : {}),

      ...(
        dados.pesoKg !==
          undefined ||
        dados.alturaCm !==
          undefined
          ? {
              imc:
                calcularImc(
                  pesoKg,
                  alturaCm,
                ),
            }
          : {}
      ),

      ...(dados.gorduraPercentual !==
      undefined
        ? {
            gorduraPercentual:
              dados.gorduraPercentual,
          }
        : {}),

      ...(dados.massaMuscularKg !==
      undefined
        ? {
            massaMuscularKg:
              dados.massaMuscularKg,
          }
        : {}),

      ...(dados.cinturaCm !==
      undefined
        ? {
            cinturaCm:
              dados.cinturaCm,
          }
        : {}),

      ...(dados.quadrilCm !==
      undefined
        ? {
            quadrilCm:
              dados.quadrilCm,
          }
        : {}),

      ...(dados.peitoralCm !==
      undefined
        ? {
            peitoralCm:
              dados.peitoralCm,
          }
        : {}),

      ...(dados.bracoDireitoCm !==
      undefined
        ? {
            bracoDireitoCm:
              dados.bracoDireitoCm,
          }
        : {}),

      ...(dados.bracoEsquerdoCm !==
      undefined
        ? {
            bracoEsquerdoCm:
              dados.bracoEsquerdoCm,
          }
        : {}),

      ...(dados.coxaDireitaCm !==
      undefined
        ? {
            coxaDireitaCm:
              dados.coxaDireitaCm,
          }
        : {}),

      ...(dados.coxaEsquerdaCm !==
      undefined
        ? {
            coxaEsquerdaCm:
              dados.coxaEsquerdaCm,
          }
        : {}),

      ...(dados.panturrilhaDireitaCm !==
      undefined
        ? {
            panturrilhaDireitaCm:
              dados.panturrilhaDireitaCm,
          }
        : {}),

      ...(dados.panturrilhaEsquerdaCm !==
      undefined
        ? {
            panturrilhaEsquerdaCm:
              dados.panturrilhaEsquerdaCm,
          }
        : {}),

      ...(dados.observacoes !==
      undefined
        ? {
            observacoes:
              dados.observacoes ??
              null,
          }
        : {}),

      ...(dados.avaliadoEm !==
      undefined
        ? {
            avaliadoEm:
              dados.avaliadoEm,
          }
        : {}),
    },

    select:
      avaliacaoSelect,
  })
}