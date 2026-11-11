import { Router } from 'express'

import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'

import {
  atualizarProgressoExecucaoTreinoController,
  buscarExecucaoEmAndamentoController,
  cancelarExecucaoTreinoController,
  atualizarStatusTreinoController,
  atualizarTreinoController,
  buscarTreinoController,
  buscarTreinoHojeController,
  criarTreinoController,
  finalizarExecucaoTreinoController,
  iniciarExecucaoTreinoController,
  listarMeuHistoricoTreinosController,
  listarMeusTreinosController,
  listarTreinosController,
} from '../modules/treinos/treinos.controller.js'

export const treinosRouter =
  Router()

treinosRouter.use(autenticar)

treinosRouter.get(
  '/meus',
  autorizarPapeis(
    'ALUNO',
  ),
  listarMeusTreinosController,
)

treinosRouter.get(
  '/hoje',
  autorizarPapeis(
    'ALUNO',
  ),
  buscarTreinoHojeController,
)

treinosRouter.get(
  '/execucoes/em-andamento',
  autorizarPapeis('ALUNO'),
  buscarExecucaoEmAndamentoController,
)

treinosRouter.get(
  '/meu-historico',
  autorizarPapeis(
    'ALUNO',
  ),
  listarMeuHistoricoTreinosController,
)

treinosRouter.patch(
  '/execucoes/:execucaoId/progresso',
  autorizarPapeis('ALUNO'),
  atualizarProgressoExecucaoTreinoController,
)

treinosRouter.patch(
  '/execucoes/:execucaoId/cancelar',
  autorizarPapeis('ALUNO'),
  cancelarExecucaoTreinoController,
)

treinosRouter.patch(
  '/execucoes/:execucaoId/finalizar',
  autorizarPapeis(
    'ALUNO',
  ),
  finalizarExecucaoTreinoController,
)

treinosRouter.get(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'PROFESSOR',
  ),
  listarTreinosController,
)

treinosRouter.post(
  '/',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'PROFESSOR',
  ),
  criarTreinoController,
)

treinosRouter.get(
  '/:treinoId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'PROFESSOR',
  ),
  buscarTreinoController,
)

treinosRouter.patch(
  '/:treinoId',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'PROFESSOR',
  ),
  atualizarTreinoController,
)

treinosRouter.patch(
  '/:treinoId/status',
  autorizarPapeis(
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'PROFESSOR',
  ),
  atualizarStatusTreinoController,
)

treinosRouter.post(
  '/:treinoId/execucoes',
  autorizarPapeis(
    'ALUNO',
  ),
  iniciarExecucaoTreinoController,
)