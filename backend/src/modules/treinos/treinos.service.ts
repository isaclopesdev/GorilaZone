import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'

import type {
  AtualizarProgressoExecucaoInput,
  AtualizarStatusTreinoInput,
  CancelarExecucaoInput,
  AtualizarTreinoInput,
  CriarTreinoInput,
  FinalizarExecucaoInput,
  ListarTreinosQuery,
} from './treinos.schema.js'

const exercicioSelect = {
  id: true,
  ordem: true,
  nome: true,
  grupoMuscular: true,
  series: true,
  repeticoes: true,
  cargaKg: true,
  descansoSegundos: true,
  observacoes: true,
} as const

const treinoSelect = {
  id: true,
  nome: true,
  objetivo: true,
  descricao: true,
  diasSemana: true,
  inicioEm: true,
  fimEm: true,
  status: true,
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

  criadoPorMembro: {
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

  exercicios: {
    orderBy: {
      ordem: 'asc' as const,
    },

    select:
      exercicioSelect,
  },
} as const

const execucaoSelect = {
  id: true,
  status: true,
  iniciadoEm: true,
  finalizadoEm: true,
  canceladoEm: true,
  motivoCancelamento: true,
  observacoes: true,
  criadoEm: true,
  atualizadoEm: true,

  treino: {
    select: {
      id: true,
      nome: true,
      objetivo: true,
      diasSemana: true,
    },
  },

  exercicios: {
    orderBy: {
      treinoExercicio: {
        ordem: 'asc' as const,
      },
    },

    select: {
      id: true,
      concluido: true,
      seriesRealizadas: true,
      repeticoesRealizadas: true,
      cargaKg: true,
      observacoes: true,

      treinoExercicio: {
        select:
          exercicioSelect,
      },
    },
  },
} as const

function diaSemanaAtual(
  fusoHorario: string,
) {
  const dia = new Intl.DateTimeFormat(
    'en-US',
    {
      weekday: 'short',
      timeZone: fusoHorario,
    },
  ).format(new Date())

  const mapa = {
    Mon: 'SEGUNDA',
    Tue: 'TERCA',
    Wed: 'QUARTA',
    Thu: 'QUINTA',
    Fri: 'SEXTA',
    Sat: 'SABADO',
    Sun: 'DOMINGO',
  } as const

  return mapa[
    dia as keyof typeof mapa
  ]
}

function dataAtualNoFuso(
  fusoHorario: string,
): Date {
  const partes =
    new Intl.DateTimeFormat(
      'en-US',
      {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: fusoHorario,
      },
    ).formatToParts(new Date())

  const obter = (
    tipo: string,
  ) =>
    partes.find(
      (parte) =>
        parte.type === tipo,
    )?.value

  const ano = obter('year')
  const mes = obter('month')
  const dia = obter('day')

  if (
    !ano ||
    !mes ||
    !dia
  ) {
    throw new AppError(
      'Não foi possível determinar a data atual da academia.',
      500,
      'DATA_ACADEMIA_INVALIDA',
    )
  }

  return new Date(
    `${ano}-${mes}-${dia}T00:00:00.000Z`,
  )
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
        status: true,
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

export async function criarTreino(
  academiaId: string,
  criadoPorMembroId: string,
  dados: CriarTreinoInput,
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
              criadoPorMembroId,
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
          },
        }),
      ])

      if (!responsavel) {
        throw new AppError(
          'O responsável pelo treino não possui vínculo ativo com a academia.',
          403,
          'RESPONSAVEL_TREINO_INVALIDO',
        )
      }

      if (!aluno) {
        throw new AppError(
          'Aluno não encontrado.',
          404,
          'ALUNO_NAO_ENCONTRADO',
        )
      }

      if (
        aluno.status !== 'ATIVO'
      ) {
        throw new AppError(
          'O aluno precisa estar ativo para receber um novo treino.',
          409,
          'ALUNO_INATIVO_PARA_TREINO',
        )
      }

      return transacao.treino.create({
        data: {
          academiaId,
          alunoId: aluno.id,
          criadoPorMembroId,

          nome:
            dados.nome,

          objetivo:
            dados.objetivo ??
            null,

          descricao:
            dados.descricao ??
            null,

          diasSemana:
            dados.diasSemana,

          inicioEm:
            dados.inicioEm ??
            null,

          fimEm:
            dados.fimEm ??
            null,

          status:
            'ATIVO',

          exercicios: {
            create:
              dados.exercicios.map(
                (
                  exercicio,
                  indice,
                ) => ({
                  ordem:
                    indice + 1,

                  nome:
                    exercicio.nome,

                  grupoMuscular:
                    exercicio.grupoMuscular ??
                    null,

                  series:
                    exercicio.series,

                  repeticoes:
                    exercicio.repeticoes,

                  cargaKg:
                    exercicio.cargaKg ??
                    null,

                  descansoSegundos:
                    exercicio.descansoSegundos ??
                    null,

                  observacoes:
                    exercicio.observacoes ??
                    null,
                }),
              ),
          },
        },

        select:
          treinoSelect,
      })
    },
  )
}

