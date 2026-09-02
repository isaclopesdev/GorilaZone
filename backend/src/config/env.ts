import 'dotenv/config'

const parsedPort = Number(process.env.PORT ?? 3333)
const databaseUrl = process.env.DATABASE_URL

if (Number.isNaN(parsedPort)) {
  throw new Error('A variável PORT precisa ser um número.')
}

if (!databaseUrl) {
  throw new Error('A variável DATABASE_URL não foi configurada.')
}

export const env = {
  port: parsedPort,
  webUrl: process.env.WEB_URL ?? 'http://localhost:5173',
  nodeEnv: process.env.NODE_ENV ?? 'development',
  databaseUrl,
}