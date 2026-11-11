import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { env } from '../config/env.js'

import { criarLeadComercialController } from '../modules/comercial/comercial.controller.js'
import { aceitarConviteEquipeController, consultarConviteEquipeController } from '../modules/equipe/equipe.controller.js'
import { ativarContaAlunoController } from '../modules/alunos/alunos.controller.js'

const limiteSolicitacoesComerciais = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message:
        'Muitas solicitações foram enviadas. Aguarde antes de tentar novamente.',
    },
  },
})

const limiteAceiteConvite = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === 'test' ? 100 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message:
        'Muitas tentativas de aceitar convite. Aguarde alguns minutos e tente novamente.',
    },
  },
})

const limiteAtivacaoAluno = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message:
        'Muitas tentativas de ativação. Aguarde alguns minutos e tente novamente.',
    },
  },
})

export const publicRouter = Router()

publicRouter.post(
  '/leads',
  limiteSolicitacoesComerciais,
  criarLeadComercialController,
)

publicRouter.post(
  '/alunos/ativar',
  limiteAtivacaoAluno,
  ativarContaAlunoController,
)

publicRouter.post(
  '/equipe/convites/aceitar',
  limiteAceiteConvite,
  aceitarConviteEquipeController,
)
publicRouter.post('/equipe/convites/consultar', limiteAceiteConvite, consultarConviteEquipeController)
