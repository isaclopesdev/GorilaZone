import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'

import { AppError } from '../lib/app-error.js'
import { exigirEmailConta } from '../lib/email-conta.js'
import { autenticar } from '../middlewares/auth.middleware.js'
import {
  alterarSenhaSchema, confirmarEmailSchema, confirmarRecuperacaoSchema, pedirRecuperacaoSchema,
} from '../modules/conta/conta.schema.js'
import {
  alterarSenha, confirmarEmail, confirmarRecuperacao, consultarSeguranca,
  solicitarRecuperacao, solicitarVerificacaoEmail,
} from '../modules/conta/conta.service.js'

const limitarConta = rateLimit({
  windowMs: 15 * 60_000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, _response, next) => {
    next(new AppError('Aguarde antes de tentar novamente.', 429, 'RATE_LIMIT_EXCEEDED'))
  },
})
export const contaRouter = Router()

contaRouter.post('/recuperacao', limitarConta, (request, response) => {
  exigirEmailConta()
  const { email } = pedirRecuperacaoSchema.parse(request.body)
  // Respond before account lookup or SMTP to avoid revealing whether the account exists.
  response.status(202).json({ message: 'Se o e-mail estiver verificado, enviaremos um código.' })
  void solicitarRecuperacao(email).catch(() => console.error('[conta] Falha no processamento da recuperação.'))
})

contaRouter.post('/recuperacao/confirmar', limitarConta, async (request, response) => {
  const { email, codigo, novaSenha } = confirmarRecuperacaoSchema.parse(request.body)
  await confirmarRecuperacao(email, codigo, novaSenha)
  response.status(200).json({ message: 'Senha atualizada. Entre com a nova senha.' })
})

contaRouter.use(autenticar)

contaRouter.get('/seguranca', async (request, response) => {
  const data = await consultarSeguranca(request.autenticacao!.usuarioId)
  response.status(200).json({ message: 'Segurança da conta consultada.', data })
})

contaRouter.post('/email/solicitar', limitarConta, async (request, response) => {
  await solicitarVerificacaoEmail(request.autenticacao!.usuarioId)
  response.status(202).json({ message: 'Código de verificação enviado.' })
})

contaRouter.post('/email/confirmar', limitarConta, async (request, response) => {
  const { codigo } = confirmarEmailSchema.parse(request.body)
  const data = await confirmarEmail(request.autenticacao!.usuarioId, codigo)
  response.status(200).json({ message: 'E-mail verificado.', data })
})

contaRouter.patch('/senha', limitarConta, async (request, response) => {
  const { senhaAtual, novaSenha } = alterarSenhaSchema.parse(request.body)
  await alterarSenha(request.autenticacao!.usuarioId, senhaAtual, novaSenha)
  response.status(200).json({ message: 'Senha atualizada. Entre novamente.' })
})
