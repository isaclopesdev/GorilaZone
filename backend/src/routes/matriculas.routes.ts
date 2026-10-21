import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  atualizarMatriculaController,
  atualizarStatusMatriculaController,
  buscarMatriculaPorIdController,
  buscarMinhaMatriculaController,
  criarMatriculaController,
  listarMatriculasController,
} from '../modules/matriculas/matriculas.controller.js'

export const matriculasRouter =
  Router()

matriculasRouter.use(autenticar)

matriculasRouter.get(
  '/minha',
  autorizarPapeis('ALUNO'),
  buscarMinhaMatriculaController,
)

matriculasRouter.get(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  listarMatriculasController,
)

matriculasRouter.post(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  criarMatriculaController,
)

matriculasRouter.get(
  '/:matriculaId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  buscarMatriculaPorIdController,
)

matriculasRouter.patch(
  '/:matriculaId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  atualizarMatriculaController,
)

matriculasRouter.patch(
  '/:matriculaId/status',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  atualizarStatusMatriculaController,
)