import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  atualizarAvaliacaoController,
  buscarAvaliacaoController,
  criarAvaliacaoController,
  listarAvaliacoesController,
  listarMinhasAvaliacoesController,
} from '../modules/avaliacoes/avaliacoes.controller.js'

export const avaliacoesRouter =
  Router()

avaliacoesRouter.use(autenticar)

avaliacoesRouter.get(
  '/minhas',
  autorizarPapeis(
    'ALUNO',
  ),
  listarMinhasAvaliacoesController,
)

avaliacoesRouter.get(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'PROFESSOR',
  ),
  listarAvaliacoesController,
)

avaliacoesRouter.post(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'PROFESSOR',
  ),
  criarAvaliacaoController,
)

avaliacoesRouter.get(
  '/:avaliacaoId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'PROFESSOR',
  ),
  buscarAvaliacaoController,
)

avaliacoesRouter.patch(
  '/:avaliacaoId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'PROFESSOR',
  ),
  atualizarAvaliacaoController,
)