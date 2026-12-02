import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { swaggerRouter } from './docs/swagger.routes.js'
import {
  rotaNaoEncontrada,
  tratarErro,
} from './middlewares/error.middleware.js'
import { acompanhamentoRouter } from './routes/acompanhamento.routes.js'
import { authRouter } from './routes/auth.routes.js'
import { contaRouter } from './routes/conta.routes.js'
import { alunosRouter } from './routes/alunos.routes.js'
import { healthRouter } from './routes/health.routes.js'
import { publicRouter } from './routes/public.routes.js'
import { equipeRouter } from './routes/equipe.routes.js'
import { planosRouter } from './routes/planos.routes.js'
import { matriculasRouter } from './routes/matriculas.routes.js'
import { pagamentosRouter } from './routes/pagamentos.routes.js'
import { treinosRouter } from './routes/treinos.routes.js'
import { avaliacoesRouter } from './routes/avaliacoes.routes.js'
import { frequenciasRouter } from './routes/frequencias.routes.js'
import { notificacoesRouter } from './routes/notificacoes.routes.js'
import { dashboardRouter } from './routes/dashboard.routes.js'
import { relatoriosRouter } from './routes/relatorios.routes.js'


export const app = express()

app.disable('x-powered-by')

app.use(helmet())

app.use(
  cors({
    origin: env.webUrl,
    credentials: true,
  }),
)


app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

app.get('/api', (_request, response) => {
  return response.status(200).json({
    message: 'Bem-vindo à API GorilaZone.',
  })
})

if (env.swaggerHabilitado) app.use('/api', swaggerRouter)

app.use('/api/acompanhamento', acompanhamentoRouter)
app.use('/api/health', healthRouter)
app.use('/api/auth', authRouter)
app.use('/api/conta', contaRouter)
app.use('/api/alunos', alunosRouter)
app.use('/api/equipe', equipeRouter)
app.use('/api/public', publicRouter)
app.use('/api/planos', planosRouter)
app.use('/api/matriculas', matriculasRouter)
app.use('/api/pagamentos', pagamentosRouter)
app.use('/api/treinos', treinosRouter)
app.use('/api/avaliacoes', avaliacoesRouter)
app.use('/api/frequencias', frequenciasRouter)
app.use('/api/notificacoes', notificacoesRouter)
app.use('/api/dashboard', dashboardRouter)
app.use('/api/relatorios', relatoriosRouter)

app.use(rotaNaoEncontrada)
app.use(tratarErro)