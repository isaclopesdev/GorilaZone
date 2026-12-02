import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'

import type {
  PeriodoRelatorioQuery,
  RiscoAbandonoQuery,
} from './dashboard-relatorios.schema.js'

type NivelRisco =
  | 'BAIXO'
  | 'MEDIO'
  | 'ALTO'

type AlunoBaseRisco = {
  id: string
  matricula: string
  matriculadoEm: Date

  membro: {
    usuario: {
      id: string
      nome: string
      email: string
    }
  }

  frequencias: Array<{
    entradaEm: Date
  }>

  _count: {
    frequencias: number
    execucoesTreino: number
  }
}

const UM_DIA_MS =
  24 * 60 * 60 * 1000

function diferencaDias(
  inicio: Date,
  fim: Date,
): number {
  return Math.max(
    0,
    Math.floor(
      (
        fim.getTime() -
        inicio.getTime()
      ) /
        UM_DIA_MS,
    ),
  )
}

function partesNoFuso(
  data: Date,
  fusoHorario: string,
) {
  const partes =
    new Intl.DateTimeFormat(
      'en-US-u-ca-gregory-nu-latn',
      {
        timeZone:
          fusoHorario,

        year:
          'numeric',

        month:
          '2-digit',

        day:
          '2-digit',

        hour:
          '2-digit',

        minute:
          '2-digit',

        second:
          '2-digit',

        hourCycle:
          'h23',
      },
    ).formatToParts(data)

  const obter =
    (
      tipo:
        Intl.DateTimeFormatPartTypes,
    ) => {
      const valor =
        partes.find(
          (parte) =>
            parte.type ===
            tipo,
        )?.value

      if (!valor) {
        throw new AppError(
          'Não foi possível interpretar o fuso horário da academia.',
          500,
          'FUSO_HORARIO_INVALIDO',
        )
      }

      return Number(
        valor,
      )
    }

  return {
    ano:
      obter('year'),

    mes:
      obter('month'),

    dia:
      obter('day'),

    hora:
      obter('hour'),

    minuto:
      obter('minute'),

    segundo:
      obter('second'),
  }
}

function offsetFusoMs(
  data: Date,
  fusoHorario: string,
): number {
  const partes =
    partesNoFuso(
      data,
      fusoHorario,
    )

  const horarioComoUtc =
    Date.UTC(
      partes.ano,
      partes.mes - 1,
      partes.dia,
      partes.hora,
      partes.minuto,
      partes.segundo,
    )

  const instanteSemMilissegundos =
    Math.floor(
      data.getTime() /
        1000,
    ) * 1000

  return (
    horarioComoUtc -
    instanteSemMilissegundos
  )
}

function instanteLocalParaUtc(
  ano: number,
  mes: number,
  dia: number,
  fusoHorario: string,
): Date {
  const horarioBase =
    Date.UTC(
      ano,
      mes - 1,
      dia,
      0,
      0,
      0,
    )

  const tentativa =
    new Date(
      horarioBase,
    )

  const primeiroOffset =
    offsetFusoMs(
      tentativa,
      fusoHorario,
    )

  let resultado =
    new Date(
      horarioBase -
        primeiroOffset,
    )

  const segundoOffset =
    offsetFusoMs(
      resultado,
      fusoHorario,
    )

  if (
    segundoOffset !==
    primeiroOffset
  ) {
    resultado =
      new Date(
        horarioBase -
          segundoOffset,
      )
  }

  return resultado
}

function adicionarDiasCalendario(
  ano: number,
  mes: number,
  dia: number,
  quantidade: number,
) {
  const data =
    new Date(
      Date.UTC(
        ano,
        mes - 1,
        dia,
      ),
    )

  data.setUTCDate(
    data.getUTCDate() +
      quantidade,
  )

  return {
    ano:
      data.getUTCFullYear(),

    mes:
      data.getUTCMonth() +
      1,

    dia:
      data.getUTCDate(),
  }
}

