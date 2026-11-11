import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),

  PORT: z.coerce.number().int().min(1).max(65535).default(3333),

  WEB_URL: z.string().url().default('http://localhost:5173'),

  DATABASE_URL: z
    .string()
    .min(1, 'A variável DATABASE_URL não foi configurada.'),

  JWT_ACCESS_SECRET: z
    .string()
    .min(64, 'JWT_ACCESS_SECRET precisa ter pelo menos 64 caracteres.'),

  ACCESS_TOKEN_TTL_MINUTES: z.coerce
    .number()
    .int()
    .min(5)
    .max(60)
    .default(15),

  REFRESH_TOKEN_TTL_DAYS: z.coerce
    .number()
    .int()
    .min(1)
    .max(90)
    .default(30),

  JWT_ISSUER: z.string().min(3).default('gorilazone-api'),

  JWT_AUDIENCE: z.string().min(3).default('gorilazone-clients'),
  SMTP_URL: z.url({ protocol: /^smtps?$/ }).optional(),
  SMTP_FROM: z.email().optional(),
  SWAGGER_HABILITADO: z.enum(['true', 'false']).optional(),
}).refine(
  (dados) => Boolean(dados.SMTP_URL) === Boolean(dados.SMTP_FROM),
  { message: 'Configure SMTP_URL e SMTP_FROM juntos.', path: ['SMTP_URL'] },
)

const resultado = envSchema.safeParse(process.env)

if (!resultado.success) {
  const mensagens = resultado.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('\n')

  throw new Error(`Variáveis de ambiente inválidas:\n${mensagens}`)
}

const dados = resultado.data

export const env = Object.freeze({
  nodeEnv: dados.NODE_ENV,
  isProduction: dados.NODE_ENV === 'production',
  port: dados.PORT,
  webUrl: dados.WEB_URL,
  databaseUrl: dados.DATABASE_URL,
  jwtAccessSecret: dados.JWT_ACCESS_SECRET,
  accessTokenTtlMinutes: dados.ACCESS_TOKEN_TTL_MINUTES,
  refreshTokenTtlDays: dados.REFRESH_TOKEN_TTL_DAYS,
  jwtIssuer: dados.JWT_ISSUER,
  jwtAudience: dados.JWT_AUDIENCE,
  smtpUrl: dados.SMTP_URL,
  smtpFrom: dados.SMTP_FROM,
  swaggerHabilitado: dados.SWAGGER_HABILITADO === undefined
    ? dados.NODE_ENV !== 'production'
    : dados.SWAGGER_HABILITADO === 'true',
})