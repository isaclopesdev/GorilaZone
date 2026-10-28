import { z } from 'zod'

export const papelConviteEquipeSchema = z.enum([
  'ADMINISTRADOR',
  'RECEPCIONISTA',
  'PROFESSOR',
])

export const conviteEquipeFormularioSchema = z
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
      ),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Informe um e-mail válido.')
      .max(
        254,
        'O e-mail deve possuir no máximo 254 caracteres.',
      ),

    papel: papelConviteEquipeSchema,

    cref: z
      .string()
      .trim()
      .max(
        30,
        'O CREF deve possuir no máximo 30 caracteres.',
      ),

    especialidades: z
      .string()
      .trim()
      .max(
        500,
        'As especialidades informadas são muito extensas.',
      ),

    observacoes: z
      .string()
      .trim()
      .max(
        1000,
        'As observações devem possuir no máximo 1000 caracteres.',
      ),
  })
  .superRefine((dados, contexto) => {
    if (
      dados.papel === 'PROFESSOR' &&
      dados.cref !== '' &&
      dados.cref.length < 3
    ) {
      contexto.addIssue({
        code: 'custom',
        path: ['cref'],
        message:
          'O CREF deve possuir pelo menos 3 caracteres.',
      })
    }
  })

export type ConviteEquipeFormulario = z.infer<
  typeof conviteEquipeFormularioSchema
>

export const editarMembroEquipeFormularioSchema =
  z.object({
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
      ),

    cref: z
      .string()
      .trim()
      .max(
        30,
        'O CREF deve possuir no máximo 30 caracteres.',
      ),

    especialidades: z
      .string()
      .trim()
      .max(
        500,
        'As especialidades informadas são muito extensas.',
      ),

    observacoes: z
      .string()
      .trim()
      .max(
        1000,
        'As observações devem possuir no máximo 1000 caracteres.',
      ),
  })
  .superRefine((dados, contexto) => {
    if (
      dados.cref !== '' &&
      dados.cref.length < 3
    ) {
      contexto.addIssue({
        code: 'custom',
        path: ['cref'],
        message:
          'O CREF deve possuir pelo menos 3 caracteres.',
      })
    }
  })

export type EditarMembroEquipeFormulario =
  z.infer<
    typeof editarMembroEquipeFormularioSchema
  >

export function converterEspecialidades(
  valor: string,
): string[] {
  return Array.from(
    new Set(
      valor
        .split(',')
        .map((especialidade) =>
          especialidade.trim(),
        )
        .filter(Boolean),
    ),
  )
}

export function especialidadesParaTexto(
  especialidades: string[],
): string {
  return especialidades.join(', ')
}