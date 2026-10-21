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

const tipoNotificacaoSchema =
  z.enum([
    'GERAL',
    'TREINO',
    'PAGAMENTO',
    'MATRICULA',
    'FREQUENCIA',
    'AVALIACAO',
    'SISTEMA',
  ])

export const criarNotificacaoSchema =
  z
    .object({
      tipo:
        tipoNotificacaoSchema
          .default('GERAL'),

      titulo: z
        .string()
        .trim()
        .min(
          3,
          'O título deve possuir pelo menos 3 caracteres.',
        )
        .max(
          120,
          'O título deve possuir no máximo 120 caracteres.',
        ),

      mensagem: z
        .string()
        .trim()
        .min(
          3,
          'A mensagem deve possuir pelo menos 3 caracteres.',
        )
        .max(
          3000,
          'A mensagem deve possuir no máximo 3000 caracteres.',
        ),

      todosAlunos: z
        .boolean()
        .default(false),

      alunoIds: z
        .array(
          z
            .string()
            .uuid(
              'Um dos identificadores de aluno é inválido.',
            ),
        )
        .max(
          500,
          'Informe no máximo 500 alunos por envio.',
        )
        .default([]),
    })
    .strict()
    .superRefine(
      (
        dados,
        contexto,
      ) => {
        const possuiAlunos =
          dados.alunoIds.length >
          0

        if (
          dados.todosAlunos &&
          possuiAlunos
        ) {
          contexto.addIssue({
            code:
              'custom',

            path: [
              'alunoIds',
            ],

            message:
              'Escolha todos os alunos ou uma lista específica, não os dois.',
          })
        }

        if (
          !dados.todosAlunos &&
          !possuiAlunos
        ) {
          contexto.addIssue({
            code:
              'custom',

            path: [
              'alunoIds',
            ],

            message:
              'Informe pelo menos um aluno ou selecione todos os alunos.',
          })
        }
      },
    )

export const listarNotificacoesQuerySchema =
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

      tipo:
        tipoNotificacaoSchema
          .optional(),
    })
    .strict()

export const listarMinhasNotificacoesQuerySchema =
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

      lida: z
        .enum([
          'true',
          'false',
        ])
        .transform(
          (valor) =>
            valor === 'true',
        )
        .optional(),

      tipo:
        tipoNotificacaoSchema
          .optional(),
    })
    .strict()

export const notificacaoIdParamsSchema =
  z
    .object({
      notificacaoId: z
        .string()
        .uuid(
          'O identificador da notificação é inválido.',
        ),
    })
    .strict()

export type CriarNotificacaoInput =
  z.infer<
    typeof criarNotificacaoSchema
  >

export type ListarNotificacoesQuery =
  z.infer<
    typeof listarNotificacoesQuerySchema
  >

export type ListarMinhasNotificacoesQuery =
  z.infer<
    typeof listarMinhasNotificacoesQuerySchema
  >