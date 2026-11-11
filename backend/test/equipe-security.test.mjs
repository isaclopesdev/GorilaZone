import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tratarErro } from '../src/middlewares/error.middleware.ts'

test('convites não expõem tokens em erros, logs ou diagnóstico de desenvolvimento', () => {
  const segredo = 'sensitive-invitation-token'
  const original = console.error
  const logs = []
  const resposta = { statusCode: 0, body: null, status(n) { this.statusCode = n; return this }, json(body) { this.body = body; return this } }
  try {
    console.error = (...args) => logs.push(args)
    tratarErro(Object.assign(new SyntaxError(segredo), { body: segredo }), { path: '/api/public/equipe/convites/aceitar' }, resposta, () => {})
    assert.equal(resposta.statusCode, 400)
    assert.equal(logs.length, 0)
    assert.equal(JSON.stringify(resposta.body).includes(segredo), false)
    tratarErro(new Error(segredo), { path: '/api/public/equipe/convites/consultar' }, resposta, () => {})
    assert.equal(resposta.statusCode, 500)
    assert.equal(JSON.stringify(resposta.body).includes(segredo), false)
    assert.equal(JSON.stringify(logs).includes(segredo), false)
    assert.equal('developmentMessage' in resposta.body.error, false)
  } finally { console.error = original }
})
