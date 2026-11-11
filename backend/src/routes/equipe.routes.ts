import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  atualizarMembroEquipeController,
  atualizarStatusMembroEquipeController,
  buscarMembroEquipePorIdController,
  criarConviteEquipeController,
  listarEquipeController,
  reemitirConviteEquipeController,
  revogarConviteEquipeController,
} from '../modules/equipe/equipe.controller.js'

export const equipeRouter = Router()

equipeRouter.use(autenticar)

equipeRouter.get(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  listarEquipeController,
  reemitirConviteEquipeController,
  revogarConviteEquipeController,
)

equipeRouter.post(
  '/convites',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  criarConviteEquipeController,
)

equipeRouter.post('/convites/:conviteId/reemitir', autorizarPapeis('PROPRIETARIO', 'ADMINISTRADOR'), reemitirConviteEquipeController)
equipeRouter.post('/convites/:conviteId/revogar', autorizarPapeis('PROPRIETARIO', 'ADMINISTRADOR'), revogarConviteEquipeController)

equipeRouter.get(
  '/:membroId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  buscarMembroEquipePorIdController,
)

equipeRouter.patch(
  '/:membroId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  atualizarMembroEquipeController,
)

equipeRouter.patch(
  '/:membroId/status',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  atualizarStatusMembroEquipeController,
)