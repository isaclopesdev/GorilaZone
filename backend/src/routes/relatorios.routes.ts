import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  relatorioFinanceiroController,
  relatorioFrequenciaController,
  relatorioRiscoAbandonoController,
} from '../modules/dashboard-relatorios/dashboard-relatorios.controller.js'

export const relatoriosRouter =
  Router()

relatoriosRouter.use(
  autenticar,
)

relatoriosRouter.get(
  '/financeiro',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  relatorioFinanceiroController,
)

relatoriosRouter.get(
  '/frequencia',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  relatorioFrequenciaController,
)

relatoriosRouter.get(
  '/risco-abandono',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'PROFESSOR',
  ),
  relatorioRiscoAbandonoController,
)