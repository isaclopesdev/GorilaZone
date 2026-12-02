import { Router } from 'express'
import { z } from 'zod'
import { autenticar } from '../middlewares/auth.middleware.js'
import { autorizarPapeis } from '../middlewares/authorization.middleware.js'
import * as schema from '../modules/acompanhamento/acompanhamento.schema.js'
import { criarTarefa, detalhar, listar, registrar } from '../modules/acompanhamento/acompanhamento.service.js'

export const acompanhamentoRouter = Router()
const direcao = autorizarPapeis('PROPRIETARIO', 'ADMINISTRADOR')
acompanhamentoRouter.use(autenticar, autorizarPapeis('PROPRIETARIO','ADMINISTRADOR','RECEPCIONISTA','PROFESSOR'))
acompanhamentoRouter.get('/', async (req, res) => {
  const data = await listar(req.autenticacao!, schema.filtros.parse(req.query))
  res.json({ message: 'Tarefas da equipe.', data })
})
acompanhamentoRouter.post('/', direcao, async (req, res) => {
  const data = await criarTarefa(req.autenticacao!, schema.criar.parse(req.body))
  res.status(data.reutilizada ? 200 : 201).json({ message: 'Tarefa disponível.', data })
})
acompanhamentoRouter.get('/:tarefaId', async (req, res) => {
  const data = await detalhar(req.autenticacao!, z.uuid().parse(req.params.tarefaId), schema.pagina.parse(req.query))
  res.json({ message: 'Tarefa e histórico.', data })
})
acompanhamentoRouter.post('/:tarefaId/interacoes', async (req, res) => {
  const data = await registrar(req.autenticacao!, z.uuid().parse(req.params.tarefaId), schema.interagir.parse(req.body))
  res.json({ message: 'Interação registrada.', data })
})
