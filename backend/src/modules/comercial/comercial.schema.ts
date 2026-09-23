import { z } from 'zod'

function removerTextoVazio(valor: unknown): unknown {
  if (typeof valor === 'string' && valor.trim() === '') {
    return undefined
  }

  return valor
}

export const criarLeadComercialSchema = z
  .object({
    nomeResponsavel: z
      .string()
      .trim()
      .min(3, 'Informe o nome completo do responsável.')
      .max(160, 'O nome deve possuir no máximo 160 caracteres.'),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Informe um endereço de e-mail válido.')
      .max(254, 'O e-mail deve possuir no máximo 254 caracteres.'),

    telefone: z
  .string()
  .trim()
  .max(30, 'O telefone deve possuir no máximo 30 caracteres.')
  .regex(
    /^[0-9()+\-\s]+$/,
    'O telefone contém caracteres inválidos.',
  )
  .refine(
    (valor) => {
      const quantidadeDigitos = valor.replace(/\D/g, '').length

      return quantidadeDigitos >= 10 && quantidadeDigitos <= 15
    },
    {
      message: 'Informe um telefone válido com DDD.',
    },
  )
  .transform((valor) => valor.replace(/\D/g, '')),

    nomeAcademia: z
      .string()
      .trim()
      .min(2, 'Informe o nome da academia.')
      .max(160, 'O nome da academia deve possuir no máximo 160 caracteres.'),

    quantidadeAlunos: z.preprocess(
      (valor) => {
        if (valor === '' || valor === null || valor === undefined) {
          return undefined
        }

        return valor
      },
      z.coerce
        .number()
        .int('A quantidade de alunos deve ser um número inteiro.')
        .min(1, 'A quantidade de alunos deve ser maior que zero.')
        .max(1_000_000, 'A quantidade de alunos informada é inválida.')
        .optional(),
    ),

    cidade: z.preprocess(
      removerTextoVazio,
      z
        .string()
        .trim()
        .min(2, 'Informe uma cidade válida.')
        .max(120, 'A cidade deve possuir no máximo 120 caracteres.')
        .optional(),
    ),

    estado: z.preprocess(
      removerTextoVazio,
      z
        .string()
        .trim()
        .length(2, 'Informe a sigla do estado com duas letras.')
        .transform((valor) => valor.toUpperCase())
        .optional(),
    ),

    mensagem: z.preprocess(
      removerTextoVazio,
      z
        .string()
        .trim()
        .max(2000, 'A mensagem deve possuir no máximo 2.000 caracteres.')
        .optional(),
    ),

    consentimentoContato: z
      .boolean()
      .refine((valor) => valor, {
        message: 'É necessário autorizar o contato da equipe GorilaZone.',
      }),
  })
  .strict()

export type CriarLeadComercialInput = z.infer<
  typeof criarLeadComercialSchema
>