function intervaloHoje(
  fusoHorario: string,
) {
  const agora =
    new Date()

  const partes =
    partesNoFuso(
      agora,
      fusoHorario,
    )

  const amanha =
    adicionarDiasCalendario(
      partes.ano,
      partes.mes,
      partes.dia,
      1,
    )

  return {
    agora,

    inicio:
      instanteLocalParaUtc(
        partes.ano,
        partes.mes,
        partes.dia,
        fusoHorario,
      ),

    fim:
      instanteLocalParaUtc(
        amanha.ano,
        amanha.mes,
        amanha.dia,
        fusoHorario,
      ),

    dataCalendario:
      new Date(
        Date.UTC(
          partes.ano,
          partes.mes - 1,
          partes.dia,
        ),
      ),

    partes,
  }
}

function intervaloMesAtual(
  fusoHorario: string,
) {
  const hoje =
    intervaloHoje(
      fusoHorario,
    )

  const inicio =
    instanteLocalParaUtc(
      hoje.partes.ano,
      hoje.partes.mes,
      1,
      fusoHorario,
    )

  const proximoMes =
    new Date(
      Date.UTC(
        hoje.partes.ano,
        hoje.partes.mes,
        1,
      ),
    )

  const fim =
    instanteLocalParaUtc(
      proximoMes.getUTCFullYear(),
      proximoMes.getUTCMonth() +
        1,
      1,
      fusoHorario,
    )

  return {
    inicio,
    fim,
  }
}

function parseDataTexto(
  valor: string,
) {
  const partes =
    valor.split('-')

  return {
    ano:
      Number(
        partes[0],
      ),

    mes:
      Number(
        partes[1],
      ),

    dia:
      Number(
        partes[2],
      ),
  }
}

function periodoConsulta(
  fusoHorario: string,
  filtros: PeriodoRelatorioQuery,
  padrao:
    | 'MES_ATUAL'
    | 'ULTIMOS_30_DIAS',
) {
  const hoje =
    intervaloHoje(
      fusoHorario,
    )

  let inicio: Date
  let fim: Date

  if (
    filtros.dataInicio
  ) {
    const data =
      parseDataTexto(
        filtros.dataInicio,
      )

    inicio =
      instanteLocalParaUtc(
        data.ano,
        data.mes,
        data.dia,
        fusoHorario,
      )
  } else if (
    padrao ===
    'MES_ATUAL'
  ) {
    inicio =
      intervaloMesAtual(
        fusoHorario,
      ).inicio
  } else {
    const inicioCalendario =
      adicionarDiasCalendario(
        hoje.partes.ano,
        hoje.partes.mes,
        hoje.partes.dia,
        -29,
      )

    inicio =
      instanteLocalParaUtc(
        inicioCalendario.ano,
        inicioCalendario.mes,
        inicioCalendario.dia,
        fusoHorario,
      )
  }

  if (
    filtros.dataFim
  ) {
    const data =
      parseDataTexto(
        filtros.dataFim,
      )

    const diaSeguinte =
      adicionarDiasCalendario(
        data.ano,
        data.mes,
        data.dia,
        1,
      )

    fim =
      instanteLocalParaUtc(
        diaSeguinte.ano,
        diaSeguinte.mes,
        diaSeguinte.dia,
        fusoHorario,
      )
  } else if (
    padrao ===
    'MES_ATUAL'
  ) {
    fim =
      intervaloMesAtual(
        fusoHorario,
      ).fim
  } else {
    fim =
      hoje.fim
  }

  return {
    inicio,
    fim,
  }
}

function formatarDiaNoFuso(
  data: Date,
  fusoHorario: string,
): string {
  const partes =
    partesNoFuso(
      data,
      fusoHorario,
    )

  return [
    partes.ano
      .toString()
      .padStart(
        4,
        '0',
      ),

    partes.mes
      .toString()
      .padStart(
        2,
        '0',
      ),

    partes.dia
      .toString()
      .padStart(
        2,
        '0',
      ),
  ].join('-')
}

