import { z } from 'zod'

function normalizarCampoOpcional(
  valor: unknown,
): unknown {
  if (
    valor === null ||
    valor === undefined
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

const nomePlanoSchema = z
  .string()
  .trim()
  .min(
    2,
    'O nome do plano deve possuir pelo menos 2 caracteres.',
  )
  .max(
    120,
    'O nome do plano deve possuir no máximo 120 caracteres.',
  )

const descricaoPlanoSchema = z.preprocess(
  normalizarCampoOpcional,
  z
    .string()
    .trim()
    .max(
      1000,
      'A descrição deve possuir no máximo 1000 caracteres.',
    )
    .optional(),
)

const valorCentavosSchema = z
  .number()
  .int(
    'O valor deve ser informado em centavos.',
  )
  .min(
    0,
    'O valor do plano não pode ser negativo.',
  )
  .max(
    100_000_000,
    'O valor informado é muito alto.',
  )

const periodicidadeSchema = z.enum([
  'MENSAL',
  'TRIMESTRAL',
  'SEMESTRAL',
  'ANUAL',
])

export const criarPlanoSchema = z
  .object({
    nome: nomePlanoSchema,
    descricao: descricaoPlanoSchema,
    valorCentavos: valorCentavosSchema,
    periodicidade:
      periodicidadeSchema,
  })
  .strict()

export const listarPlanosQuerySchema = z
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

    busca: z.preprocess(
      normalizarCampoOpcional,
      z
        .string()
        .trim()
        .max(120)
        .optional(),
    ),

    status: z
      .enum([
        'ATIVO',
        'INATIVO',
      ])
      .optional(),

    periodicidade:
      periodicidadeSchema.optional(),
  })
  .strict()

export const planoIdParamsSchema = z
  .object({
    planoId: z
      .string()
      .uuid(
        'O identificador do plano é inválido.',
      ),
  })
  .strict()

export const atualizarPlanoSchema = z
  .object({
    nome:
      nomePlanoSchema.optional(),

    descricao:
      descricaoPlanoSchema.nullable().optional(),

    valorCentavos:
      valorCentavosSchema.optional(),

    periodicidade:
      periodicidadeSchema.optional(),
  })
  .strict()
  .refine(
    (dados) =>
      Object.values(dados).some(
        (valor) => valor !== undefined,
      ),
    {
      message:
        'Informe pelo menos um campo para atualizar.',
    },
  )

export const atualizarStatusPlanoSchema = z
  .object({
    status: z.enum([
      'ATIVO',
      'INATIVO',
    ]),
  })
  .strict()

export type CriarPlanoInput =
  z.infer<typeof criarPlanoSchema>

export type ListarPlanosQuery =
  z.infer<typeof listarPlanosQuerySchema>

export type AtualizarPlanoInput =
  z.infer<typeof atualizarPlanoSchema>

export type AtualizarStatusPlanoInput =
  z.infer<
    typeof atualizarStatusPlanoSchema
  >