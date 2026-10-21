import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  buscarNotificacaoController,
  criarNotificacaoController,
  listarMinhasNotificacoesController,
  listarNotificacoesController,
  marcarNotificacaoComoLidaController,
  marcarTodasComoLidasController,
} from '../modules/notificacoes/notificacoes.controller.js'

export const notificacoesRouter =
  Router()

notificacoesRouter.use(
  autenticar,
)

notificacoesRouter.get(
  '/minhas',
  autorizarPapeis(
    'ALUNO',
  ),
  listarMinhasNotificacoesController,
)

notificacoesRouter.patch(
  '/minhas/lidas',
  autorizarPapeis(
    'ALUNO',
  ),
  marcarTodasComoLidasController,
)

notificacoesRouter.patch(
  '/minhas/:notificacaoId/lida',
  autorizarPapeis(
    'ALUNO',
  ),
  marcarNotificacaoComoLidaController,
)

notificacoesRouter.get(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
    'PROFESSOR',
  ),
  listarNotificacoesController,
)

notificacoesRouter.post(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
    'PROFESSOR',
  ),
  criarNotificacaoController,
)

notificacoesRouter.get(
  '/:notificacaoId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
    'PROFESSOR',
  ),
  buscarNotificacaoController,
)