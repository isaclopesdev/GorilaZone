import { z } from 'zod'

function normalizarCampoOpcional(valor: unknown): unknown {
  if (valor === null) {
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

export const listarEquipeQuerySchema = z
  .object({
    pagina: z.coerce
      .number()
      .int('A página deve ser um número inteiro.')
      .min(
        1,
        'A página deve ser maior que zero.',
      )
      .default(1),

    limite: z.coerce
      .number()
      .int('O limite deve ser um número inteiro.')
      .min(
        1,
        'O limite deve ser maior que zero.',
      )
      .max(
        100,
        'O limite máximo é 100.',
      )
      .default(20),

    busca: z.preprocess(
      normalizarCampoOpcional,
      z
        .string()
        .trim()
        .max(
          160,
          'A busca deve possuir no máximo 160 caracteres.',
        )
        .optional(),
    ),

    papel: z.preprocess(
      normalizarCampoOpcional,
      z
        .enum([
          'PROPRIETARIO',
          'ADMINISTRADOR',
          'RECEPCIONISTA',
          'PROFESSOR',
        ])
        .optional(),
    ),

    status: z.preprocess(
      normalizarCampoOpcional,
      z
        .enum([
          'CONVIDADO',
          'ATIVO',
          'BLOQUEADO',
          'INATIVO',
        ])
        .optional(),
    ),
  })
  .strict()

export type ListarEquipeQuery = z.infer<
  typeof listarEquipeQuerySchema
>