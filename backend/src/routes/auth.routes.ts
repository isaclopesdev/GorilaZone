import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'

import { autenticar } from '../middlewares/auth.middleware.js'

import {
  cadastrarAcademiaController,
  encerrarSessaoController,
  obterUsuarioAutenticadoController,
  realizarLoginController,
  renovarSessaoController,
} from '../modules/auth/auth.controller.js'

const limiteCadastro = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message:
        'Muitas tentativas de cadastro. Aguarde alguns minutos e tente novamente.',
    },
  },
})

const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  // The only 409 from login requests a gym after checking the password.
  requestWasSuccessful: (_request, response) =>
    response.statusCode < 400 || response.statusCode === 409,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message:
        'Muitas tentativas de login. Aguarde alguns minutos e tente novamente.',
    },
  },
})

const limiteRenovacao = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message:
        'Muitas tentativas de renovação. Faça login novamente.',
    },
  },
})

export const authRouter = Router()

authRouter.get(
  '/me',
  autenticar,
  obterUsuarioAutenticadoController,
)

authRouter.post(
  '/cadastro-academia',
  limiteCadastro,
  cadastrarAcademiaController,
)

authRouter.post(
  '/login',
  limiteLogin,
  realizarLoginController,
)

authRouter.post(
  '/refresh',
  limiteRenovacao,
  renovarSessaoController,
)

authRouter.post(
  '/logout',
  encerrarSessaoController,
)