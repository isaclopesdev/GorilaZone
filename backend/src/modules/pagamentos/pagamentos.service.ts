import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'

import type {
  CriarPagamentoInput,
  EstornarPagamentoInput,
  ListarPagamentosQuery,
} from './pagamentos.schema.js'

const pagamentoSelect = {
  id: true,
  valorCentavos: true,
  formaPagamento: true,
  status: true,
  competenciaEm: true,
  pagoEm: true,
  referencia: true,
  observacoes: true,
  estornadoEm: true,
  motivoEstorno: true,
  criadoEm: true,
  atualizadoEm: true,

  matricula: {
    select: {
      id: true,
      status: true,
      valorCentavos: true,
      periodicidade: true,
      inicioEm: true,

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
          periodicidade: true,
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

  estornadoPorMembro: {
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

export async function criarPagamento(
  academiaId: string,
  registradoPorMembroId: string,
  dados: CriarPagamentoInput,
) {
  return prisma.$transaction(
    async (transacao) => {
      const [
        responsavel,
        matricula,
      ] = await Promise.all([
        transacao.membroAcademia.findFirst({
          where: {
            id:
              registradoPorMembroId,
            academiaId,
            status: 'ATIVO',
          },

          select: {
            id: true,
          },
        }),

        transacao.matricula.findFirst({
          where: {
            id: dados.matriculaId,
            academiaId,
          },

          select: {
            id: true,
            valorCentavos: true,

            aluno: {
              select: {
                id: true,
              },
            },
          },
        }),
      ])

      if (!responsavel) {
        throw new AppError(
          'O responsável pelo pagamento não possui vínculo ativo com a academia.',
          403,
          'RESPONSAVEL_PAGAMENTO_INVALIDO',
        )
      }

      if (!matricula) {
        throw new AppError(
          'Matrícula não encontrada.',
          404,
          'MATRICULA_NAO_ENCONTRADA',
        )
      }

      return transacao.pagamento.create({
        data: {
          academiaId,
          matriculaId:
            matricula.id,

          registradoPorMembroId,

          valorCentavos:
            dados.valorCentavos ??
            matricula.valorCentavos,

          formaPagamento:
            dados.formaPagamento,

          pagoEm:
            dados.pagoEm ??
            new Date(),

          competenciaEm:
            dados.competencia ??
            null,

          referencia:
            dados.referencia ??
            null,

          observacoes:
            dados.observacoes ??
            null,

          status:
            'CONFIRMADO',
        },

        select: pagamentoSelect,
      })
    },
  )
}

export async function listarPagamentos(
  academiaId: string,
  filtros: ListarPagamentosQuery,
) {
  const deslocamento =
    (filtros.pagina - 1) *
    filtros.limite

  const where = {
    academiaId,

    ...(filtros.status
      ? {
          status:
            filtros.status,
        }
      : {}),

    ...(filtros.formaPagamento
      ? {
          formaPagamento:
            filtros.formaPagamento,
        }
      : {}),

    ...(filtros.matriculaId
      ? {
          matriculaId:
            filtros.matriculaId,
        }
      : {}),

    ...(filtros.alunoId
      ? {
          matricula: {
            alunoId:
              filtros.alunoId,
          },
        }
      : {}),

    ...(
      filtros.dataInicio ||
      filtros.dataFim
        ? {
            pagoEm: {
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
        : {}
    ),

    ...(filtros.busca
      ? {
          OR: [
            {
              referencia: {
                contains:
                  filtros.busca,
                mode:
                  'insensitive' as const,
              },
            },

            {
              matricula: {
                aluno: {
                  matricula: {
                    contains:
                      filtros.busca,
                    mode:
                      'insensitive' as const,
                  },
                },
              },
            },

            {
              matricula: {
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
            },

            {
              matricula: {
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
            },

            {
              matricula: {
                plano: {
                  nome: {
                    contains:
                      filtros.busca,
                    mode:
                      'insensitive' as const,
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
    pagamentos,
  ] =
    await prisma.$transaction([
      prisma.pagamento.count({
        where,
      }),

      prisma.pagamento.findMany({
        where,

        skip: deslocamento,
        take: filtros.limite,

        orderBy: [
          {
            pagoEm: 'desc',
          },
          {
            criadoEm: 'desc',
          },
        ],

        select: pagamentoSelect,
      }),
    ])

  return {
    pagamentos,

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

export async function buscarPagamentoPorId(
  academiaId: string,
  pagamentoId: string,
) {
  const pagamento =
    await prisma.pagamento.findFirst({
      where: {
        id: pagamentoId,
        academiaId,
      },

      select: pagamentoSelect,
    })

  if (!pagamento) {
    throw new AppError(
      'Pagamento não encontrado.',
      404,
      'PAGAMENTO_NAO_ENCONTRADO',
    )
  }

  return pagamento
}

export async function listarMeusPagamentos(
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

  return prisma.pagamento.findMany({
    where: {
      academiaId,

      matricula: {
        alunoId:
          aluno.id,
      },
    },

    orderBy: [
      {
        pagoEm: 'desc',
      },
      {
        criadoEm: 'desc',
      },
    ],

    select: pagamentoSelect,
  })
}

export async function estornarPagamento(
  academiaId: string,
  estornadoPorMembroId: string,
  pagamentoId: string,
  dados: EstornarPagamentoInput,
) {
  return prisma.$transaction(
    async (transacao) => {
      const [
        responsavel,
        pagamento,
      ] = await Promise.all([
        transacao.membroAcademia.findFirst({
          where: {
            id:
              estornadoPorMembroId,
            academiaId,
            status: 'ATIVO',
          },

          select: {
            id: true,
          },
        }),

        transacao.pagamento.findFirst({
          where: {
            id: pagamentoId,
            academiaId,
          },

          select: {
            id: true,
            status: true,
          },
        }),
      ])

      if (!responsavel) {
        throw new AppError(
          'O responsável pelo estorno não possui vínculo ativo com a academia.',
          403,
          'RESPONSAVEL_ESTORNO_INVALIDO',
        )
      }

      if (!pagamento) {
        throw new AppError(
          'Pagamento não encontrado.',
          404,
          'PAGAMENTO_NAO_ENCONTRADO',
        )
      }

      if (
        pagamento.status ===
        'ESTORNADO'
      ) {
        throw new AppError(
          'Este pagamento já foi estornado.',
          409,
          'PAGAMENTO_JA_ESTORNADO',
        )
      }

      return transacao.pagamento.update({
        where: {
          id: pagamento.id,
        },

        data: {
          status: 'ESTORNADO',

          estornadoEm:
            new Date(),

          estornadoPorMembroId,

          motivoEstorno:
            dados.motivo,
        },

        select: pagamentoSelect,
      })
    },
  )
}