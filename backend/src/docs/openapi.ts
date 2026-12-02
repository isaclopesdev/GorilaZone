import { z, type ZodType } from 'zod'

import { catalogo, type Operacao } from './catalogo.js'
import { obj, ref, schemas, texto, uuid, type Schema } from './schemas.js'

const erros: Record<number, string> = {
  400: 'Corpo ou parâmetros inválidos.',
  401: 'Sessão ausente, inválida ou expirada.',
  403: 'A operação exige outro perfil ou vínculo.',
  404: 'Registro não encontrado no contexto da academia.',
  409: 'Conflito com o estado atual do registro.',
  410: 'Código expirado, revogado ou indisponível.',
  422: 'Entrada rejeitada por uma regra de validação.',
  429: 'Limite de tentativas atingido.',
  500: 'Erro inesperado na API.',
  503: 'Serviço necessário indisponível.',
}

const dataCivil = { type: 'string', format: 'date', example: '2026-10-01' }
const campos: Record<string, Schema> = {
  cpf: { ...texto, description: 'CPF válido, com ou sem pontuação.' },
  telefone: { ...texto, description: 'Telefone com DDD.' },
  cnpj: { ...texto, description: 'CNPJ válido, com ou sem pontuação.' },
  inicioEm: dataCivil, fimEm: dataCivil, dataInicio: dataCivil, dataFim: dataCivil,
  pagoEm: dataCivil, dataNascimento: dataCivil, avaliadoEm: dataCivil,
  competencia: { ...texto, pattern: '^[0-9]{4}-(0[1-9]|1[0-2])$', example: '2026-10' },
}

function completar(schema: Schema, nome?: string): Schema {
  if (schema.properties && typeof schema.properties === 'object') {
    return {
      ...schema,
      properties: Object.fromEntries(Object.entries(schema.properties).map(
        ([chave, valor]) => [chave, completar(valor as Schema, chave)],
      )),
    }
  }
  for (const chave of ['anyOf', 'oneOf', 'allOf']) {
    const alternativas = schema[chave]
    if (Array.isArray(alternativas)) {
      return { ...schema, [chave]: alternativas.map((valor: Schema) => completar(valor, nome)) }
    }
  }
  if (schema.items && typeof schema.items === 'object') {
    return { ...schema, items: completar(schema.items as Schema) }
  }
  if (nome && !schema.type && !schema.enum && !schema.$ref) return { ...(campos[nome] ?? texto), ...schema }
  return schema
}

function entrada(schema: ZodType) {
  const { $schema: _dialeto, ...json } = z.toJSONSchema(schema, {
    io: 'input', unrepresentable: 'any', target: 'draft-2020-12',
  })
  return completar(json)
}

function parametros(op: Operacao) {
  const caminho = Array.from(op.caminho.matchAll(/\{([^}]+)\}/g), ([, nome]) => ({
    name: nome, in: 'path', required: true, description: 'Identificador do registro.', schema: uuid,
  }))
  if (!op.consulta) return caminho
  const query = entrada(op.consulta)
  const required = Array.isArray(query.required) ? query.required : []
  const filtros = Object.entries((query.properties ?? {}) as Record<string, Schema>).map(([nome, schema]) => ({
    name: nome, in: 'query', required: required.includes(nome), schema,
  }))
  return [...caminho, ...filtros]
}

const json = (schema: Schema) => ({ 'application/json': { schema } })

function formatar(op: Operacao) {
  const args = parametros(op)
  const corpo = op.corpo ? entrada(op.corpo) : undefined
  const sucesso = op.sucesso ?? 200
  const codigos = new Set([
    ...(op.papeis ? [401, 403] : []),
    ...(op.corpo || op.consulta || args.length ? [400, 422] : []),
    ...(op.erros ?? []), 500,
  ])
  const responses = Object.fromEntries([...codigos].sort().map((codigo) => [
    String(codigo), {
      description: erros[codigo] ?? 'Erro da API.',
      content: json(op.semEnvelope && codigo === 503 ? ref('Saude') : ref('Erro')),
    },
  ]))
  responses[sucesso] = {
    description: sucesso === 201 ? 'Recurso criado.' : sucesso === 202 ? 'Solicitação aceita.' : 'Operação concluída.',
    content: json(op.dados ? op.semEnvelope ? op.dados : obj({ message: texto, data: op.dados }) : ref('Mensagem')),
    ...(op.retornaCookie ? { headers: { 'Set-Cookie': {
      description: 'Em WEB, o navegador recebe ou limpa o cookie HttpOnly de renovação.', schema: texto,
    } } } : {}),
  }
  if (op.repeticao) responses[200] = { ...responses[sucesso]!, description: 'Recibo da mesma operação já confirmada.' }
  const caminho = op.caminho.replace(/[{}]/g, '').split('/').filter(Boolean).join('_').replaceAll('-', '_')
  return {
    tags: [op.tag], summary: op.resumo, operationId: op.metodo + '_' + (caminho || 'raiz'),
    description: [
      op.descricao,
      op.papeis ? 'Perfis autorizados: ' + op.papeis.join(', ') + '.' : 'Operação sem token Bearer.',
    ].filter(Boolean).join('\n\n'),
    security: op.papeis ? [{ Bearer: [] }] : op.cookie ? [{ CookieRenovacao: [] }, {}] : [],
    ...(op.papeis ? { 'x-papeis': op.papeis } : {}),
    ...(args.length ? { parameters: args } : {}),
    ...(corpo ? { requestBody: { required: true, content: { 'application/json': {
      schema: corpo, ...(op.exemplo ? { example: op.exemplo } : {}),
    } } } } : {}),
    responses,
  }
}

const paths: Record<string, Record<string, ReturnType<typeof formatar>>> = {}
for (const op of catalogo) {
  const metodos = paths[op.caminho] ??= {}
  if (metodos[op.metodo]) throw new Error('Operação duplicada ' + op.caminho)
  metodos[op.metodo] = formatar(op)
}
export const openapi = {
  openapi: '3.1.0',
  info: {
    title: 'GorilaZone API',
    version: '1.1.0',
    description: [
      'API da GorilaZone para operação multiacademia e aplicativo do aluno.',
      'Abra Sistema e execute a rota de saúde. Depois abra Autenticação e execute o login.',
      'Copie data.accessToken, clique em Authorize e cole o token. As rotas protegidas usam a academia ativa da sessão.',
      'Em WEB, o navegador envia o cookie de renovação na mesma origem. Em MOBILE, envie data.refreshToken no corpo.',
      'Valores monetários usam centavos. Datas civis informadas na agenda usam AAAA-MM-DD.',
    ].join('\n\n'),
  },
  servers: [{ url: '/api', description: 'API na mesma origem do Swagger' }],
  tags: Array.from(new Set(catalogo.map((op) => op.tag)), (name) => ({ name })),
  paths,
  components: {
    securitySchemes: {
      Bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      CookieRenovacao: { type: 'apiKey', in: 'cookie', name: 'gorilazone_refresh_token' },
    },
    schemas,
  },
}
