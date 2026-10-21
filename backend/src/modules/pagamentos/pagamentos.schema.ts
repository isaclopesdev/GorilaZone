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

function competenciaValida(
  valor: string,
): boolean {
  if (!/^\d{4}-\d{2}$/.test(valor)) {
    return false
  }

  const [anoTexto, mesTexto] =
    valor.split('-')

  const ano = Number(anoTexto)
  const mes = Number(mesTexto)

  return (
    ano >= 2000 &&
    mes >= 1 &&
    mes <= 12
  )
}

const formaPagamentoSchema = z.enum([
  'DINHEIRO',
  'PIX',
  'CARTAO_DEBITO',
  'CARTAO_CREDITO',
  'TRANSFERENCIA',
  'BOLETO',
  'OUTRO',
])

const valorCentavosSchema = z
  .number()
  .int(
    'O valor deve ser informado em centavos.',
  )
  .min(
    1,
    'O pagamento deve possuir valor maior que zero.',
  )
  .max(
    100_000_000,
    'O valor informado é muito alto.',
  )

const dataOpcionalSchema = z.preprocess(
  normalizarOpcional,
  z
    .string()
    .refine(
      dataValida,
      'A data informada é inválida.',
    )
    .transform(
      (valor) =>
        new Date(
          `${valor}T00:00:00.000Z`,
        ),
    )
    .optional(),
)

const competenciaSchema = z.preprocess(
  normalizarOpcional,
  z
    .string()
    .trim()
    .refine(
      competenciaValida,
      'A competência deve estar no formato AAAA-MM.',
    )
    .transform((valor) => {
      return new Date(
        `${valor}-01T00:00:00.000Z`,
      )
    })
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

export const criarPagamentoSchema =
  z
    .object({
      matriculaId: z
        .string()
        .uuid(
          'O identificador da matrícula é inválido.',
        ),

      valorCentavos:
        valorCentavosSchema.optional(),

      formaPagamento:
        formaPagamentoSchema,

      pagoEm:
        dataOpcionalSchema,

      competencia:
        competenciaSchema,

      referencia:
        textoOpcional(120),

      observacoes:
        textoOpcional(1000),
    })
    .strict()

export const listarPagamentosQuerySchema =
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

      busca: textoOpcional(160),

      status: z
        .enum([
          'CONFIRMADO',
          'ESTORNADO',
        ])
        .optional(),

      formaPagamento:
        formaPagamentoSchema.optional(),

      matriculaId: z
        .string()
        .uuid()
        .optional(),

      alunoId: z
        .string()
        .uuid()
        .optional(),

      dataInicio:
        dataOpcionalSchema,

      dataFim:
        dataOpcionalSchema,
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
          'A data final deve ser igual ou posterior à data inicial.',
        path: ['dataFim'],
      },
    )

export const pagamentoIdParamsSchema =
  z
    .object({
      pagamentoId: z
        .string()
        .uuid(
          'O identificador do pagamento é inválido.',
        ),
    })
    .strict()

export const estornarPagamentoSchema =
  z
    .object({
      motivo: z
        .string()
        .trim()
        .min(
          3,
          'Informe o motivo do estorno.',
        )
        .max(
          500,
          'O motivo do estorno deve possuir no máximo 500 caracteres.',
        ),
    })
    .strict()

export type CriarPagamentoInput =
  z.infer<
    typeof criarPagamentoSchema
  >

export type ListarPagamentosQuery =
  z.infer<
    typeof listarPagamentosQuerySchema
  >

export type EstornarPagamentoInput =
  z.infer<
    typeof estornarPagamentoSchema
  >