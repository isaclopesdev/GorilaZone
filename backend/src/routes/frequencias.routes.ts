import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  gerarMeuQrController,
  listarFrequenciasController,
  listarMinhasFrequenciasController,
  registrarManualController,
  registrarQrController,
} from '../modules/frequencias/frequencias.controller.js'

export const frequenciasRouter =
  Router()

frequenciasRouter.use(autenticar)

frequenciasRouter.get(
  '/meu-qr',
  autorizarPapeis(
    'ALUNO',
  ),
  gerarMeuQrController,
)

frequenciasRouter.get(
  '/minhas',
  autorizarPapeis(
    'ALUNO',
  ),
  listarMinhasFrequenciasController,
)

frequenciasRouter.get(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  listarFrequenciasController,
)

frequenciasRouter.post(
  '/manual',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  registrarManualController,
)

frequenciasRouter.post(
  '/qr',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  registrarQrController,
)