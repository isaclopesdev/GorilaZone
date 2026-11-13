import { test } from 'node:test'
import assert from 'node:assert/strict'
import { criarCacheSessao, descartarCacheSessao, chaveContextoSessao } from '../src/app/session-query-client.ts'
import { podeAcessarModulo } from '../src/core/auth/access-policy.ts'
import { definirAccessToken, obterAccessToken, obterVersaoSessao, removerAccessToken } from '../src/core/http/access-token.ts'
test('alunos bloqueia acesso direto do professor e do aluno', () => {
  for (const role of ['PROFESSOR', 'ALUNO'])
    assert.equal(podeAcessarModulo(role, 'alunos'), false)
  for (const role of ['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA'])
    assert.equal(podeAcessarModulo(role, 'alunos'), true)
})
test('perfis seguem as permissões da API e módulos desconhecidos são negados', () => {
  assert.equal(podeAcessarModulo('RECEPCIONISTA', 'retencao'), false)
  assert.equal(podeAcessarModulo('PROFESSOR', 'retencao'), true)
  assert.equal(podeAcessarModulo('RECEPCIONISTA', 'relatorios'), true)
  assert.equal(podeAcessarModulo('PROFESSOR', 'comunicacao'), true)
  assert.equal(podeAcessarModulo('ADMINISTRADOR', 'equipe'), true)
  assert.equal(podeAcessarModulo('PROPRIETARIO', 'nao-existe'), false)
})
test('mudança de conta, academia ou papel troca a identidade do cache', () => {
  const original = chaveContextoSessao('u1', 'a1', 'ADMINISTRADOR')
  for (const other of [chaveContextoSessao('u2', 'a1', 'ADMINISTRADOR'), chaveContextoSessao('u1', 'a2', 'ADMINISTRADOR'), chaveContextoSessao('u1', 'a1', 'PROFESSOR'), chaveContextoSessao()])
    assert.notEqual(original, other)
})
test('mesma queryKey não compartilha dados entre duas sessões', () => {
  const a = criarCacheSessao(), b = criarCacheSessao()
  a.setQueryData(['alunos'], { alunos: [{ nome: 'Academia A' }] })
  assert.equal(b.getQueryData(['alunos']), undefined)
  b.setQueryData(['alunos'], { alunos: [{ nome: 'Academia B' }] })
  descartarCacheSessao(a)
  assert.equal(a.getQueryCache().getAll().length, 0)
  assert.deepEqual(b.getQueryData(['alunos']), { alunos: [{ nome: 'Academia B' }] })
  descartarCacheSessao(b)
})
test('resposta tardia da sessão encerrada não preenche o cache novo', async () => {
  const a = criarCacheSessao(), b = criarCacheSessao()
  let complete
  const pending = a.fetchQuery({ queryKey: ['dashboard'], queryFn: () => new Promise(resolve => { complete = resolve }) }).catch(() => undefined)
  descartarCacheSessao(a)
  complete({ academia: 'antiga' })
  await pending
  assert.equal(a.getQueryCache().getAll().length, 0)
  assert.equal(b.getQueryData(['dashboard']), undefined)
  descartarCacheSessao(b)
})
test('encerrar a sessão invalida a versão usada pelas renovações pendentes', () => {
  definirAccessToken('token-de-teste')
  const before = obterVersaoSessao()
  removerAccessToken()
  assert.equal(obterAccessToken(), null)
  assert.notEqual(obterVersaoSessao(), before)
})
import { criarChaveFormulario } from '../src/core/ui/local-key.ts'
test('linhas de treino têm chaves distintas sem depender de crypto.randomUUID', () => {
  const keys = Array.from({ length: 1000 }, () => criarChaveFormulario())
  assert.equal(new Set(keys).size, 1000)
})
