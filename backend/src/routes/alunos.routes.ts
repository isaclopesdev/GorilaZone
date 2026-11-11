import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  atualizarDadosAlunoController,
  atualizarMeuPerfilAlunoController,
  atualizarStatusAlunoController,
  buscarAlunoPorIdController,
  buscarMeuPerfilAlunoController,
  criarAlunoController,
  criarCodigoAtivacaoAlunoController,
  listarAlunosController,
} from '../modules/alunos/alunos.controller.js'

export const alunosRouter = Router()

alunosRouter.use(autenticar)

alunosRouter.get(
  '/meu-perfil',
  autorizarPapeis('ALUNO'),
  buscarMeuPerfilAlunoController,
)

alunosRouter.patch('/meu-perfil', autorizarPapeis('ALUNO'), atualizarMeuPerfilAlunoController)

alunosRouter.post(
  '/:alunoId/ativacao',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ),
  criarCodigoAtivacaoAlunoController,
)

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
