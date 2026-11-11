import { z } from 'zod'

const email = z.email().trim().toLowerCase().max(254)
const novaSenha = z.string().min(10).max(128).regex(/[a-z]/).regex(/[A-Z]/).regex(/[0-9]/)
const codigo = z.string().trim().max(32)
  .transform((valor) => valor.replace(/[ -]/g, '').toUpperCase())
  .pipe(z.string().regex(/^[A-F0-9]{20}$/, 'Informe o código de 20 caracteres.'))

export const pedirRecuperacaoSchema = z.strictObject({ email })
export const confirmarRecuperacaoSchema = z.strictObject({ email, codigo, novaSenha })
export const confirmarEmailSchema = z.strictObject({ codigo })
export const alterarSenhaSchema = z.strictObject({
  senhaAtual: z.string().min(1).max(128),
  novaSenha,
}).refine(({ senhaAtual, novaSenha }) => senhaAtual !== novaSenha, {
  path: ['novaSenha'], message: 'Escolha uma senha diferente da atual.',
})
