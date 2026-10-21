import 'dotenv/config'

import { PrismaPg } from '@prisma/adapter-pg'

import { criarHashSenha } from '../src/lib/password.js'
import { PrismaClient } from '../src/generated/prisma/client.js'

const databaseUrl =
  process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL não configurada.',
  )
}

const adapter =
  new PrismaPg({
    connectionString:
      databaseUrl,
  })

const prisma =
  new PrismaClient({
    adapter,
  })

const SENHA_DEMO =
  'Gorila@2026'

const SLUG_DEMO =
  'gorilazone-demo'

const agora =
  new Date()

function diasAtras(
  quantidade: number,
): Date {
  const data =
    new Date(agora)

  data.setDate(
    data.getDate() -
      quantidade,
  )

  return data
}

function diasDepois(
  quantidade: number,
): Date {
  const data =
    new Date(agora)

  data.setDate(
    data.getDate() +
      quantidade,
  )

  return data
}

function horasDepois(
  data: Date,
  horas: number,
): Date {
  return new Date(
    data.getTime() +
      horas *
        60 *
        60 *
        1000,
  )
}

function competenciaAtual(): Date {
  return new Date(
    Date.UTC(
      agora.getUTCFullYear(),
      agora.getUTCMonth(),
      1,
    ),
  )
}

async function limparDemo() {
  const academia =
    await prisma.academia.findUnique({
      where: {
        slug:
          SLUG_DEMO,
      },

      select: {
        id: true,

        membros: {
          select: {
            usuarioId:
              true,
          },
        },
      },
    })

  if (!academia) {
    return
  }

  const academiaId =
    academia.id

  const usuarioIds =
    academia.membros.map(
      (membro) =>
        membro.usuarioId,
    )

  console.log(
    'Removendo demonstração anterior...',
  )

  await prisma.notificacaoDestinatario.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.notificacao.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.frequencia.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.avaliacaoFisica.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.execucaoTreino.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.treino.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.pagamento.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.matricula.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.plano.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.professor.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.aluno.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.conviteAcademia.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.membroAcademia.deleteMany({
    where: {
      academiaId,
    },
  })

  await prisma.academia.delete({
    where: {
      id:
        academiaId,
    },
  })

  if (
    usuarioIds.length >
    0
  ) {
    await prisma.usuario.deleteMany({
      where: {
        id: {
          in:
            usuarioIds,
        },
      },
    })
  }
}

