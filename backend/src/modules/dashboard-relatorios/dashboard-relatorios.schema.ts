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
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(
      valor,
    )
  ) {
    return false
  }

  const data =
    new Date(
      `${valor}T00:00:00.000Z`,
    )

  return (
    !Number.isNaN(
      data.getTime(),
    ) &&
    data
      .toISOString()
      .slice(0, 10) ===
      valor
  )
}

const dataConsultaSchema =
  z.preprocess(
    normalizarOpcional,
    z
      .string()
      .refine(
        dataValida,
        'Informe uma data válida.',
      )
      .optional(),
  )

export const periodoRelatorioSchema =
  z
    .object({
      dataInicio:
        dataConsultaSchema,

      dataFim:
        dataConsultaSchema,
    })
    .strict()
    .refine(
      (dados) =>
        !dados.dataInicio ||
        !dados.dataFim ||
        dados.dataFim >=
          dados.dataInicio,
      {
        message:
          'A data final deve ser igual ou posterior à data inicial.',
        path: [
          'dataFim',
        ],
      },
    )

export const riscoAbandonoQuerySchema =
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

      nivel: z
        .enum([
          'BAIXO',
          'MEDIO',
          'ALTO',
        ])
        .optional(),

      busca: z.preprocess(
        normalizarOpcional,
        z
          .string()
          .trim()
          .max(160)
          .optional(),
      ),
    })
    .strict()

export type PeriodoRelatorioQuery =
  z.infer<
    typeof periodoRelatorioSchema
  >

export type RiscoAbandonoQuery =
  z.infer<
    typeof riscoAbandonoQuerySchema
  >