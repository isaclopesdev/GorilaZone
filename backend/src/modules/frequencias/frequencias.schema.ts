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

const dataSchema =
  z.preprocess(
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

const observacoesSchema =
  z.preprocess(
    normalizarOpcional,
    z
      .string()
      .trim()
      .max(1000)
      .optional(),
  )

export const registrarManualSchema =
  z
    .object({
      alunoId: z
        .string()
        .uuid(
          'O identificador do aluno é inválido.',
        ),

      observacoes:
        observacoesSchema,
    })
    .strict()

export const registrarQrSchema =
  z
    .object({
      token: z
        .string()
        .trim()
        .min(20)
        .max(2048),

      observacoes:
        observacoesSchema,
    })
    .strict()

export const listarFrequenciasQuerySchema =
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

      busca: z.preprocess(
        normalizarOpcional,
        z
          .string()
          .trim()
          .max(160)
          .optional(),
      ),

      alunoId: z
        .string()
        .uuid()
        .optional(),

      tipo: z
        .enum([
          'QR',
          'MANUAL',
        ])
        .optional(),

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

export type RegistrarManualInput =
  z.infer<
    typeof registrarManualSchema
  >

export type RegistrarQrInput =
  z.infer<
    typeof registrarQrSchema
  >

export type ListarFrequenciasQuery =
  z.infer<
    typeof listarFrequenciasQuerySchema
  >