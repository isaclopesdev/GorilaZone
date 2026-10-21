import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'

import type {
  CriarNotificacaoInput,
  ListarMinhasNotificacoesQuery,
  ListarNotificacoesQuery,
} from './notificacoes.schema.js'

const notificacaoSelect = {
  id: true,
  tipo: true,
  titulo: true,
  mensagem: true,
  criadoEm: true,
  atualizadoEm: true,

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

  _count: {
    select: {
      destinatarios: true,
    },
  },
} as const

const notificacaoAlunoSelect = {
  id: true,
  tipo: true,
  titulo: true,
  mensagem: true,
  criadoEm: true,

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

export async function criarNotificacao(
  academiaId: string,
  criadaPorMembroId: string,
  dados: CriarNotificacaoInput,
) {
  return prisma.$transaction(
    async (transacao) => {
      const responsavel =
        await transacao.membroAcademia.findFirst({
          where: {
            id:
              criadaPorMembroId,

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
          'O responsável pela notificação não possui vínculo ativo com a academia.',
          403,
          'RESPONSAVEL_NOTIFICACAO_INVALIDO',
        )
      }

      let membroIds: string[] = []

      if (
        dados.todosAlunos
      ) {
        const alunos =
          await transacao.aluno.findMany({
            where: {
              academiaId,

              status: {
                in: [
                  'ATIVO',
                  'TRANCADO',
                ],
              },

              membro: {
                status:
                  'ATIVO',
              },
            },

            select: {
              membroId: true,
            },
          })

        membroIds =
          alunos.map(
            (aluno) =>
              aluno.membroId,
          )
      } else {
        const alunoIds =
          [
            ...new Set(
              dados.alunoIds,
            ),
          ]

        const alunos =
          await transacao.aluno.findMany({
            where: {
              academiaId,

              id: {
                in:
                  alunoIds,
              },

              status: {
                in: [
                  'ATIVO',
                  'TRANCADO',
                ],
              },

              membro: {
                status:
                  'ATIVO',
              },
            },

            select: {
              id: true,
              membroId: true,
            },
          })

        if (
          alunos.length !==
          alunoIds.length
        ) {
          throw new AppError(
            'Um ou mais alunos não foram encontrados ou não possuem acesso ativo.',
            404,
            'DESTINATARIO_NOTIFICACAO_INVALIDO',
          )
        }

        membroIds =
          alunos.map(
            (aluno) =>
              aluno.membroId,
          )
      }

      membroIds =
        [
          ...new Set(
            membroIds,
          ),
        ]

      if (
        membroIds.length ===
        0
      ) {
        throw new AppError(
          'Nenhum aluno disponível para receber a notificação.',
          409,
          'NOTIFICACAO_SEM_DESTINATARIOS',
        )
      }

      const notificacao =
        await transacao.notificacao.create({
          data: {
            academiaId,
            criadaPorMembroId,

            tipo:
              dados.tipo,

            titulo:
              dados.titulo,

            mensagem:
              dados.mensagem,
          },

          select: {
            id: true,
          },
        })

      await transacao.notificacaoDestinatario.createMany({
        data:
          membroIds.map(
            (membroId) => ({
              academiaId,

              notificacaoId:
                notificacao.id,

              membroId,
            }),
          ),
      })

      return transacao.notificacao.findUniqueOrThrow({
        where: {
          id:
            notificacao.id,
        },

        select:
          notificacaoSelect,
      })
    },
  )
}

export async function listarNotificacoes(
  academiaId: string,
  filtros: ListarNotificacoesQuery,
) {
  const deslocamento =
    (filtros.pagina - 1) *
    filtros.limite

  const where = {
    academiaId,

    ...(filtros.tipo
      ? {
          tipo:
            filtros.tipo,
        }
      : {}),

    ...(filtros.busca
      ? {
          OR: [
            {
              titulo: {
                contains:
                  filtros.busca,

                mode:
                  'insensitive' as const,
              },
            },

            {
              mensagem: {
                contains:
                  filtros.busca,

                mode:
                  'insensitive' as const,
              },
            },

            {
              criadaPorMembro: {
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
          ],
        }
      : {}),
  }

  const [
    total,
    notificacoes,
  ] =
    await prisma.$transaction([
      prisma.notificacao.count({
        where,
      }),

      prisma.notificacao.findMany({
        where,

        skip:
          deslocamento,

        take:
          filtros.limite,

        orderBy: [
          {
            criadoEm:
              'desc',
          },
          {
            id:
              'desc',
          },
        ],

        select:
          notificacaoSelect,
      }),
    ])

  return {
    notificacoes,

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

export async function buscarNotificacaoPorId(
  academiaId: string,
  notificacaoId: string,
) {
  const notificacao =
    await prisma.notificacao.findFirst({
      where: {
        id:
          notificacaoId,

        academiaId,
      },

      select: {
        id: true,
        tipo: true,
        titulo: true,
        mensagem: true,
        criadoEm: true,
        atualizadoEm: true,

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

        destinatarios: {
          orderBy: {
            criadoEm:
              'asc',
          },

          select: {
            id: true,
            lidaEm: true,
            criadoEm: true,

            membro: {
              select: {
                id: true,
                papel: true,

                usuario: {
                  select: {
                    id: true,
                    nome: true,
                    email: true,
                  },
                },

                perfilAluno: {
                  select: {
                    id: true,
                    matricula: true,
                    status: true,
                  },
                },
              },
            },
          },
        },
      },
    })

  if (!notificacao) {
    throw new AppError(
      'Notificação não encontrada.',
      404,
      'NOTIFICACAO_NAO_ENCONTRADA',
    )
  }

  return notificacao
}

export async function listarMinhasNotificacoes(
  academiaId: string,
  membroId: string,
  filtros: ListarMinhasNotificacoesQuery,
) {
  const membro =
    await prisma.membroAcademia.findFirst({
      where: {
        id:
          membroId,

        academiaId,

        status:
          'ATIVO',

        papel:
          'ALUNO',
      },

      select: {
        id: true,
      },
    })

  if (!membro) {
    throw new AppError(
      'Vínculo de aluno não encontrado.',
      404,
      'ALUNO_NAO_ENCONTRADO',
    )
  }

  const deslocamento =
    (filtros.pagina - 1) *
    filtros.limite

  const where = {
    academiaId,
    membroId,

    ...(filtros.lida !==
    undefined
      ? {
          lidaEm:
            filtros.lida
              ? {
                  not:
                    null,
                }
              : null,
        }
      : {}),

    ...(filtros.tipo
      ? {
          notificacao: {
            tipo:
              filtros.tipo,
          },
        }
      : {}),
  }

  const [
    total,
    naoLidas,
    destinatarios,
  ] =
    await prisma.$transaction([
      prisma.notificacaoDestinatario.count({
        where,
      }),

      prisma.notificacaoDestinatario.count({
        where: {
          academiaId,
          membroId,
          lidaEm:
            null,
        },
      }),

      prisma.notificacaoDestinatario.findMany({
        where,

        skip:
          deslocamento,

        take:
          filtros.limite,

        orderBy: [
          {
            criadoEm:
              'desc',
          },
          {
            id:
              'desc',
          },
        ],

        select: {
          id: true,
          lidaEm: true,
          criadoEm: true,

          notificacao: {
            select:
              notificacaoAlunoSelect,
          },
        },
      }),
    ])

  return {
    notificacoes:
      destinatarios.map(
        (destinatario) => ({
          destinatarioId:
            destinatario.id,

          lidaEm:
            destinatario.lidaEm,

          recebidoEm:
            destinatario.criadoEm,

          ...destinatario.notificacao,
        }),
      ),

    resumo: {
      naoLidas,
    },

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

export async function marcarNotificacaoComoLida(
  academiaId: string,
  membroId: string,
  notificacaoId: string,
) {
  const destinatario =
    await prisma.notificacaoDestinatario.findFirst({
      where: {
        academiaId,
        membroId,
        notificacaoId,
      },

      select: {
        id: true,
        lidaEm: true,
      },
    })

  if (!destinatario) {
    throw new AppError(
      'Notificação não encontrada.',
      404,
      'NOTIFICACAO_NAO_ENCONTRADA',
    )
  }

  if (
    destinatario.lidaEm
  ) {
    return prisma.notificacaoDestinatario.findUniqueOrThrow({
      where: {
        id:
          destinatario.id,
      },

      select: {
        id: true,
        lidaEm: true,
        criadoEm: true,

        notificacao: {
          select:
            notificacaoAlunoSelect,
        },
      },
    })
  }

  return prisma.notificacaoDestinatario.update({
    where: {
      id:
        destinatario.id,
    },

    data: {
      lidaEm:
        new Date(),
    },

    select: {
      id: true,
      lidaEm: true,
      criadoEm: true,

      notificacao: {
        select:
          notificacaoAlunoSelect,
      },
    },
  })
}

export async function marcarTodasComoLidas(
  academiaId: string,
  membroId: string,
) {
  const resultado =
    await prisma.notificacaoDestinatario.updateMany({
      where: {
        academiaId,
        membroId,
        lidaEm:
          null,
      },

      data: {
        lidaEm:
          new Date(),
      },
    })

  return {
    atualizadas:
      resultado.count,
  }
}