import { z } from 'zod'

function normalizarOpcional(
  valor: unknown,
): unknown {
  if (
    valor === undefined ||
    valor === null
  ) {
    return undefined
  }

  if (
    typeof valor === 'string' &&
    valor.trim() === ''
  ) {
    return undefined
  }

  return valor
}

function dataValida(
  valor: string,
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false
  }

  const data =
    new Date(`${valor}T00:00:00.000Z`)

  return (
    !Number.isNaN(data.getTime()) &&
    data.toISOString().slice(0, 10) ===
      valor
  )
}

const diaSemanaSchema = z.enum([
  'SEGUNDA',
  'TERCA',
  'QUARTA',
  'QUINTA',
  'SEXTA',
  'SABADO',
  'DOMINGO',
])

const dataSchema = z.preprocess(
  normalizarOpcional,
  z
    .string()
    .refine(
      dataValida,
      'Informe uma data válida.',
    )
    .transform(
      (valor) =>
        new Date(
          `${valor}T00:00:00.000Z`,
        ),
    )
    .optional(),
)

const textoOpcional = (
  maximo: number,
) =>
  z.preprocess(
    normalizarOpcional,
    z
      .string()
      .trim()
      .max(maximo)
      .optional(),
  )

const exercicioSchema = z
  .object({
    nome: z
      .string()
      .trim()
      .min(2)
      .max(160),

    grupoMuscular:
      textoOpcional(100),

    series: z
      .number()
      .int()
      .min(1)
      .max(20),

    repeticoes: z
      .string()
      .trim()
      .min(1)
      .max(50),

    cargaKg: z
      .number()
      .min(0)
      .max(2000)
      .optional(),

    descansoSegundos: z
      .number()
      .int()
      .min(0)
      .max(3600)
      .optional(),

    observacoes:
      textoOpcional(1000),
  })
  .strict()

export const criarTreinoSchema = z
  .object({
    alunoId: z
      .string()
      .uuid(),

    nome: z
      .string()
      .trim()
      .min(2)
      .max(120),

    objetivo:
      textoOpcional(200),

    descricao:
      textoOpcional(2000),

    diasSemana: z
      .array(diaSemanaSchema)
      .min(
        1,
        'Informe pelo menos um dia da semana.',
      ),

    inicioEm:
      dataSchema,

    fimEm:
      dataSchema,

    exercicios: z
      .array(exercicioSchema)
      .min(
        1,
        'Informe pelo menos um exercício.',
      )
      .max(100),
  })
  .strict()
  .refine(
    (dados) =>
      !dados.inicioEm ||
      !dados.fimEm ||
      dados.fimEm.getTime() >=
        dados.inicioEm.getTime(),
    {
      message:
        'A data final deve ser igual ou posterior à inicial.',
      path: ['fimEm'],
    },
  )

export const listarTreinosQuerySchema = z
  .object({
    pagina: z.coerce
      .number()
      .int()
      .min(1)
      .default(1),

    limite: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(20),

    busca:
      textoOpcional(160),

    alunoId: z
      .string()
      .uuid()
      .optional(),

    status: z
      .enum([
        'ATIVO',
        'INATIVO',
      ])
      .optional(),
  })
  .strict()

export const treinoIdParamsSchema = z
  .object({
    treinoId: z
      .string()
      .uuid(),
  })
  .strict()

export const execucaoIdParamsSchema = z
  .object({
    execucaoId: z
      .string()
      .uuid(),
  })
  .strict()

