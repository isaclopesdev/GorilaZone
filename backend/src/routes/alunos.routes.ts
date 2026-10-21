import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  atualizarDadosAlunoController,
  atualizarStatusAlunoController,
  buscarAlunoPorIdController,
  criarAlunoController,
  listarAlunosController,
} from '../modules/alunos/alunos.controller.js'

export const alunosRouter = Router()

alunosRouter.use(autenticar)

alunosRouter.get(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
    'PROFESSOR',
  ),
  listarAlunosController,
)

alunosRouter.post(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  criarAlunoController,
)

alunosRouter.get(
  '/:alunoId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
    'PROFESSOR',
  ),
  buscarAlunoPorIdController,
)

alunosRouter.patch(
  '/:alunoId/status',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  atualizarStatusAlunoController,
)

alunosRouter.patch(
  '/:alunoId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  atualizarDadosAlunoController,
)