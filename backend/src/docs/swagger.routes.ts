import { createRequire } from 'node:module'
import { Router } from 'express'
import helmet from 'helmet'

import { openapi } from './openapi.js'

const require = createRequire(import.meta.url)
const bundle = require.resolve('swagger-ui-dist/swagger-ui-bundle.js')
const estilos = require.resolve('swagger-ui-dist/swagger-ui.css')
export const swaggerRouter = Router()

swaggerRouter.get('/openapi.json', (_request, response) => {
  response.set('Cache-Control', 'no-store').json(openapi)
})

swaggerRouter.get('/docs', helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", 'data:'], connectSrc: ["'self'"], upgradeInsecureRequests: null,
  },
}), (_request, response) => {
  response.set('Cache-Control', 'no-store').type('html').send(`<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>GorilaZone API · Swagger</title>
  <link rel="stylesheet" href="/api/docs/swagger-ui.css">
  <style>
    body { margin: 0; background: #f8f7f4; }
    header { background: #181614; color: #fff7eb; padding: 18px 5%; font: 700 18px system-ui; }
    header span { color: #ffb96e; font-weight: 500; margin-left: 12px; }
  </style>
</head>
<body>
  <header>GORILAZONE <span>DOCUMENTAÇÃO DA API</span></header>
  <main id="swagger-ui"></main>
  <script src="/api/docs/swagger-ui-bundle.js"></script>
  <script src="/api/docs/iniciar.js"></script>
</body>
</html>`)
})
swaggerRouter.get('/docs/swagger-ui.css', (_request, response) => response.sendFile(estilos))
swaggerRouter.get('/docs/swagger-ui-bundle.js', (_request, response) => response.sendFile(bundle))
swaggerRouter.get('/docs/iniciar.js', (_request, response) => {
  response.type('js').send(`SwaggerUIBundle({
    url: '/api/openapi.json',
    dom_id: '#swagger-ui',
    validatorUrl: null,
    persistAuthorization: false,
    docExpansion: 'none',
    displayRequestDuration: true,
    withCredentials: true
  });`)
})
