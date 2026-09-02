import { Router } from 'express'
import { prisma } from '../lib/prisma.js'

export const healthRouter = Router()

healthRouter.get('/', async (_request, response) => {
  try {
    await prisma.$queryRaw`SELECT 1`

    return response.status(200).json({
      status: 'online',
      database: 'online',
      application: 'GorilaZone API',
      version: '0.2.0',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Erro ao verificar o PostgreSQL:', error)

    return response.status(503).json({
      status: 'offline',
      database: 'offline',
      application: 'GorilaZone API',
      timestamp: new Date().toISOString(),
    })
  }
})