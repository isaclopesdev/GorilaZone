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

const medidaSchema = z
  .number()
  .min(0)
  .max(1000)

const percentualSchema = z
  .number()
  .min(0)
  .max(100)

const observacoesSchema = z.preprocess(
  normalizarOpcional,
  z
    .string()
    .trim()
    .max(3000)
    .optional(),
)

const camposAvaliacao = {
  pesoKg: z
    .number()
    .min(1)
    .max(500)
    .optional(),

  alturaCm: z
    .number()
    .min(50)
    .max(300)
    .optional(),

  gorduraPercentual:
    percentualSchema.optional(),

  massaMuscularKg: z
    .number()
    .min(0)
    .max(500)
    .optional(),

  cinturaCm:
    medidaSchema.optional(),

  quadrilCm:
    medidaSchema.optional(),

  peitoralCm:
    medidaSchema.optional(),

  bracoDireitoCm:
    medidaSchema.optional(),

  bracoEsquerdoCm:
    medidaSchema.optional(),

  coxaDireitaCm:
    medidaSchema.optional(),

  coxaEsquerdaCm:
    medidaSchema.optional(),

  panturrilhaDireitaCm:
    medidaSchema.optional(),

  panturrilhaEsquerdaCm:
    medidaSchema.optional(),

  observacoes:
    observacoesSchema,
}

export const criarAvaliacaoSchema = z
  .object({
    alunoId: z
      .string()
      .uuid(
        'O identificador do aluno é inválido.',
      ),

    avaliadoEm:
      dataSchema,

    ...camposAvaliacao,
  })
  .strict()

export const listarAvaliacoesQuerySchema =
  z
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

      alunoId: z
        .string()
        .uuid()
        .optional(),

      busca: z.preprocess(
        normalizarOpcional,
        z
          .string()
          .trim()
          .max(160)
          .optional(),
      ),

      dataInicio:
        dataSchema,

      dataFim:
        dataSchema,
    })
    .strict()
    .refine(
      (dados) =>
        !dados.dataInicio ||
        !dados.dataFim ||
        dados.dataFim.getTime() >=
          dados.dataInicio.getTime(),
      {
        message:
          'A data final deve ser igual ou posterior à inicial.',
        path: [
          'dataFim',
        ],
      },
    )

export const avaliacaoIdParamsSchema =
  z
    .object({
      avaliacaoId: z
        .string()
        .uuid(
          'O identificador da avaliação é inválido.',
        ),
    })
    .strict()

export const atualizarAvaliacaoSchema =
  z
    .object({
      avaliadoEm:
        dataSchema,

      ...camposAvaliacao,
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

export type CriarAvaliacaoInput =
  z.infer<
    typeof criarAvaliacaoSchema
  >

export type ListarAvaliacoesQuery =
  z.infer<
    typeof listarAvaliacoesQuerySchema
  >

export type AtualizarAvaliacaoInput =
  z.infer<
    typeof atualizarAvaliacaoSchema
  >