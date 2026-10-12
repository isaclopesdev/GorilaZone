import { z } from 'zod'

function normalizarCampoOpcional(valor: unknown): unknown {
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

const nomeConviteSchema = z
  .string()
  .trim()
  .min(
    2,
    'O nome deve possuir pelo menos 2 caracteres.',
  )
  .max(
    160,
    'O nome deve possuir no máximo 160 caracteres.',
  )

const emailConviteSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Informe um e-mail válido.')
  .max(
    254,
    'O e-mail deve possuir no máximo 254 caracteres.',
  )

const crefSchema = z.preprocess(
  normalizarCampoOpcional,
  z
    .string()
    .trim()
    .min(
      3,
      'O CREF deve possuir pelo menos 3 caracteres.',
    )
    .max(
      30,
      'O CREF deve possuir no máximo 30 caracteres.',
    )
    .transform((valor) =>
      valor.toUpperCase(),
    )
    .optional(),
)

const especialidadesSchema = z
  .array(
    z
      .string()
      .trim()
      .min(
        2,
        'Cada especialidade deve possuir pelo menos 2 caracteres.',
      )
      .max(
        80,
        'Cada especialidade deve possuir no máximo 80 caracteres.',
      ),
  )
  .max(
    10,
    'Informe no máximo 10 especialidades.',
  )
  .transform((especialidades) =>
    Array.from(
      new Set(especialidades),
    ),
  )
  .optional()

const observacoesProfessorSchema = z.preprocess(
  normalizarCampoOpcional,
  z
    .string()
    .trim()
    .max(
      1000,
      'As observações devem possuir no máximo 1000 caracteres.',
    )
    .optional(),
)

const dadosProfessorConviteSchema = z
  .object({
    cref: crefSchema,
    especialidades:
      especialidadesSchema,
    observacoes:
      observacoesProfessorSchema,
  })
  .strict()

const dadosComunsConvite = {
  nome: nomeConviteSchema,
  email: emailConviteSchema,
}

export const criarConviteEquipeSchema =
  z.discriminatedUnion('papel', [
    z
      .object({
        ...dadosComunsConvite,
        papel:
          z.literal('ADMINISTRADOR'),
      })
      .strict(),

    z
      .object({
        ...dadosComunsConvite,
        papel:
          z.literal('RECEPCIONISTA'),
      })
      .strict(),

    z
      .object({
        ...dadosComunsConvite,
        papel:
          z.literal('PROFESSOR'),

        professor:
          dadosProfessorConviteSchema.optional(),
      })
      .strict(),
  ])

export const aceitarConviteEquipeSchema = z
  .object({
    token: z
      .string()
      .trim()
      .min(
        40,
        'O token do convite é inválido.',
      )
      .max(
        512,
        'O token do convite é inválido.',
      ),

    senha: z
      .string()
      .min(
        10,
        'A senha precisa ter pelo menos 10 caracteres.',
      )
      .max(
        128,
        'A senha pode ter no máximo 128 caracteres.',
      )
      .regex(
        /[a-z]/,
        'A senha precisa possuir uma letra minúscula.',
      )
      .regex(
        /[A-Z]/,
        'A senha precisa possuir uma letra maiúscula.',
      )
      .regex(
        /[0-9]/,
        'A senha precisa possuir um número.',
      ),
  })
  .strict()

function normalizarCampoEditavelNullable(
  valor: unknown,
): unknown {
  if (valor === undefined) {
    return undefined
  }

  if (valor === null) {
    return null
  }

  if (
    typeof valor === 'string' &&
    valor.trim() === ''
  ) {
    return null
  }

  return valor
}

const crefEdicaoSchema = z.preprocess(
  normalizarCampoEditavelNullable,
  z
    .string()
    .trim()
    .min(
      3,
      'O CREF deve possuir pelo menos 3 caracteres.',
    )
    .max(
      30,
      'O CREF deve possuir no máximo 30 caracteres.',
    )
    .transform((valor) =>
      valor.toUpperCase(),
    )
    .nullable()
    .optional(),
)

const observacoesProfessorEdicaoSchema =
  z.preprocess(
    normalizarCampoEditavelNullable,
    z
      .string()
      .trim()
      .max(
        1000,
        'As observações devem possuir no máximo 1000 caracteres.',
      )
      .nullable()
      .optional(),
  )

const professorEdicaoSchema = z
  .object({
    cref:
      crefEdicaoSchema,

    especialidades: z
      .array(
        z
          .string()
          .trim()
          .min(
            2,
            'Cada especialidade deve possuir pelo menos 2 caracteres.',
          )
          .max(
            80,
            'Cada especialidade deve possuir no máximo 80 caracteres.',
          ),
      )
      .max(
        10,
        'Informe no máximo 10 especialidades.',
      )
      .transform((especialidades) =>
        Array.from(
          new Set(especialidades),
        ),
      )
      .optional(),

    observacoes:
      observacoesProfessorEdicaoSchema,
  })
  .strict()
  .refine(
    (dados) =>
      Object.values(dados).some(
        (valor) => valor !== undefined,
      ),
    {
      message:
        'Informe pelo menos um dado do professor para atualizar.',
    },
  )

export const atualizarMembroEquipeSchema = z
  .object({
    nome: z
      .string()
      .trim()
      .min(
        2,
        'O nome deve possuir pelo menos 2 caracteres.',
      )
      .max(
        160,
        'O nome deve possuir no máximo 160 caracteres.',
      )
      .optional(),

    professor:
      professorEdicaoSchema.optional(),
  })
  .strict()
  .refine(
    (dados) =>
      dados.nome !== undefined ||
      dados.professor !== undefined,
    {
      message:
        'Informe pelo menos um campo para atualizar.',
    },
  )

export const membroEquipeIdParamsSchema = z
  .object({
    membroId: z
      .string()
      .uuid(
        'O identificador do membro da equipe é inválido.',
      ),
  })
  .strict()

export const atualizarStatusMembroEquipeSchema = z
  .object({
    status: z.enum(
      [
        'ATIVO',
        'BLOQUEADO',
        'INATIVO',
      ],
      {
        message:
          'O status deve ser ATIVO, BLOQUEADO ou INATIVO.',
      },
    ),
  })
  .strict()

export type ListarEquipeQuery = z.infer<
  typeof listarEquipeQuerySchema
>

export type CriarConviteEquipeInput = z.infer<
  typeof criarConviteEquipeSchema
>

export type AceitarConviteEquipeInput = z.infer<
  typeof aceitarConviteEquipeSchema
>

export type MembroEquipeIdParams = z.infer<
  typeof membroEquipeIdParamsSchema
>

export type AtualizarMembroEquipeInput =
  z.infer<
    typeof atualizarMembroEquipeSchema
  >

export type AtualizarStatusMembroEquipeInput =
  z.infer<
    typeof atualizarStatusMembroEquipeSchema
  >