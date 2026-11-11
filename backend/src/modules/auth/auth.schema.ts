import { z } from 'zod'

function validarCnpj(cnpj: string): boolean {
  if (
    !/^\d{14}$/.test(cnpj) ||
    /^(\d)\1{13}$/.test(cnpj)
  ) {
    return false
  }

  const calcularDigito = (
    base: string,
    pesos: number[],
  ): number => {
    const soma = base
      .split('')
      .reduce(
        (total, numero, indice) =>
          total +
          Number(numero) *
            (pesos[indice] ?? 0),
        0,
      )

    const resto = soma % 11

    return resto < 2 ? 0 : 11 - resto
  }

  const primeiroDigito = calcularDigito(
    cnpj.slice(0, 12),
    [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
  )

  const segundoDigito = calcularDigito(
    `${cnpj.slice(0, 12)}${primeiroDigito}`,
    [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
  )

  return (
    Number(cnpj[12]) === primeiroDigito &&
    Number(cnpj[13]) === segundoDigito
  )
}

function normalizarTextoOpcional(
  valor: unknown,
): unknown {
  if (
    valor === null ||
    valor === undefined
  ) {
    return undefined
  }

  if (typeof valor !== 'string') {
    return valor
  }

  const texto = valor.trim()

  return texto === ''
    ? undefined
    : texto
}

const textoOpcional = (maximo: number) =>
  z.preprocess(
    normalizarTextoOpcional,
    z
      .string()
      .min(2)
      .max(maximo)
      .optional(),
  )

const emailOpcional = z.preprocess(
  (valor) => {
    const texto =
      normalizarTextoOpcional(valor)

    return typeof texto === 'string'
      ? texto.toLowerCase()
      : texto
  },
  z
    .string()
    .email(
      'E-mail da academia inválido.',
    )
    .max(254)
    .optional(),
)

const telefoneOpcional = z.preprocess(
  (valor) => {
    const texto =
      normalizarTextoOpcional(valor)

    if (typeof texto !== 'string') {
      return texto
    }

    const numeros =
      texto.replace(/\D/g, '')

    return numeros === ''
      ? undefined
      : numeros
  },
  z
    .string()
    .regex(
      /^\d{10,11}$/,
      'O telefone precisa ter 10 ou 11 números.',
    )
    .optional(),
)

const cnpjOpcional = z.preprocess(
  (valor) => {
    const texto =
      normalizarTextoOpcional(valor)

    if (typeof texto !== 'string') {
      return texto
    }

    const numeros =
      texto.replace(/\D/g, '')

    return numeros === ''
      ? undefined
      : numeros
  },
  z
    .string()
    .refine(
      validarCnpj,
      'O CNPJ informado é inválido.',
    )
    .optional(),
)

const emailUsuario = z
  .string()
  .trim()
  .email('Informe um e-mail válido.')
  .max(254)
  .transform((email) =>
    email.toLowerCase(),
  )

export const cadastroAcademiaSchema =
  z
    .object({
      academia: z
        .object({
          nome: z
            .string()
            .trim()
            .min(
              2,
              'O nome da academia precisa ter pelo menos 2 caracteres.',
            )
            .max(
              160,
              'O nome da academia pode ter no máximo 160 caracteres.',
            ),

          razaoSocial:
            textoOpcional(180),

          cnpj: cnpjOpcional,

          email: emailOpcional,

          telefone:
            telefoneOpcional,
        })
        .strict(),

      proprietario: z
        .object({
          nome: z
            .string()
            .trim()
            .min(
              2,
              'O nome precisa ter pelo menos 2 caracteres.',
            )
            .max(
              160,
              'O nome pode ter no máximo 160 caracteres.',
            ),

          email: emailUsuario,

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
        .strict(),
    })
    .strict()

export const loginSchema = z
  .object({
    email: emailUsuario,

    senha: z
      .string()
      .min(
        1,
        'Informe a senha.',
      )
      .max(
        128,
        'A senha informada é inválida.',
      ),

    academiaSlug: z.string().trim().min(1).max(100).regex(/^[a-z0-9-]+$/).optional(),

    cliente: z
      .enum(['WEB', 'MOBILE'])
      .default('WEB'),
  })
  .strict()

export const renovarSessaoSchema = z
  .object({
    cliente: z
      .enum(['WEB', 'MOBILE'])
      .default('WEB'),

    refreshToken: z
      .string()
      .min(
        40,
        'Refresh token inválido.',
      )
      .max(
        512,
        'Refresh token inválido.',
      )
      .optional(),
  })
  .strict()

export type CadastroAcademiaInput =
  z.infer<
    typeof cadastroAcademiaSchema
  >

export type LoginInput =
  z.infer<typeof loginSchema>

export type RenovarSessaoInput =
  z.infer<
    typeof renovarSessaoSchema
  >

export const encerrarSessaoSchema =
  z.discriminatedUnion('cliente', [
    z.object({
      cliente: z.literal('WEB'),
    }),

    z.object({
      cliente: z.literal('MOBILE'),

      refreshToken: z
        .string()
        .trim()
        .min(
          1,
          'Refresh token não informado.',
        ),
    }),
  ])