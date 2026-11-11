import nodemailer from 'nodemailer'

import { env } from '../config/env.js'
import { AppError } from './app-error.js'

const smtp = env.smtpUrl ? new URL(env.smtpUrl) : null
const transporte = smtp ? nodemailer.createTransport({
  host: smtp.hostname,
  port: smtp.port ? Number(smtp.port) : smtp.protocol === 'smtps:' ? 465 : 587,
  secure: smtp.protocol === 'smtps:',
  requireTLS: env.isProduction && smtp.protocol !== 'smtps:',
  ...(smtp.username ? {
    auth: {
      user: decodeURIComponent(smtp.username),
      pass: decodeURIComponent(smtp.password),
    },
  } : {}),
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 8000,
}) : null

export const emailContaDisponivel = transporte !== null

export async function enviarEmailConviteEquipe(destinatario: string, academia: string, cargo: string, link: string) {
  exigirEmailConta()
  const resultado = await transporte!.sendMail({
    from: env.smtpFrom,
    to: destinatario,
    subject: `Convite para a equipe: ${academia}`,
    text: `Você recebeu um convite para atuar como ${cargo} em ${academia}.\n\nAceite no navegador: ${link}\n\nO convite vale por sete dias e pode ser usado uma vez. Se já possui uma conta, confirme sua senha atual; seus outros vínculos serão preservados.`,
  })
  return resultado.accepted.some((email: string | { address: string }) =>
    (typeof email === 'string' ? email : email.address).toLowerCase() === destinatario.toLowerCase(),
  )
}

export function exigirEmailConta() {
  if (!transporte) {
    throw new AppError('O serviço de e-mail está indisponível.', 503, 'EMAIL_INDISPONIVEL')
  }
}

export async function enviarCodigoConta(destinatario: string, codigo: string, verificacao: boolean) {
  exigirEmailConta()
  await transporte!.sendMail({
    from: env.smtpFrom,
    to: destinatario,
    subject: verificacao ? 'Confirme seu e-mail na GorilaZone' : 'Redefina sua senha da GorilaZone',
    text: [
      verificacao ? 'Confirme seu e-mail no aplicativo.' : 'Digite o código no aplicativo para escolher uma nova senha.',
      `Código: ${codigo.match(/.{1,4}/g)!.join('-')}`,
      'O código vale por 15 minutos e pode ser usado uma vez. Se você não fez este pedido, ignore a mensagem.',
    ].join('\n\n'),
  })
}
