import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'

import { catalogo } from '../src/docs/catalogo.ts'
import { openapi } from '../src/docs/openapi.ts'

const fonte = new URL('../src/', import.meta.url)
const ler = (caminho) => readFile(new URL(caminho, fonte), 'utf8')
const chave = (metodo, caminho) => metodo + ' ' + caminho

test('cada rota operacional da API aparece uma vez no contrato', async () => {
  const app = await ler('app.ts')
  const montagem = new Map(Array.from(
    app.matchAll(/app\.use\('\/api\/([^']+)', (\w+Router)\)/g),
    ([, prefixo, roteador]) => [roteador, '/' + prefixo],
  ))
  assert.match(app, /app\.get\('\/api'/)
  const reais = [chave('get', '/')]
  for (const arquivo of await readdir(new URL('routes/', fonte))) {
    const conteudo = await ler('routes/' + arquivo)
    const nome = /export const (\w+Router)\s*=/.exec(conteudo)?.[1]
    assert.ok(nome && montagem.has(nome), arquivo)
    const operacoes = new RegExp(nome + "\\.(get|post|put|patch|delete)\\(\\s*'([^']*)'", 'g')
    for (const [, metodo, subrota] of conteudo.matchAll(operacoes)) {
      const caminho = montagem.get(nome) + (subrota === '/' ? '' : subrota)
      reais.push(chave(metodo, caminho.replace(/:(\w+)/g, '{$1}')))
    }
  }
  const documentadas = Object.entries(openapi.paths).flatMap(([caminho, metodos]) =>
    Object.keys(metodos).map((metodo) => chave(metodo, caminho)),
  )
  assert.deepEqual(documentadas.sort(), reais.sort())
  assert.equal(new Set(documentadas).size, documentadas.length)
  const ids = Object.values(openapi.paths).flatMap(Object.values).map((op) => op.operationId)
  assert.equal(new Set(ids).size, ids.length)
  console.log(documentadas.length + ' operações documentadas.')
})

test('exemplos, referências e exportação correspondem ao catálogo', async () => {
  for (const op of catalogo) {
    if (op.exemplo !== undefined) {
      const resultado = op.corpo.safeParse(op.exemplo)
      assert.ok(resultado.success, chave(op.metodo, op.caminho) + ' ' + JSON.stringify(resultado.error))
    }
  }

  function conferirRefs(valor) {
    if (valor === null || typeof valor !== 'object') return
    if (typeof valor.$ref === 'string') {
      const partes = valor.$ref.split('/').slice(1)
      assert.ok(partes.reduce((objeto, chave) => objeto?.[chave], openapi), valor.$ref)
    }
    for (const campo of Object.values(valor)) conferirRefs(campo)
  }

  conferirRefs(openapi)
  const exportado = JSON.parse(await readFile(new URL('../docs/openapi.json', import.meta.url), 'utf8'))
  assert.deepEqual(exportado, JSON.parse(JSON.stringify(openapi)), 'Atualize com npm run docs:export.')
})
