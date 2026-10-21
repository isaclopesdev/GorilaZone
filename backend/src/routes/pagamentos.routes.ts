import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  buscarPagamentoPorIdController,
  criarPagamentoController,
  estornarPagamentoController,
  listarMeusPagamentosController,
  listarPagamentosController,
} from '../modules/pagamentos/pagamentos.controller.js'

export const pagamentosRouter =
  Router()

pagamentosRouter.use(autenticar)

pagamentosRouter.get(
  '/meus',
  autorizarPapeis(
    'ALUNO',
  ),
  listarMeusPagamentosController,
)

pagamentosRouter.get(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  listarPagamentosController,
)

pagamentosRouter.post(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  criarPagamentoController,
)

pagamentosRouter.get(
  '/:pagamentoId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  buscarPagamentoPorIdController,
)

pagamentosRouter.post(
  '/:pagamentoId/estornar',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
  ),
  estornarPagamentoController,
)