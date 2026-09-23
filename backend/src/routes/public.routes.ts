import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'

import { criarLeadComercialController } from '../modules/comercial/comercial.controller.js'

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

export const publicRouter = Router()

publicRouter.post(
  '/leads',
  limiteSolicitacoesComerciais,
  criarLeadComercialController,
)