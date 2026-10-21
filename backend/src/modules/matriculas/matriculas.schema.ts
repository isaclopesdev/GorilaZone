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

const uuidSchema = z
  .string()
  .uuid(
    'O identificador informado é inválido.',
  )

const dataInicioSchema = z.preprocess(
  normalizarOpcional,
  z
    .string()
    .refine(
      dataValida,
      'A data de início é inválida.',
    )
    .transform(
      (valor) =>
        new Date(
          `${valor}T00:00:00.000Z`,
        ),
    )
    .optional(),
)

const observacoesSchema = z
  .union([
    z
      .string()
      .trim()
      .max(
        1000,
        'As observações devem possuir no máximo 1000 caracteres.',
      ),
    z.null(),
  ])
  .optional()

export const criarMatriculaSchema =
  z
    .object({
      alunoId: uuidSchema,
      planoId: uuidSchema,
      inicioEm: dataInicioSchema,
      observacoes: observacoesSchema,
    })
    .strict()

export const listarMatriculasQuerySchema =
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

      status: z
        .enum([
          'ATIVA',
          'TRANCADA',
          'CANCELADA',
          'ENCERRADA',
        ])
        .optional(),

      planoId: z
        .string()
        .uuid()
        .optional(),

      alunoId: z
        .string()
        .uuid()
        .optional(),
    })
    .strict()

export const matriculaIdParamsSchema =
  z
    .object({
      matriculaId: z
        .string()
        .uuid(
          'O identificador da matrícula é inválido.',
        ),
    })
    .strict()

export const atualizarMatriculaSchema =
  z
    .object({
      observacoes: observacoesSchema,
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

export const atualizarStatusMatriculaSchema =
  z
    .object({
      status: z.enum([
        'ATIVA',
        'TRANCADA',
        'CANCELADA',
        'ENCERRADA',
      ]),
    })
    .strict()

export type CriarMatriculaInput =
  z.infer<
    typeof criarMatriculaSchema
  >

export type ListarMatriculasQuery =
  z.infer<
    typeof listarMatriculasQuerySchema
  >

export type AtualizarMatriculaInput =
  z.infer<
    typeof atualizarMatriculaSchema
  >

export type AtualizarStatusMatriculaInput =
  z.infer<
    typeof atualizarStatusMatriculaSchema
  >