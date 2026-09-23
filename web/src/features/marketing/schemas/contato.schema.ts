import { z } from 'zod'

export const contatoComercialSchema = z.object({
  nomeResponsavel: z
    .string()
    .trim()
    .min(3, 'Informe seu nome completo.')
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
    .refine(
      (valor) => {
        const quantidadeDigitos = valor.replace(/\D/g, '').length

        return quantidadeDigitos >= 10 && quantidadeDigitos <= 15
      },
      {
        message: 'Informe um telefone válido com DDD.',
      },
    ),

  nomeAcademia: z
    .string()
    .trim()
    .min(2, 'Informe o nome da academia.')
    .max(160, 'O nome da academia deve possuir no máximo 160 caracteres.'),

  quantidadeAlunos: z
    .string()
    .trim()
    .refine(
      (valor) => valor === '' || /^\d+$/.test(valor),
      'Informe apenas números.',
    )
    .refine(
      (valor) => {
        if (valor === '') {
          return true
        }

        const quantidade = Number(valor)

        return quantidade >= 1 && quantidade <= 1_000_000
      },
      'Informe uma quantidade válida de alunos.',
    ),

  cidade: z
    .string()
    .trim()
    .max(120, 'A cidade deve possuir no máximo 120 caracteres.'),

  estado: z
    .string()
    .trim()
    .refine(
      (valor) => valor === '' || /^[A-Za-z]{2}$/.test(valor),
      'Informe a sigla do estado com duas letras.',
    ),

  mensagem: z
    .string()
    .trim()
    .max(2000, 'A mensagem deve possuir no máximo 2.000 caracteres.'),

  consentimentoContato: z.boolean().refine((valor) => valor, {
    message: 'Autorize o contato da equipe GorilaZone para continuar.',
  }),
})

export type FormularioContatoComercial = z.infer<
  typeof contatoComercialSchema
>