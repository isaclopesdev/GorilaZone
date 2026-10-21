import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  resumoDashboardController,
} from '../modules/dashboard-relatorios/dashboard-relatorios.controller.js'

export const dashboardRouter =
  Router()

dashboardRouter.use(
  autenticar,
)

dashboardRouter.get(
  '/resumo',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  resumoDashboardController,
)