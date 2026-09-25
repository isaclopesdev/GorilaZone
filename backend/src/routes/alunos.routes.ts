import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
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