export const atualizarTreinoSchema = z
  .object({
    nome: z
      .string()
      .trim()
      .min(2)
      .max(120)
      .optional(),

    objetivo:
      textoOpcional(200),

    descricao:
      textoOpcional(2000),

    diasSemana: z
      .array(diaSemanaSchema)
      .min(1)
      .optional(),

    inicioEm:
      dataSchema,

    fimEm:
      dataSchema,

    exercicios: z
      .array(exercicioSchema)
      .min(1)
      .max(100)
      .optional(),
  })
  .strict()
  .refine(
    (dados) =>
      Object.values(dados).some(
        (valor) =>
          valor !== undefined,
      ),
    {
      message:
        'Informe pelo menos um campo para atualizar.',
    },
  )
  .refine(
    (dados) =>
      !dados.inicioEm ||
      !dados.fimEm ||
      dados.fimEm.getTime() >=
        dados.inicioEm.getTime(),
    {
      message:
        'A data final deve ser igual ou posterior à inicial.',
      path: ['fimEm'],
    },
  )

export const atualizarStatusTreinoSchema =
  z
    .object({
      status: z.enum([
        'ATIVO',
        'INATIVO',
      ]),
    })
    .strict()

const resultadoExercicioSchema = z
  .object({
    treinoExercicioId: z
      .string()
      .uuid(),

    concluido: z
      .boolean()
      .default(true),

    seriesRealizadas: z
      .number()
      .int()
      .min(0)
      .max(100)
      .nullable()
      .optional(),

    repeticoesRealizadas: z
      .string()
      .trim()
      .max(100)
      .nullable()
      .optional(),

    cargaKg: z
      .number()
      .min(0)
      .max(2000)
      .nullable()
      .optional(),

    observacoes:
      textoOpcional(1000).nullable(),
  })
  .strict()

const atualizarProgressoExercicioSchema = z
  .object({
    treinoExercicioId: z.string().uuid(),
    concluido: z.boolean().optional(),
    seriesRealizadas: z.number().int().min(0).max(100).nullable().optional(),
    repeticoesRealizadas: z.string().trim().min(1).max(100).nullable().optional(),
    cargaKg: z.number().min(0).max(2000).nullable().optional(),
    observacoes: z.string().trim().min(1).max(1000).nullable().optional(),
  })
  .strict()
  .refine(
    (dados) =>
      dados.concluido !== undefined ||
      dados.seriesRealizadas !== undefined ||
      dados.repeticoesRealizadas !== undefined ||
      dados.cargaKg !== undefined ||
      dados.observacoes !== undefined,
    {
      message: 'Informe ao menos um campo para atualizar o progresso.',
    },
  )

export const atualizarProgressoExecucaoSchema = z
  .object({
    exercicios: z
      .array(atualizarProgressoExercicioSchema)
      .min(1, 'Informe ao menos um exercício.')
      .max(100),
  })
  .strict()
  .refine(
    (dados) =>
      new Set(
        dados.exercicios.map((item) => item.treinoExercicioId),
      ).size === dados.exercicios.length,
    {
      message: 'Não informe o mesmo exercício mais de uma vez.',
    },
  )

export const cancelarExecucaoSchema = z
  .object({
    motivo: z.string().trim().min(3).max(500).optional(),
  })
  .strict()

export const finalizarExecucaoSchema =
  z
    .object({
      observacoes:
        textoOpcional(2000),

      exercicios: z
        .array(
          resultadoExercicioSchema,
        )
        .min(
          1,
          'Informe os exercícios realizados.',
        ),
    })
    .strict()

export type CriarTreinoInput =
  z.infer<
    typeof criarTreinoSchema
  >

export type ListarTreinosQuery =
  z.infer<
    typeof listarTreinosQuerySchema
  >

export type AtualizarTreinoInput =
  z.infer<
    typeof atualizarTreinoSchema
  >

export type AtualizarStatusTreinoInput =
  z.infer<
    typeof atualizarStatusTreinoSchema
  >

export type FinalizarExecucaoInput =
  z.infer<
    typeof finalizarExecucaoSchema
  >

export type AtualizarProgressoExecucaoInput =
  z.infer<typeof atualizarProgressoExecucaoSchema>

export type CancelarExecucaoInput =
  z.infer<typeof cancelarExecucaoSchema>
