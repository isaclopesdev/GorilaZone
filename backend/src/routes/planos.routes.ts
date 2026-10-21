import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  atualizarPlanoController,
  atualizarStatusPlanoController,
  buscarPlanoPorIdController,
  criarPlanoController,
  listarPlanosController,
} from '../modules/planos/planos.controller.js'

export const planosRouter = Router()

planosRouter.use(autenticar)

planosRouter.get(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  listarPlanosController,
)

planosRouter.post(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  criarPlanoController,
)

planosRouter.get(
  '/:planoId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  buscarPlanoPorIdController,
)

planosRouter.patch(
  '/:planoId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  atualizarPlanoController,
)

planosRouter.patch(
  '/:planoId/status',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  atualizarStatusPlanoController,
)