export async function listarTreinos(
  academiaId: string,
  filtros: ListarTreinosQuery,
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

    ...(filtros.status
      ? {
          status:
            filtros.status,
        }
      : {}),

    ...(filtros.busca
      ? {
          OR: [
            {
              nome: {
                contains:
                  filtros.busca,
                mode:
                  'insensitive' as const,
              },
            },

            {
              objetivo: {
                contains:
                  filtros.busca,
                mode:
                  'insensitive' as const,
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
          ],
        }
      : {}),
  }

  const [
    total,
    treinos,
  ] =
    await prisma.$transaction([
      prisma.treino.count({
        where,
      }),

      prisma.treino.findMany({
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
          treinoSelect,
      }),
    ])

  return {
    treinos,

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

export async function buscarTreinoPorId(
  academiaId: string,
  treinoId: string,
) {
  const treino =
    await prisma.treino.findFirst({
      where: {
        id: treinoId,
        academiaId,
      },

      select:
        treinoSelect,
    })

  if (!treino) {
    throw new AppError(
      'Treino não encontrado.',
      404,
      'TREINO_NAO_ENCONTRADO',
    )
  }

  return treino
}

export async function listarMeusTreinos(
  academiaId: string,
  membroId: string,
) {
  const aluno =
    await obterAlunoPorMembro(
      academiaId,
      membroId,
    )

  return prisma.treino.findMany({
    where: {
      academiaId,
      alunoId: aluno.id,
      status: 'ATIVO',
    },

    orderBy: [
      {
        criadoEm: 'desc',
      },
    ],

    select:
      treinoSelect,
  })
}

export async function buscarTreinoHoje(
  academiaId: string,
  membroId: string,
) {
  const aluno =
    await obterAlunoPorMembro(
      academiaId,
      membroId,
    )

  const academia =
    await prisma.academia.findUnique({
      where: {
        id: academiaId,
      },

      select: {
        fusoHorario: true,
      },
    })

  if (!academia) {
    throw new AppError(
      'Academia não encontrada.',
      404,
      'ACADEMIA_NAO_ENCONTRADA',
    )
  }

  const hoje =
    dataAtualNoFuso(
      academia.fusoHorario,
    )

  const diaSemana =
    diaSemanaAtual(
      academia.fusoHorario,
    )

  return prisma.treino.findMany({
    where: {
      academiaId,
      alunoId:
        aluno.id,
      status:
        'ATIVO',

      diasSemana: {
        has:
          diaSemana,
      },

      AND: [
        {
          OR: [
            {
              inicioEm:
                null,
            },
            {
              inicioEm: {
                lte:
                  hoje,
              },
            },
          ],
        },

        {
          OR: [
            {
              fimEm:
                null,
            },
            {
              fimEm: {
                gte:
                  hoje,
              },
            },
          ],
        },
      ],
    },

    orderBy: {
      criadoEm:
        'desc',
    },

    select:
      treinoSelect,
  })
}

export async function atualizarTreino(
  academiaId: string,
  treinoId: string,
  dados: AtualizarTreinoInput,
) {
  return prisma.$transaction(
    async (transacao) => {
      const treino =
        await transacao.treino.findFirst({
          where: {
            id: treinoId,
            academiaId,
          },

          select: {
            id: true,
            inicioEm: true,
            fimEm: true,
          },
        })

      if (!treino) {
        throw new AppError(
          'Treino não encontrado.',
          404,
          'TREINO_NAO_ENCONTRADO',
        )
      }

      const inicioEm =
        dados.inicioEm ??
        treino.inicioEm

      const fimEm =
        dados.fimEm ??
        treino.fimEm

      if (
        inicioEm &&
        fimEm &&
        fimEm.getTime() <
          inicioEm.getTime()
      ) {
        throw new AppError(
          'A data final deve ser igual ou posterior à inicial.',
          422,
          'PERIODO_TREINO_INVALIDO',
        )
      }

      if (
        dados.exercicios !==
        undefined
      ) {
        const execucoes =
          await transacao.execucaoTreino.count({
            where: {
              treinoId,
            },
          })

        if (execucoes > 0) {
          throw new AppError(
            'Os exercícios não podem ser substituídos porque este treino já possui histórico de execução.',
            409,
            'TREINO_COM_HISTORICO',
          )
        }

        await transacao.treinoExercicio.deleteMany({
          where: {
            treinoId,
          },
        })

        await transacao.treinoExercicio.createMany({
          data:
            dados.exercicios.map(
              (
                exercicio,
                indice,
              ) => ({
                treinoId,
                ordem:
                  indice + 1,

                nome:
                  exercicio.nome,

                grupoMuscular:
                  exercicio.grupoMuscular ??
                  null,

                series:
                  exercicio.series,

                repeticoes:
                  exercicio.repeticoes,

                cargaKg:
                  exercicio.cargaKg ??
                  null,

                descansoSegundos:
                  exercicio.descansoSegundos ??
                  null,

                observacoes:
                  exercicio.observacoes ??
                  null,
              }),
            ),
        })
      }

      return transacao.treino.update({
        where: {
          id: treinoId,
        },

        data: {
          ...(dados.nome !==
          undefined
            ? {
                nome:
                  dados.nome,
              }
            : {}),

          ...(dados.objetivo !==
          undefined
            ? {
                objetivo:
                  dados.objetivo ??
                  null,
              }
            : {}),

          ...(dados.descricao !==
          undefined
            ? {
                descricao:
                  dados.descricao ??
                  null,
              }
            : {}),

          ...(dados.diasSemana !==
          undefined
            ? {
                diasSemana:
                  dados.diasSemana,
              }
            : {}),

          ...(dados.inicioEm !==
          undefined
            ? {
                inicioEm:
                  dados.inicioEm,
              }
            : {}),

          ...(dados.fimEm !==
          undefined
            ? {
                fimEm:
                  dados.fimEm,
              }
            : {}),
        },

        select:
          treinoSelect,
      })
    },
  )
}

export async function atualizarStatusTreino(
  academiaId: string,
  treinoId: string,
  dados: AtualizarStatusTreinoInput,
) {
  const treino =
    await prisma.treino.findFirst({
      where: {
        id:
          treinoId,
        academiaId,
      },

      select: {
        id: true,
        status: true,
        desativadoEm: true,
      },
    })

  if (!treino) {
    throw new AppError(
      'Treino não encontrado.',
      404,
      'TREINO_NAO_ENCONTRADO',
    )
  }

  return prisma.treino.update({
    where: {
      id: treino.id,
    },

    data: {
      status:
        dados.status,

      desativadoEm:
        dados.status ===
        'INATIVO'
          ? treino.desativadoEm ??
            new Date()
          : null,
    },

    select:
      treinoSelect,
  })
}

export async function iniciarExecucaoTreino(
  academiaId: string,
  membroId: string,
  treinoId: string,
) {
  try {
    return await prisma.$transaction(
      async (transacao) => {
        const aluno = await transacao.aluno.findFirst({
          where: {
            academiaId,
            membroId,
          },
          select: {
            id: true,
            status: true,
          },
        })

        if (!aluno) {
          throw new AppError(
            'Perfil de aluno não encontrado.',
            404,
            'ALUNO_NAO_ENCONTRADO',
          )
        }

        if (aluno.status !== 'ATIVO') {
          throw new AppError(
            'O aluno não está ativo.',
            409,
            'ALUNO_INATIVO',
          )
        }

        const treino = await transacao.treino.findFirst({
          where: {
            id: treinoId,
            academiaId,
            alunoId: aluno.id,
            status: 'ATIVO',
          },
          select: {
            id: true,
            exercicios: {
              orderBy: {
                ordem: 'asc',
              },
              select: {
                id: true,
              },
            },
          },
        })

        if (!treino) {
          throw new AppError(
            'Treino não encontrado ou não disponível para este aluno.',
            404,
            'TREINO_NAO_ENCONTRADO',
          )
        }

        const execucaoAberta =
          await transacao.execucaoTreino.findFirst({
            where: {
              academiaId,
              alunoId: aluno.id,
              status: 'EM_ANDAMENTO',
            },
            select: {
              id: true,
            },
          })

        if (execucaoAberta) {
          throw new AppError(
            'Já existe um treino em andamento. Retome ou cancele a execução atual antes de iniciar outro.',
            409,
            'TREINO_JA_EM_ANDAMENTO',
            [
              {
                campo: 'execucaoId',
                mensagem: execucaoAberta.id,
              },
            ],
          )
        }

        return transacao.execucaoTreino.create({
          data: {
            academiaId,
            treinoId: treino.id,
            alunoId: aluno.id,
            status: 'EM_ANDAMENTO',
            exercicios: {
              create: treino.exercicios.map((exercicio) => ({
                treinoExercicioId: exercicio.id,
              })),
            },
          },
          select: execucaoSelect,
        })
      },
    )
  } catch (erro) {
    const codigo =
      typeof erro === 'object' &&
      erro !== null &&
      'code' in erro
        ? (erro as { code?: unknown }).code
        : undefined

    if (codigo === 'P2002') {
      throw new AppError(
        'Já existe um treino em andamento. Retome ou cancele a execução atual antes de iniciar outro.',
        409,
        'TREINO_JA_EM_ANDAMENTO',
      )
    }

    throw erro
  }
}

export async function buscarExecucaoEmAndamento(
  academiaId: string,
  membroId: string,
) {
  const aluno = await obterAlunoPorMembro(academiaId, membroId)

  if (aluno.status !== 'ATIVO') {
    throw new AppError(
      'O aluno não está ativo.',
      409,
      'ALUNO_INATIVO',
    )
  }

  return prisma.execucaoTreino.findFirst({
    where: {
      academiaId,
      alunoId: aluno.id,
      status: 'EM_ANDAMENTO',
    },
    orderBy: {
      iniciadoEm: 'desc',
    },
    select: execucaoSelect,
  })
}

export async function atualizarProgressoExecucaoTreino(
  academiaId: string,
  membroId: string,
  execucaoId: string,
  dados: AtualizarProgressoExecucaoInput,
) {
  return prisma.$transaction(async (transacao) => {
    const aluno = await transacao.aluno.findFirst({
      where: {
        academiaId,
        membroId,
      },
      select: {
        id: true,
        status: true,
      },
    })

    if (!aluno) {
      throw new AppError(
        'Perfil de aluno não encontrado.',
        404,
        'ALUNO_NAO_ENCONTRADO',
      )
    }

    if (aluno.status !== 'ATIVO') {
      throw new AppError(
        'O aluno não está ativo.',
        409,
        'ALUNO_INATIVO',
      )
    }

    // A atualização condicional bloqueia a linha da execução na transação.
    // Isso impede que progresso, finalização e cancelamento concorram entre si.
    const execucaoReservada =
      await transacao.execucaoTreino.updateMany({
        where: {
          id: execucaoId,
          academiaId,
          alunoId: aluno.id,
          status: 'EM_ANDAMENTO',
        },
        data: {
          atualizadoEm: new Date(),
        },
      })

    if (execucaoReservada.count !== 1) {
      throw new AppError(
        'A execução não foi encontrada ou não está mais em andamento.',
        409,
        'EXECUCAO_TREINO_NAO_EDITAVEL',
      )
    }

    const execucao = await transacao.execucaoTreino.findFirst({
      where: {
        id: execucaoId,
        academiaId,
        alunoId: aluno.id,
      },
      select: {
        id: true,
        exercicios: {
          select: {
            treinoExercicioId: true,
          },
        },
      },
    })

    if (!execucao) {
      throw new AppError(
        'Execução de treino não encontrada.',
        404,
        'EXECUCAO_TREINO_NAO_ENCONTRADA',
      )
    }

    const exerciciosPermitidos = new Set(
      execucao.exercicios.map((item) => item.treinoExercicioId),
    )

    for (const item of dados.exercicios) {
      if (!exerciciosPermitidos.has(item.treinoExercicioId)) {
        throw new AppError(
          'Um dos exercícios informados não pertence a esta execução.',
          422,
          'EXERCICIO_EXECUCAO_INVALIDO',
        )
      }
    }

    for (const item of dados.exercicios) {
      await transacao.execucaoExercicio.update({
        where: {
          execucaoTreinoId_treinoExercicioId: {
            execucaoTreinoId: execucao.id,
            treinoExercicioId: item.treinoExercicioId,
          },
        },
        data: {
          ...(item.concluido !== undefined
            ? { concluido: item.concluido }
            : {}),
          ...(item.seriesRealizadas !== undefined
            ? { seriesRealizadas: item.seriesRealizadas }
            : {}),
          ...(item.repeticoesRealizadas !== undefined
            ? { repeticoesRealizadas: item.repeticoesRealizadas }
            : {}),
          ...(item.cargaKg !== undefined
            ? { cargaKg: item.cargaKg }
            : {}),
          ...(item.observacoes !== undefined
            ? { observacoes: item.observacoes }
            : {}),
        },
      })
    }

    return transacao.execucaoTreino.findUniqueOrThrow({
      where: {
        id: execucao.id,
      },
      select: execucaoSelect,
    })
  })
}

export async function cancelarExecucaoTreino(
  academiaId: string,
  membroId: string,
  execucaoId: string,
  dados: CancelarExecucaoInput,
) {
  return prisma.$transaction(async (transacao) => {
    const aluno = await transacao.aluno.findFirst({
      where: {
        academiaId,
        membroId,
      },
      select: {
        id: true,
        status: true,
      },
    })

    if (!aluno) {
      throw new AppError(
        'Perfil de aluno não encontrado.',
        404,
        'ALUNO_NAO_ENCONTRADO',
      )
    }

    if (aluno.status !== 'ATIVO') {
      throw new AppError(
        'O aluno não está ativo.',
        409,
        'ALUNO_INATIVO',
      )
    }

    const agora = new Date()
    const execucaoReservada =
      await transacao.execucaoTreino.updateMany({
        where: {
          id: execucaoId,
          academiaId,
          alunoId: aluno.id,
          status: 'EM_ANDAMENTO',
        },
        data: {
          atualizadoEm: agora,
        },
      })

    if (execucaoReservada.count !== 1) {
      const execucaoExistente =
        await transacao.execucaoTreino.findFirst({
          where: {
            id: execucaoId,
            academiaId,
            alunoId: aluno.id,
          },
          select: execucaoSelect,
        })

      if (!execucaoExistente) {
        throw new AppError(
          'Execução de treino não encontrada.',
          404,
          'EXECUCAO_TREINO_NAO_ENCONTRADA',
        )
      }

      if (execucaoExistente.status === 'CANCELADO') {
        return execucaoExistente
      }

      throw new AppError(
        'Somente uma execução em andamento pode ser cancelada.',
        409,
        'EXECUCAO_TREINO_NAO_CANCELAVEL',
      )
    }

    return transacao.execucaoTreino.update({
      where: {
        id: execucaoId,
      },
      data: {
        status: 'CANCELADO',
        canceladoEm: agora,
        motivoCancelamento: dados.motivo ?? 'Cancelado pelo aluno.',
      },
      select: execucaoSelect,
    })
  })
}

export async function finalizarExecucaoTreino(
  academiaId: string,
  membroId: string,
  execucaoId: string,
  dados: FinalizarExecucaoInput,
) {
  return prisma.$transaction(async (transacao) => {
    const aluno = await transacao.aluno.findFirst({
      where: {
        academiaId,
        membroId,
      },
      select: {
        id: true,
        status: true,
      },
    })

    if (!aluno) {
      throw new AppError(
        'Perfil de aluno não encontrado.',
        404,
        'ALUNO_NAO_ENCONTRADO',
      )
    }

    if (aluno.status !== 'ATIVO') {
      throw new AppError(
        'O aluno não está ativo.',
        409,
        'ALUNO_INATIVO',
      )
    }

    const agora = new Date()
    const execucaoReservada =
      await transacao.execucaoTreino.updateMany({
        where: {
          id: execucaoId,
          academiaId,
          alunoId: aluno.id,
          status: 'EM_ANDAMENTO',
        },
        data: {
          atualizadoEm: agora,
        },
      })

    if (execucaoReservada.count !== 1) {
      const execucaoExistente =
        await transacao.execucaoTreino.findFirst({
          where: {
            id: execucaoId,
            academiaId,
            alunoId: aluno.id,
          },
          select: execucaoSelect,
        })

      if (!execucaoExistente) {
        throw new AppError(
          'Execução de treino não encontrada.',
          404,
          'EXECUCAO_TREINO_NAO_ENCONTRADA',
        )
      }

      if (execucaoExistente.status === 'CONCLUIDO') {
        return execucaoExistente
      }

      throw new AppError(
        'Esta execução não pode mais ser finalizada.',
        409,
        execucaoExistente.status === 'CANCELADO'
          ? 'EXECUCAO_TREINO_CANCELADA'
          : 'EXECUCAO_TREINO_FINALIZADA',
      )
    }

    const execucao = await transacao.execucaoTreino.findFirst({
      where: {
        id: execucaoId,
        academiaId,
        alunoId: aluno.id,
        status: 'EM_ANDAMENTO',
      },
      select: {
        id: true,
        exercicios: {
          select: {
            id: true,
            treinoExercicioId: true,
          },
        },
      },
    })

    if (!execucao) {
      throw new AppError(
        'Execução de treino não encontrada.',
        404,
        'EXECUCAO_TREINO_NAO_ENCONTRADA',
      )
    }

    const permitidos = new Set(
      execucao.exercicios.map((item) => item.treinoExercicioId),
    )
    const recebidos = new Set<string>()

    for (const resultado of dados.exercicios) {
      if (!permitidos.has(resultado.treinoExercicioId)) {
        throw new AppError(
          'Um dos exercícios informados não pertence a esta execução.',
          422,
          'EXERCICIO_EXECUCAO_INVALIDO',
        )
      }

      if (recebidos.has(resultado.treinoExercicioId)) {
        throw new AppError(
          'O mesmo exercício foi informado mais de uma vez.',
          422,
          'EXERCICIO_DUPLICADO',
        )
      }

      recebidos.add(resultado.treinoExercicioId)
    }

    for (const resultado of dados.exercicios) {
      await transacao.execucaoExercicio.update({
        where: {
          execucaoTreinoId_treinoExercicioId: {
            execucaoTreinoId: execucao.id,
            treinoExercicioId: resultado.treinoExercicioId,
          },
        },
        data: {
          concluido: resultado.concluido,
          ...(resultado.seriesRealizadas !== undefined
            ? { seriesRealizadas: resultado.seriesRealizadas }
            : {}),
          ...(resultado.repeticoesRealizadas !== undefined
            ? { repeticoesRealizadas: resultado.repeticoesRealizadas }
            : {}),
          ...(resultado.cargaKg !== undefined
            ? { cargaKg: resultado.cargaKg }
            : {}),
          ...(resultado.observacoes !== undefined
            ? { observacoes: resultado.observacoes }
            : {}),
        },
      })
    }

    return transacao.execucaoTreino.update({
      where: {
        id: execucao.id,
      },
      data: {
        status: 'CONCLUIDO',
        finalizadoEm: agora,
        observacoes: dados.observacoes ?? null,
      },
      select: execucaoSelect,
    })
  })
}

export async function listarMeuHistoricoTreinos(
  academiaId: string,
  membroId: string,
) {
  const aluno =
    await obterAlunoPorMembro(
      academiaId,
      membroId,
    )

  return prisma.execucaoTreino.findMany({
    where: {
      academiaId,
      alunoId:
        aluno.id,
      status:
        'CONCLUIDO',
    },

    orderBy: {
      finalizadoEm:
        'desc',
    },

    select:
      execucaoSelect,
  })
}