async function obterAcademia(
  academiaId: string,
) {
  const academia =
    await prisma.academia.findUnique({
      where: {
        id:
          academiaId,
      },

      select: {
        id: true,
        nome: true,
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

  return academia
}

async function buscarBaseRisco(
  academiaId: string,
  alunoId?: string,
  db: Pick<typeof prisma, 'aluno'> = prisma,
): Promise<AlunoBaseRisco[]> {
  const inicio30Dias =
    new Date(
      Date.now() -
        30 *
          UM_DIA_MS,
    )

  return db.aluno.findMany({
    where: {
      academiaId,
      ...(alunoId ? { id: alunoId } : {}),
      status:
        'ATIVO',
    },

    select: {
      id: true,
      matricula: true,
      matriculadoEm: true,

      membro: {
        select: {
          usuario: {
            select: {
              id: true,
              nome: true,
              email: true,
            },
          },
        },
      },

      frequencias: {
        orderBy: {
          entradaEm:
            'desc',
        },

        take: 1,

        select: {
          entradaEm:
            true,
        },
      },

      _count: {
        select: {
          frequencias: {
            where: {
              entradaEm: {
                gte:
                  inicio30Dias,
              },
            },
          },

          execucoesTreino: {
            where: {
              status:
                'CONCLUIDO',

              finalizadoEm: {
                gte:
                  inicio30Dias,
              },
            },
          },
        },
      },
    },
  })
}

function calcularRiscoAluno(
  aluno: AlunoBaseRisco,
  agora: Date,
) {
  let score = 0

  const motivos:
    string[] = []

  const diasDesdeMatricula =
    diferencaDias(
      aluno.matriculadoEm,
      agora,
    )

  const ultimaFrequencia =
    aluno.frequencias.at(
      0,
    )?.entradaEm ??
    null

  let diasSemFrequencia:
    number | null =
      null

  if (
    !ultimaFrequencia
  ) {
    diasSemFrequencia =
      diasDesdeMatricula

    if (
      diasDesdeMatricula <=
      7
    ) {
      score += 15

      motivos.push(
        'Aluno novo ainda sem primeira frequência.',
      )
    } else if (
      diasDesdeMatricula <=
      14
    ) {
      score += 40

      motivos.push(
        'Aluno ainda não registrou frequência.',
      )
    } else {
      score += 70

      motivos.push(
        'Aluno está há mais de 14 dias sem qualquer frequência.',
      )
    }
  } else {
    diasSemFrequencia =
      diferencaDias(
        ultimaFrequencia,
        agora,
      )

    if (
      diasSemFrequencia >=
      21
    ) {
      score += 70

      motivos.push(
        'Mais de 21 dias sem frequentar a academia.',
      )
    } else if (
      diasSemFrequencia >=
      14
    ) {
      score += 50

      motivos.push(
        'Entre 14 e 20 dias sem frequência.',
      )
    } else if (
      diasSemFrequencia >=
      7
    ) {
      score += 25

      motivos.push(
        'Mais de 7 dias sem frequência.',
      )
    }
  }

  if (
    diasDesdeMatricula >
      7 &&
    aluno._count
      .frequencias <=
      1
  ) {
    score += 15

    motivos.push(
      'Frequência muito baixa nos últimos 30 dias.',
    )
  } else if (
    diasDesdeMatricula >
      14 &&
    aluno._count
      .frequencias <=
      3
  ) {
    score += 10

    motivos.push(
      'Poucas visitas nos últimos 30 dias.',
    )
  }

  if (
    diasDesdeMatricula >
      14 &&
    aluno._count
      .execucoesTreino ===
      0
  ) {
    score += 10

    motivos.push(
      'Nenhum treino concluído nos últimos 30 dias.',
    )
  }

  score =
    Math.min(
      score,
      100,
    )

  let nivel:
    NivelRisco =
      'BAIXO'

  if (
    score >= 60
  ) {
    nivel =
      'ALTO'
  } else if (
    score >= 30
  ) {
    nivel =
      'MEDIO'
  }

  return {
    aluno: {
      id:
        aluno.id,

      matricula:
        aluno.matricula,

      nome:
        aluno.membro
          .usuario.nome,

      email:
        aluno.membro
          .usuario.email,

      matriculadoEm:
        aluno.matriculadoEm,
    },

    score,
    nivel,

    ultimoCheckinEm:
      ultimaFrequencia,

    diasSemFrequencia,

    frequenciasUltimos30Dias:
      aluno._count
        .frequencias,

    treinosConcluidosUltimos30Dias:
      aluno._count
        .execucoesTreino,

    motivos,
  }
}

export async function riscoParaAcompanhamento(academiaId: string, alunoId: string, db: Pick<typeof prisma, 'aluno'>) {
  const [aluno] = await buscarBaseRisco(academiaId, alunoId, db)
  if (!aluno) throw new AppError('Aluno ativo não encontrado.', 404, 'ALUNO_NAO_ENCONTRADO')
  const calculadoEm = new Date()
  const risco = calcularRiscoAluno(aluno, calculadoEm)
  return {
    nivel: risco.nivel, score: risco.score, motivos: risco.motivos, calculadoEm: calculadoEm.toISOString(),
    versaoRegra: 'retencao-v1', ultimoCheckinEm: risco.ultimoCheckinEm?.toISOString() ?? null,
    frequencias30d: risco.frequenciasUltimos30Dias, treinos30d: risco.treinosConcluidosUltimos30Dias,
    episodio: 'v1/' + (risco.ultimoCheckinEm ?? aluno.matriculadoEm).toISOString(),
  }
}

async function calcularRiscos(
  academiaId: string,
) {
  const alunos =
    await buscarBaseRisco(
      academiaId,
    )

  const agora =
    new Date()

  return alunos
    .map(
      (aluno) =>
        calcularRiscoAluno(
          aluno,
          agora,
        ),
    )
    .sort(
      (
        primeiro,
        segundo,
      ) =>
        segundo.score -
        primeiro.score,
    )
}

export async function obterResumoDashboard(
  academiaId: string,
) {
  const academia =
    await obterAcademia(
      academiaId,
    )

  const hoje =
    intervaloHoje(
      academia.fusoHorario,
    )

  const mes =
    intervaloMesAtual(
      academia.fusoHorario,
    )

  const [
    alunosAtivos,
    presencasHoje,
    mensalidadesPendentes,
    receitaMes,
    matriculasAtivas,
    planosAtivos,
    treinosConcluidosMes,
    avaliacoesMes,
    riscos,
  ] =
    await Promise.all([
      prisma.aluno.count({
        where: {
          academiaId,
          status:
            'ATIVO',
        },
      }),

      prisma.frequencia.count({
        where: {
          academiaId,

          entradaEm: {
            gte:
              hoje.inicio,

            lt:
              hoje.fim,
          },
        },
      }),

      prisma.matricula.count({
        where: {
          academiaId,

          status:
            'ATIVA',

          proximaCobrancaEm: {
            lte:
              hoje.dataCalendario,
          },
        },
      }),

      prisma.pagamento.aggregate({
        where: {
          academiaId,

          status:
            'CONFIRMADO',

          pagoEm: {
            gte:
              mes.inicio,

            lt:
              mes.fim,
          },
        },

        _sum: {
          valorCentavos:
            true,
        },
      }),

      prisma.matricula.count({
        where: {
          academiaId,
          status:
            'ATIVA',
        },
      }),

      prisma.plano.count({
        where: {
          academiaId,
          status:
            'ATIVO',
        },
      }),

      prisma.execucaoTreino.count({
        where: {
          academiaId,

          status:
            'CONCLUIDO',

          finalizadoEm: {
            gte:
              mes.inicio,

            lt:
              mes.fim,
          },
        },
      }),

      prisma.avaliacaoFisica.count({
        where: {
          academiaId,

          criadoEm: {
            gte:
              mes.inicio,

            lt:
              mes.fim,
          },
        },
      }),

      calcularRiscos(
        academiaId,
      ),
    ])

  const riscosAltos =
    riscos.filter(
      (item) =>
        item.nivel ===
        'ALTO',
    ).length

  const riscosMedios =
    riscos.filter(
      (item) =>
        item.nivel ===
        'MEDIO',
    ).length

  return {
    academia: {
      id:
        academia.id,

      nome:
        academia.nome,
    },

    indicadores: {
      alunosAtivos,

      presencasHoje,

      mensalidadesPendentes,

      alunosEmAtencao:
        riscosAltos +
        riscosMedios,
    },

    financeiro: {
      receitaMesCentavos:
        receitaMes
          ._sum
          .valorCentavos ??
        0,
    },

    operacao: {
      matriculasAtivas,

      planosAtivos,

      treinosConcluidosMes,

      avaliacoesMes,
    },

    riscoAbandono: {
      alto:
        riscosAltos,

      medio:
        riscosMedios,

      totalEmAtencao:
        riscosAltos +
        riscosMedios,

      maioresRiscos:
        riscos
          .filter(
            (item) =>
              item.nivel !==
              'BAIXO',
          )
          .slice(
            0,
            5,
          ),
    },

    atualizadoEm:
      new Date(),
  }
}

export async function gerarRelatorioFinanceiro(
  academiaId: string,
  filtros: PeriodoRelatorioQuery,
) {
  const academia =
    await obterAcademia(
      academiaId,
    )

  const periodo =
    periodoConsulta(
      academia.fusoHorario,
      filtros,
      'MES_ATUAL',
    )

  const hoje =
    intervaloHoje(
      academia.fusoHorario,
    )

  const [
    pagamentos,
    pendencias,
  ] =
    await Promise.all([
      prisma.pagamento.findMany({
        where: {
          academiaId,

          pagoEm: {
            gte:
              periodo.inicio,

            lt:
              periodo.fim,
          },
        },

        select: {
          id: true,
          valorCentavos: true,
          formaPagamento: true,
          status: true,
          pagoEm: true,
        },

        orderBy: {
          pagoEm:
            'asc',
        },
      }),

      prisma.matricula.findMany({
        where: {
          academiaId,

          status:
            'ATIVA',

          proximaCobrancaEm: {
            lte:
              hoje.dataCalendario,
          },
        },

        select: {
          id: true,
          valorCentavos: true,
          periodicidade: true,
          proximaCobrancaEm: true,

          plano: {
            select: {
              id: true,
              nome: true,
            },
          },

          aluno: {
            select: {
              id: true,
              matricula: true,

              membro: {
                select: {
                  usuario: {
                    select: {
                      nome: true,
                      email: true,
                    },
                  },
                },
              },
            },
          },
        },

        orderBy: {
          proximaCobrancaEm:
            'asc',
        },

        take: 100,
      }),
    ])

  const confirmados =
    pagamentos.filter(
      (pagamento) =>
        pagamento.status ===
        'CONFIRMADO',
    )

  const estornados =
    pagamentos.filter(
      (pagamento) =>
        pagamento.status ===
        'ESTORNADO',
    )

  const receitaCentavos =
    confirmados.reduce(
      (
        total,
        pagamento,
      ) =>
        total +
        pagamento.valorCentavos,
      0,
    )

  const estornadoCentavos =
    estornados.reduce(
      (
        total,
        pagamento,
      ) =>
        total +
        pagamento.valorCentavos,
      0,
    )

  const formas =
    new Map<
      string,
      {
        quantidade: number
        valorCentavos: number
      }
    >()

  const dias =
    new Map<
      string,
      {
        quantidade: number
        valorCentavos: number
      }
    >()

  for (
    const pagamento
    of confirmados
  ) {
    const atualForma =
      formas.get(
        pagamento.formaPagamento,
      ) ?? {
        quantidade: 0,
        valorCentavos: 0,
      }

    atualForma.quantidade +=
      1

    atualForma.valorCentavos +=
      pagamento.valorCentavos

    formas.set(
      pagamento.formaPagamento,
      atualForma,
    )

    const dia =
      formatarDiaNoFuso(
        pagamento.pagoEm,
        academia.fusoHorario,
      )

    const atualDia =
      dias.get(
        dia,
      ) ?? {
        quantidade: 0,
        valorCentavos: 0,
      }

    atualDia.quantidade +=
      1

    atualDia.valorCentavos +=
      pagamento.valorCentavos

    dias.set(
      dia,
      atualDia,
    )
  }

  const valorPendenteCentavos =
    pendencias.reduce(
      (
        total,
        matricula,
      ) =>
        total +
        matricula.valorCentavos,
      0,
    )

  return {
    periodo: {
      inicio:
        periodo.inicio,

      fimExclusivo:
        periodo.fim,
    },

    resumo: {
      pagamentosConfirmados:
        confirmados.length,

      receitaCentavos,

      pagamentosEstornados:
        estornados.length,

      valorEstornadoCentavos:
        estornadoCentavos,

      mensalidadesPendentes:
        pendencias.length,

      valorPendenteCentavos,
    },

    porFormaPagamento:
      Array.from(
        formas.entries(),
      ).map(
        ([
          formaPagamento,
          valores,
        ]) => ({
          formaPagamento,
          ...valores,
        }),
      ),

    receitaPorDia:
      Array.from(
        dias.entries(),
      ).map(
        ([
          data,
          valores,
        ]) => ({
          data,
          ...valores,
        }),
      ),

    pendencias:
      pendencias.map(
        (matricula) => ({
          matriculaId:
            matricula.id,

          aluno: {
            id:
              matricula.aluno.id,

            matricula:
              matricula.aluno
                .matricula,

            nome:
              matricula.aluno
                .membro
                .usuario
                .nome,

            email:
              matricula.aluno
                .membro
                .usuario
                .email,
          },

          plano:
            matricula.plano,

          periodicidade:
            matricula.periodicidade,

          valorCentavos:
            matricula.valorCentavos,

          vencimento:
            matricula.proximaCobrancaEm,

          diasEmAtraso:
            diferencaDias(
              matricula.proximaCobrancaEm,
              hoje.dataCalendario,
            ),
        }),
      ),
  }
}

export async function gerarRelatorioFrequencia(
  academiaId: string,
  filtros: PeriodoRelatorioQuery,
) {
  const academia =
    await obterAcademia(
      academiaId,
    )

  const periodo =
    periodoConsulta(
      academia.fusoHorario,
      filtros,
      'ULTIMOS_30_DIAS',
    )

  const [
    frequencias,
    alunosAtivos,
  ] =
    await Promise.all([
      prisma.frequencia.findMany({
        where: {
          academiaId,

          entradaEm: {
            gte:
              periodo.inicio,

            lt:
              periodo.fim,
          },
        },

        select: {
          id: true,
          tipo: true,
          entradaEm: true,

          aluno: {
            select: {
              id: true,
              matricula: true,

              membro: {
                select: {
                  usuario: {
                    select: {
                      nome: true,
                      email: true,
                    },
                  },
                },
              },
            },
          },
        },

        orderBy: {
          entradaEm:
            'asc',
        },
      }),

      prisma.aluno.count({
        where: {
          academiaId,
          status:
            'ATIVO',
        },
      }),
    ])

  const alunosUnicos =
    new Set<string>()

  let entradasQr = 0
  let entradasManuais = 0

  const dias =
    new Map<
      string,
      number
    >()

  const ranking =
    new Map<
      string,
      {
        id: string
        matricula: string
        nome: string
        email: string
        presencas: number
      }
    >()

  for (
    const frequencia
    of frequencias
  ) {
    alunosUnicos.add(
      frequencia.aluno.id,
    )

    if (
      frequencia.tipo ===
      'QR'
    ) {
      entradasQr += 1
    } else {
      entradasManuais += 1
    }

    const dia =
      formatarDiaNoFuso(
        frequencia.entradaEm,
        academia.fusoHorario,
      )

    dias.set(
      dia,
      (
        dias.get(
          dia,
        ) ??
        0
      ) + 1,
    )

    const atual =
      ranking.get(
        frequencia.aluno.id,
      ) ?? {
        id:
          frequencia.aluno.id,

        matricula:
          frequencia.aluno
            .matricula,

        nome:
          frequencia.aluno
            .membro
            .usuario
            .nome,

        email:
          frequencia.aluno
            .membro
            .usuario
            .email,

        presencas:
          0,
      }

    atual.presencas +=
      1

    ranking.set(
      frequencia.aluno.id,
      atual,
    )
  }

  return {
    periodo: {
      inicio:
        periodo.inicio,

      fimExclusivo:
        periodo.fim,
    },

    resumo: {
      totalPresencas:
        frequencias.length,

      alunosComPresenca:
        alunosUnicos.size,

      alunosAtivos,

      participacaoPercentual:
        alunosAtivos >
        0
          ? Number(
              (
                (
                  alunosUnicos.size /
                  alunosAtivos
                ) *
                100
              ).toFixed(
                2,
              ),
            )
          : 0,

      entradasQr,

      entradasManuais,
    },

    presencasPorDia:
      Array.from(
        dias.entries(),
      ).map(
        ([
          data,
          quantidade,
        ]) => ({
          data,
          quantidade,
        }),
      ),

    alunosMaisFrequentes:
      Array.from(
        ranking.values(),
      )
        .sort(
          (
            primeiro,
            segundo,
          ) =>
            segundo.presencas -
            primeiro.presencas,
        )
        .slice(
          0,
          10,
        ),
  }
}

export async function gerarRelatorioRiscoAbandono(
  academiaId: string,
  filtros: RiscoAbandonoQuery,
) {
  const riscos =
    await calcularRiscos(
      academiaId,
    )

  const resumo = {
    baixo:
      riscos.filter(
        (item) =>
          item.nivel ===
          'BAIXO',
      ).length,

    medio:
      riscos.filter(
        (item) =>
          item.nivel ===
          'MEDIO',
      ).length,

    alto:
      riscos.filter(
        (item) =>
          item.nivel ===
          'ALTO',
      ).length,
  }

  let filtrados =
    riscos

  if (
    filtros.nivel
  ) {
    filtrados =
      filtrados.filter(
        (item) =>
          item.nivel ===
          filtros.nivel,
      )
  }

  if (
    filtros.busca
  ) {
    const busca =
      filtros.busca
        .toLocaleLowerCase(
          'pt-BR',
        )

    filtrados =
      filtrados.filter(
        (item) =>
          item.aluno.nome
            .toLocaleLowerCase(
              'pt-BR',
            )
            .includes(
              busca,
            ) ||
          item.aluno.email
            .toLocaleLowerCase(
              'pt-BR',
            )
            .includes(
              busca,
            ) ||
          item.aluno.matricula
            .toLocaleLowerCase(
              'pt-BR',
            )
            .includes(
              busca,
            ),
      )
  }

  const total =
    filtrados.length

  const inicio =
    (
      filtros.pagina -
      1
    ) *
    filtros.limite

  const alunos =
    filtrados.slice(
      inicio,
      inicio +
        filtros.limite,
    )

  return {
    metodologia: {
      tipo:
        'HEURISTICA',

      escala:
        '0_A_100',

      classificacao: {
        baixo:
          '0 a 29',

        medio:
          '30 a 59',

        alto:
          '60 a 100',
      },

      fatores: [
        'Dias desde a última frequência',
        'Quantidade de frequências nos últimos 30 dias',
        'Treinos concluídos nos últimos 30 dias',
        'Tempo desde a matrícula',
      ],
    },

    resumo: {
      ...resumo,

      total:
        riscos.length,

      emAtencao:
        resumo.medio +
        resumo.alto,
    },

    alunos,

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