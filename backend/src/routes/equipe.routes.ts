import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  buscarMembroEquipePorIdController,
  criarConviteEquipeController,
  listarEquipeController,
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
)

equipeRouter.post(
  '/convites',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  criarConviteEquipeController,
)

equipeRouter.get(
  '/:membroId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  buscarMembroEquipePorIdController,
)