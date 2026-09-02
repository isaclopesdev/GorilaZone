import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { healthRouter } from './routes/health.routes.js'

export const app = express()

app.use(helmet())
app.use(cors({ origin: env.webUrl }))
app.use(express.json())

app.get('/api', (_request, response) => {
  return response.status(200).json({
    message: 'Bem-vindo à API GorilaZone.',
  })
})

app.use('/api/health', healthRouter)

app.use((_request, response) => {
  return response.status(404).json({
    error: 'Rota não encontrada.',
  })
})

