import { z } from 'zod'

function somenteNumeros(valor: string): string {
  return valor.replace(/\D/g, '')
}

function cpfValido(valor: string): boolean {
  const cpf = somenteNumeros(valor)

  if (cpf === '') {
    return true
  }

  if (
    !/^\d{11}$/.test(cpf) ||
    /^(\d)\1{10}$/.test(cpf)
  ) {
    return false
  }

  function calcularDigito(quantidade: number): number {
    let soma = 0

    for (
      let indice = 0;
      indice < quantidade;
      indice += 1
    ) {
      soma +=
        Number(cpf[indice]) *
        (quantidade + 1 - indice)
    }

    const resultado = (soma * 10) % 11

    return resultado === 10 ? 0 : resultado
  }

  return (
    calcularDigito(9) === Number(cpf[9]) &&
    calcularDigito(10) === Number(cpf[10])
  )
}

function telefoneValido(valor: string): boolean {
  if (valor.trim() === '') {
    return true
  }

  const telefone = somenteNumeros(valor)

  return telefone.length >= 10 && telefone.length <= 13
}

function dataNascimentoValida(valor: string): boolean {
  if (valor.trim() === '') {
    return true
  }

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

  return (
    data.getUTCFullYear() >= 1900 &&
    data.getTime() <= Date.now()
  )
}

export const criarAlunoFormularioSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(
      3,
      'O nome deve possuir pelo menos 3 caracteres.',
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

  matricula: z
    .string()
    .trim()
    .max(
      30,
      'A matrícula deve possuir no máximo 30 caracteres.',
    )
    .refine(
      (valor) =>
        valor === '' ||
        (
          valor.length >= 3 &&
          /^[A-Za-z0-9._/-]+$/.test(valor)
        ),
      'A matrícula deve possuir pelo menos 3 caracteres e usar somente letras, números, ponto, hífen, barra ou sublinhado.',
    ),

  cpf: z
    .string()
    .trim()
    .refine(cpfValido, 'Informe um CPF válido.'),

  telefone: z
    .string()
    .trim()
    .refine(
      telefoneValido,
      'Informe um telefone válido.',
    ),

  dataNascimento: z
    .string()
    .trim()
    .refine(
      dataNascimentoValida,
      'Informe uma data de nascimento válida.',
    ),
})

export type CriarAlunoFormulario = z.infer<
  typeof criarAlunoFormularioSchema
>