async function main() {
  await limparDemo()

  console.log(
    'Criando academia de demonstração...',
  )

  const senhaHash =
    await criarHashSenha(
      SENHA_DEMO,
    )

  const academia =
    await prisma.academia.create({
      data: {
        nome:
          'GorilaZone Performance',

        slug:
          SLUG_DEMO,

        email:
          'contato.demo@gorilazone.com',

        telefone:
          '(11) 4002-8922',

        fusoHorario:
          'America/Sao_Paulo',

        status:
          'ATIVA',
      },
    })

  async function criarMembro(
    nome: string,
    email: string,
    papel:
      | 'PROPRIETARIO'
      | 'ADMINISTRADOR'
      | 'RECEPCIONISTA'
      | 'PROFESSOR'
      | 'ALUNO',
  ) {
    const usuario =
      await prisma.usuario.create({
        data: {
          nome,
          email,
          senhaHash,

          status:
            'ATIVO',

          emailVerificadoEm:
            agora,
        },
      })

    const membro =
      await prisma.membroAcademia.create({
        data: {
          academiaId:
            academia.id,

          usuarioId:
            usuario.id,

          papel,

          status:
            'ATIVO',

          entrouEm:
            diasAtras(
              120,
            ),
        },
      })

    return {
      usuario,
      membro,
    }
  }

  console.log(
    'Criando equipe...',
  )

  const proprietario =
    await criarMembro(
      'Lucas Almeida',
      'proprietario.demo@gorilazone.com',
      'PROPRIETARIO',
    )

  const admin =
    await criarMembro(
      'Marina Costa',
      'admin.demo@gorilazone.com',
      'ADMINISTRADOR',
    )

  const recepcao =
    await criarMembro(
      'Beatriz Souza',
      'recepcao.demo@gorilazone.com',
      'RECEPCIONISTA',
    )

  const professor =
    await criarMembro(
      'Rafael Martins',
      'professor.demo@gorilazone.com',
      'PROFESSOR',
    )

  await prisma.professor.create({
    data: {
      academiaId:
        academia.id,

      membroId:
        professor.membro.id,

      cref:
        'CREF-DEMO-001',

      especialidades: [
        'Musculação',
        'Hipertrofia',
        'Condicionamento físico',
      ],

      observacoes:
        'Professor demonstrativo do GorilaZone.',
    },
  })

  async function criarAluno(
    nome: string,
    email: string,
    matricula: string,
    matriculadoHaDias: number,
  ) {
    const conta =
      await criarMembro(
        nome,
        email,
        'ALUNO',
      )

    const aluno =
      await prisma.aluno.create({
        data: {
          academiaId:
            academia.id,

          membroId:
            conta.membro.id,

          matricula,

          status:
            'ATIVO',

          matriculadoEm:
            diasAtras(
              matriculadoHaDias,
            ),
        },
      })

    return {
      ...conta,
      aluno,
    }
  }

  console.log(
    'Criando alunos...',
  )

  const ana =
    await criarAluno(
      'Ana Ribeiro',
      'aluno.demo@gorilazone.com',
      'GZ0001',
      180,
    )

  const bruno =
    await criarAluno(
      'Bruno Lima',
      'bruno.demo@gorilazone.com',
      'GZ0002',
      150,
    )

  const carlos =
    await criarAluno(
      'Carlos Mendes',
      'carlos.demo@gorilazone.com',
      'GZ0003',
      200,
    )

  const daniela =
    await criarAluno(
      'Daniela Nunes',
      'daniela.demo@gorilazone.com',
      'GZ0004',
      5,
    )

  const eduardo =
    await criarAluno(
      'Eduardo Rocha',
      'eduardo.demo@gorilazone.com',
      'GZ0005',
      90,
    )

  const fernanda =
    await criarAluno(
      'Fernanda Alves',
      'fernanda.demo@gorilazone.com',
      'GZ0006',
      240,
    )

  console.log(
    'Criando planos...',
  )

  const planoEssencial =
    await prisma.plano.create({
      data: {
        academiaId:
          academia.id,

        nome:
          'Essencial',

        descricao:
          'Acesso completo à musculação.',

        valorCentavos:
          8990,

        periodicidade:
          'MENSAL',

        status:
          'ATIVO',
      },
    })

  const planoPerformance =
    await prisma.plano.create({
      data: {
        academiaId:
          academia.id,

        nome:
          'Performance',

        descricao:
          'Musculação, acompanhamento e avaliações físicas.',

        valorCentavos:
          12990,

        periodicidade:
          'MENSAL',

        status:
          'ATIVO',
      },
    })

  const planoPremium =
    await prisma.plano.create({
      data: {
        academiaId:
          academia.id,

        nome:
          'Premium',

        descricao:
          'Plano completo com acompanhamento personalizado.',

        valorCentavos:
          16990,

        periodicidade:
          'MENSAL',

        status:
          'ATIVO',
      },
    })

  async function criarMatricula(
    alunoId: string,
    plano: {
      id: string
      valorCentavos: number
      periodicidade:
        | 'MENSAL'
        | 'TRIMESTRAL'
        | 'SEMESTRAL'
        | 'ANUAL'
    },
    inicioHaDias: number,
    proximaCobrancaDias: number,
  ) {
    return prisma.matricula.create({
      data: {
        academiaId:
          academia.id,

        alunoId,

        planoId:
          plano.id,

        criadaPorMembroId:
          admin.membro.id,

        status:
          'ATIVA',

        valorCentavos:
          plano.valorCentavos,

        periodicidade:
          plano.periodicidade,

        inicioEm:
          diasAtras(
            inicioHaDias,
          ),

        proximaCobrancaEm:
          proximaCobrancaDias >=
          0
            ? diasDepois(
                proximaCobrancaDias,
              )
            : diasAtras(
                Math.abs(
                  proximaCobrancaDias,
                ),
              ),
      },
    })
  }

  console.log(
    'Criando matrículas...',
  )

  const matriculaAna =
    await criarMatricula(
      ana.aluno.id,
      planoPerformance,
      180,
      10,
    )

  const matriculaBruno =
    await criarMatricula(
      bruno.aluno.id,
      planoEssencial,
      150,
      -3,
    )

  const matriculaCarlos =
    await criarMatricula(
      carlos.aluno.id,
      planoPerformance,
      200,
      -8,
    )

  const matriculaDaniela =
    await criarMatricula(
      daniela.aluno.id,
      planoPremium,
      5,
      25,
    )

  const matriculaEduardo =
    await criarMatricula(
      eduardo.aluno.id,
      planoEssencial,
      90,
      -1,
    )

  const matriculaFernanda =
    await criarMatricula(
      fernanda.aluno.id,
      planoPerformance,
      240,
      12,
    )

  console.log(
    'Criando pagamentos...',
  )

  await prisma.pagamento.createMany({
    data: [
      {
        academiaId:
          academia.id,

        matriculaId:
          matriculaAna.id,

        registradoPorMembroId:
          recepcao.membro.id,

        valorCentavos:
          matriculaAna.valorCentavos,

        formaPagamento:
          'PIX',

        status:
          'CONFIRMADO',

        competenciaEm:
          competenciaAtual(),

        pagoEm:
          diasAtras(
            2,
          ),

        referencia:
          'Mensalidade atual',
      },

      {
        academiaId:
          academia.id,

        matriculaId:
          matriculaBruno.id,

        registradoPorMembroId:
          recepcao.membro.id,

        valorCentavos:
          matriculaBruno.valorCentavos,

        formaPagamento:
          'CARTAO_CREDITO',

        status:
          'CONFIRMADO',

        competenciaEm:
          competenciaAtual(),

        pagoEm:
          diasAtras(
            6,
          ),

        referencia:
          'Mensalidade atual',
      },

      {
        academiaId:
          academia.id,

        matriculaId:
          matriculaDaniela.id,

        registradoPorMembroId:
          recepcao.membro.id,

        valorCentavos:
          matriculaDaniela.valorCentavos,

        formaPagamento:
          'PIX',

        status:
          'CONFIRMADO',

        competenciaEm:
          competenciaAtual(),

        pagoEm:
          diasAtras(
            1,
          ),

        referencia:
          'Primeira mensalidade',
      },

      {
        academiaId:
          academia.id,

        matriculaId:
          matriculaFernanda.id,

        registradoPorMembroId:
          recepcao.membro.id,

        valorCentavos:
          matriculaFernanda.valorCentavos,

        formaPagamento:
          'DINHEIRO',

        status:
          'CONFIRMADO',

        competenciaEm:
          competenciaAtual(),

        pagoEm:
          diasAtras(
            9,
          ),

        referencia:
          'Mensalidade atual',
      },
    ],
  })

  await prisma.pagamento.create({
    data: {
      academiaId:
        academia.id,

      matriculaId:
        matriculaCarlos.id,

      registradoPorMembroId:
        recepcao.membro.id,

      estornadoPorMembroId:
        admin.membro.id,

      valorCentavos:
        matriculaCarlos.valorCentavos,

      formaPagamento:
        'PIX',

      status:
        'ESTORNADO',

      competenciaEm:
        competenciaAtual(),

      pagoEm:
        diasAtras(
          12,
        ),

      estornadoEm:
        diasAtras(
          11,
        ),

      motivoEstorno:
        'Pagamento duplicado durante demonstração.',

      referencia:
        'Pagamento estornado',
    },
  })

  console.log(
    'Criando fichas de treino...',
  )

  const treinoAna =
    await prisma.treino.create({
      data: {
        academiaId:
          academia.id,

        alunoId:
          ana.aluno.id,

        criadoPorMembroId:
          professor.membro.id,

        nome:
          'Treino A — Superiores',

        objetivo:
          'Hipertrofia',

        descricao:
          'Treino focado em membros superiores.',

        diasSemana: [
          'SEGUNDA',
          'QUINTA',
        ],

        inicioEm:
          diasAtras(
            30,
          ),

        status:
          'ATIVO',

        exercicios: {
          create: [
            {
              ordem: 1,
              nome:
                'Supino reto',
              grupoMuscular:
                'Peitoral',
              series: 4,
              repeticoes:
                '8-12',
              cargaKg: 30,
              descansoSegundos: 90,
            },

            {
              ordem: 2,
              nome:
                'Remada baixa',
              grupoMuscular:
                'Costas',
              series: 4,
              repeticoes:
                '10-12',
              cargaKg: 35,
              descansoSegundos: 90,
            },

            {
              ordem: 3,
              nome:
                'Desenvolvimento',
              grupoMuscular:
                'Ombros',
              series: 3,
              repeticoes:
                '10',
              cargaKg: 14,
              descansoSegundos: 60,
            },
          ],
        },
      },
    })

  const treinoFernanda =
    await prisma.treino.create({
      data: {
        academiaId:
          academia.id,

        alunoId:
          fernanda.aluno.id,

        criadoPorMembroId:
          professor.membro.id,

        nome:
          'Treino B — Inferiores',

        objetivo:
          'Força e hipertrofia',

        diasSemana: [
          'TERCA',
          'SEXTA',
        ],

        inicioEm:
          diasAtras(
            45,
          ),

        status:
          'ATIVO',

        exercicios: {
          create: [
            {
              ordem: 1,
              nome:
                'Agachamento livre',
              grupoMuscular:
                'Quadríceps',
              series: 4,
              repeticoes:
                '8-10',
              cargaKg: 45,
              descansoSegundos: 120,
            },

            {
              ordem: 2,
              nome:
                'Leg press',
              grupoMuscular:
                'Pernas',
              series: 4,
              repeticoes:
                '12',
              cargaKg: 120,
              descansoSegundos: 90,
            },

            {
              ordem: 3,
              nome:
                'Elevação pélvica',
              grupoMuscular:
                'Glúteos',
              series: 4,
              repeticoes:
                '10-12',
              cargaKg: 60,
              descansoSegundos: 90,
            },
          ],
        },
      },
    })

  async function criarExecucao(
    treinoId: string,
    alunoId: string,
    dias: number,
  ) {
    const inicio =
      diasAtras(
        dias,
      )

    await prisma.execucaoTreino.create({
      data: {
        academiaId:
          academia.id,

        treinoId,

        alunoId,

        status:
          'CONCLUIDO',

        iniciadoEm:
          inicio,

        finalizadoEm:
          horasDepois(
            inicio,
            1,
          ),
      },
    })
  }

  await criarExecucao(
    treinoAna.id,
    ana.aluno.id,
    3,
  )

  await criarExecucao(
    treinoAna.id,
    ana.aluno.id,
    8,
  )

  await criarExecucao(
    treinoAna.id,
    ana.aluno.id,
    15,
  )

  await criarExecucao(
    treinoAna.id,
    ana.aluno.id,
    22,
  )

  await criarExecucao(
    treinoFernanda.id,
    fernanda.aluno.id,
    4,
  )

  await criarExecucao(
    treinoFernanda.id,
    fernanda.aluno.id,
    11,
  )

  await criarExecucao(
    treinoFernanda.id,
    fernanda.aluno.id,
    19,
  )

  console.log(
    'Criando frequências...',
  )

  async function criarFrequencias(
    alunoId: string,
    dias: number[],
  ) {
    await prisma.frequencia.createMany({
      data:
        dias.map(
          (
            diasPassados,
            indice,
          ) => ({
            academiaId:
              academia.id,

            alunoId,

            registradoPorMembroId:
              recepcao.membro.id,

            tipo:
              indice %
                  2 ===
                0
                ? 'QR'
                : 'MANUAL',

            entradaEm:
              diasAtras(
                diasPassados,
              ),

            observacoes:
              indice %
                  2 ===
                0
                ? 'Check-in por QR Code.'
                : 'Entrada registrada pela recepção.',
          }),
        ),
    })
  }

  await criarFrequencias(
    ana.aluno.id,
    [
      1,
      3,
      6,
      9,
      12,
      15,
      20,
      26,
    ],
  )

  await criarFrequencias(
    bruno.aluno.id,
    [
      10,
      22,
    ],
  )

  await criarFrequencias(
    carlos.aluno.id,
    [
      24,
    ],
  )

  await criarFrequencias(
    fernanda.aluno.id,
    [
      2,
      5,
      8,
      13,
      18,
      23,
    ],
  )

  console.log(
    'Criando avaliações físicas...',
  )

  function calcularImc(
    peso: number,
    alturaCm: number,
  ) {
    const altura =
      alturaCm /
      100

    return Number(
      (
        peso /
        (
          altura *
          altura
        )
      ).toFixed(
        2,
      ),
    )
  }

  await prisma.avaliacaoFisica.createMany({
    data: [
      {
        academiaId:
          academia.id,

        alunoId:
          ana.aluno.id,

        avaliadoPorMembroId:
          professor.membro.id,

        pesoKg: 62,
        alturaCm: 165,

        imc:
          calcularImc(
            62,
            165,
          ),

        gorduraPercentual:
          22.5,

        massaMuscularKg:
          43.2,

        cinturaCm:
          70,

        quadrilCm:
          96,

        bracoDireitoCm:
          28,

        bracoEsquerdoCm:
          28,

        coxaDireitaCm:
          54,

        coxaEsquerdaCm:
          54,

        avaliadoEm:
          diasAtras(
            25,
          ),

        observacoes:
          'Boa evolução geral.',
      },

      {
        academiaId:
          academia.id,

        alunoId:
          ana.aluno.id,

        avaliadoPorMembroId:
          professor.membro.id,

        pesoKg: 63.1,
        alturaCm: 165,

        imc:
          calcularImc(
            63.1,
            165,
          ),

        gorduraPercentual:
          21.3,

        massaMuscularKg:
          44.5,

        cinturaCm:
          69,

        quadrilCm:
          96,

        bracoDireitoCm:
          29,

        bracoEsquerdoCm:
          29,

        coxaDireitaCm:
          55,

        coxaEsquerdaCm:
          55,

        avaliadoEm:
          diasAtras(
            3,
          ),

        observacoes:
          'Aumento de massa muscular e redução do percentual de gordura.',
      },

      {
        academiaId:
          academia.id,

        alunoId:
          fernanda.aluno.id,

        avaliadoPorMembroId:
          professor.membro.id,

        pesoKg: 68,
        alturaCm: 171,

        imc:
          calcularImc(
            68,
            171,
          ),

        gorduraPercentual:
          24,

        massaMuscularKg:
          46,

        cinturaCm:
          74,

        quadrilCm:
          101,

        avaliadoEm:
          diasAtras(
            7,
          ),

        observacoes:
          'Manter progressão de carga.',
      },
    ],
  })

  console.log(
    'Criando comunicação...',
  )

  async function criarNotificacao(
    tipo:
      | 'GERAL'
      | 'TREINO'
      | 'PAGAMENTO'
      | 'MATRICULA'
      | 'FREQUENCIA'
      | 'AVALIACAO'
      | 'SISTEMA',
    titulo: string,
    mensagem: string,
    destinatarios:
      string[],
  ) {
    const notificacao =
      await prisma.notificacao.create({
        data: {
          academiaId:
            academia.id,

          criadaPorMembroId:
            admin.membro.id,

          tipo,

          titulo,

          mensagem,
        },
      })

    await prisma.notificacaoDestinatario.createMany({
      data:
        destinatarios.map(
          (
            membroId,
          ) => ({
            academiaId:
              academia.id,

            notificacaoId:
              notificacao.id,

            membroId,
          }),
        ),
    })
  }

  const alunosMembros =
    [
      ana.membro.id,
      bruno.membro.id,
      carlos.membro.id,
      daniela.membro.id,
      eduardo.membro.id,
      fernanda.membro.id,
    ]

  await criarNotificacao(
    'GERAL',
    'Semana GorilaZone',
    'Nesta semana teremos uma programação especial de treinos e avaliações.',
    alunosMembros,
  )

  await criarNotificacao(
    'PAGAMENTO',
    'Lembrete de mensalidade',
    'Confira o vencimento da sua mensalidade no aplicativo.',
    [
      bruno.membro.id,
      carlos.membro.id,
      eduardo.membro.id,
    ],
  )

  await criarNotificacao(
    'TREINO',
    'Treino atualizado',
    'Sua ficha de treino foi atualizada pelo professor Rafael.',
    [
      ana.membro.id,
      fernanda.membro.id,
    ],
  )

  console.log('')
  console.log(
    '==========================================',
  )

  console.log(
    'GORILAZONE DEMO CRIADO COM SUCESSO',
  )

  console.log(
    '==========================================',
  )

  console.log(
    `Academia: ${academia.nome}`,
  )

  console.log(
    `Senha de todos os usuários: ${SENHA_DEMO}`,
  )

  console.log('')
  console.log(
    'PROPRIETÁRIO: proprietario.demo@gorilazone.com',
  )

  console.log(
    'ADMIN: admin.demo@gorilazone.com',
  )

  console.log(
    'RECEPÇÃO: recepcao.demo@gorilazone.com',
  )

  console.log(
    'PROFESSOR: professor.demo@gorilazone.com',
  )

  console.log(
    'ALUNO: aluno.demo@gorilazone.com',
  )

  console.log(
    '==========================================',
  )
}

main()
  .catch(
    (error) => {
      console.error(
        'Erro ao criar demonstração:',
        error,
      )

      process.exitCode = 1
    },
  )
  .finally(
    async () => {
      await prisma.$disconnect()
    },
  )