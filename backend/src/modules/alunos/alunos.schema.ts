import { z } from 'zod'

function normalizarCampoOpcional(valor: unknown): unknown {
  if (valor === null) {
    return undefined
  }

  if (typeof valor === 'string' && valor.trim() === '') {
    return undefined
  }

  return valor
}

function cpfValido(valor: string): boolean {
  const cpf = valor.replace(/\D/g, '')

  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) {
    return false
  }

  function calcularDigito(quantidade: number): number {
    let soma = 0

    for (let indice = 0; indice < quantidade; indice += 1) {
      soma += Number(cpf[indice]) * (quantidade + 1 - indice)
    }

    const resultado = (soma * 10) % 11

    return resultado === 10 ? 0 : resultado
  }

  return (
    calcularDigito(9) === Number(cpf[9]) &&
    calcularDigito(10) === Number(cpf[10])
  )
}

function dataNascimentoValida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    return false
  }

  const data = new Date(`${valor}T00:00:00.000Z`)

  if (
    Number.isNaN(data.getTime()) ||
    data.toISOString().slice(0, 10) !== valor
  ) {
    return false
  }

  const ano = data.getUTCFullYear()

  return ano >= 1900 && data.getTime() <= Date.now()
}

const matriculaSchema = z.preprocess(
  normalizarCampoOpcional,
  z
    .string()
    .trim()
    .min(3, 'A matrícula deve possuir pelo menos 3 caracteres.')
    .max(30, 'A matrícula deve possuir no máximo 30 caracteres.')
    .regex(
      /^[A-Za-z0-9._/-]+$/,
      'A matrícula possui caracteres inválidos.',
    )
    .transform((valor) => valor.toUpperCase())
    .optional(),
)

const cpfSchema = z.preprocess(
  normalizarCampoOpcional,
  z
    .string()
    .transform((valor) => valor.replace(/\D/g, ''))
    .refine(cpfValido, 'Informe um CPF válido.')
    .optional(),
)

const telefoneSchema = z.preprocess(
  normalizarCampoOpcional,
  z
    .string()
    .transform((valor) => valor.replace(/\D/g, ''))
    .refine(
      (valor) => valor.length >= 10 && valor.length <= 13,
      'Informe um telefone válido.',
    )
    .optional(),
)

const dataNascimentoSchema = z.preprocess(
  normalizarCampoOpcional,
  z
    .string()
    .trim()
    .refine(
      dataNascimentoValida,
      'Informe uma data de nascimento válida.',
    )
    .transform((valor) => new Date(`${valor}T00:00:00.000Z`))
    .optional(),
)

export const criarAlunoSchema = z
  .object({
    nome: z
      .string()
      .trim()
      .min(3, 'O nome deve possuir pelo menos 3 caracteres.')
      .max(160, 'O nome deve possuir no máximo 160 caracteres.'),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Informe um e-mail válido.')
      .max(254, 'O e-mail deve possuir no máximo 254 caracteres.'),

    matricula: matriculaSchema,
    cpf: cpfSchema,
    telefone: telefoneSchema,
    dataNascimento: dataNascimentoSchema,
  })
  .strict()


export const ativarContaAlunoSchema = z
  .object({
    codigo: z
      .string()
      .trim()
      .regex(/^\d{12}$/, 'O código de ativação deve conter 12 números.'),

    senha: z
      .string()
      .min(10, 'A senha precisa ter pelo menos 10 caracteres.')
      .max(128, 'A senha pode ter no máximo 128 caracteres.')
      .regex(/[a-z]/, 'A senha precisa possuir uma letra minúscula.')
      .regex(/[A-Z]/, 'A senha precisa possuir uma letra maiúscula.')
      .regex(/[0-9]/, 'A senha precisa possuir um número.')
      .optional(),
  })
  .strict()

export const listarAlunosQuerySchema = z
  .object({
    pagina: z.coerce
      .number()
      .int('A página deve ser um número inteiro.')
      .min(1, 'A página deve ser maior que zero.')
      .default(1),

    limite: z.coerce
      .number()
      .int('O limite deve ser um número inteiro.')
      .min(1, 'O limite deve ser maior que zero.')
      .max(100, 'O limite máximo é 100.')
      .default(20),

    busca: z.preprocess(
      normalizarCampoOpcional,
      z
        .string()
        .trim()
        .max(160, 'A busca deve possuir no máximo 160 caracteres.')
        .optional(),
    ),

    status: z
      .enum(['ATIVO', 'TRANCADO', 'CANCELADO'])
      .optional(),
  })
  .strict()

  export const alunoIdParamsSchema = z
  .object({
    alunoId: z
      .string()
      .uuid('O identificador do aluno é inválido.'),
  })
  .strict()

export const atualizarStatusAlunoSchema = z
  .object({
    status: z.enum(
      ['ATIVO', 'TRANCADO', 'CANCELADO'],
      {
        message:
          'O status deve ser ATIVO, TRANCADO ou CANCELADO.',
      },
    ),
  })
  .strict()
  
export type CriarAlunoInput = z.infer<typeof criarAlunoSchema>

export type AtivarContaAlunoInput = z.infer<typeof ativarContaAlunoSchema>

export type ListarAlunosQuery = z.infer<
  typeof listarAlunosQuerySchema
>

export type AlunoIdParams = z.infer<
  typeof alunoIdParamsSchema
>

export type AtualizarStatusAlunoInput = z.infer<
  typeof atualizarStatusAlunoSchema
>

export const atualizarDadosAlunoSchema = z
  .object({
    cpf: cpfSchema.nullable().optional(),
    telefone: telefoneSchema.nullable().optional(),
    dataNascimento: dataNascimentoSchema
      .nullable()
      .optional(),
  })
  .strict()
  .refine(
    (dados) =>
      Object.values(dados).some(
        (valor) => valor !== undefined,
      ),
    {
      message:
        'Informe pelo menos um campo para atualizar.',
    },
  )

export type AtualizarDadosAlunoInput = z.infer<
  typeof atualizarDadosAlunoSchema
>

export const atualizarMeuPerfilSchema = z.strictObject({
  nome: z.string().trim().min(3).max(160),
  telefone: z.string().trim().regex(/^\d{10,13}$/, 'Informe um telefone de 10 a 13 dígitos.').nullable(),
})
export type AtualizarMeuPerfilInput = z.infer<typeof atualizarMeuPerfilSchema>
