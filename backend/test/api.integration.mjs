import 'dotenv/config'

import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { setTimeout as esperar } from 'node:timers/promises'
import SwaggerParser from '@apidevtools/swagger-parser'
import Ajv2020 from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'
import { SMTPServer } from 'smtp-server'

const banco = new URL(process.env.DATABASE_URL ?? 'postgresql://invalid/')
if (process.env.NODE_ENV === 'production' || !['localhost', '127.0.0.1', '[::1]'].includes(banco.hostname) ||
    !['postgresql:', 'postgres:'].includes(banco.protocol) || !/^\/gorilazone_qa(?:_\d+)?$/.test(banco.pathname)) {
  throw new Error('Use um PostgreSQL local com um banco vazio gorilazone_qa já migrado.')
}
process.env.NODE_ENV = 'test'

const spec = JSON.parse(await readFile(new URL('../docs/openapi.json', import.meta.url), 'utf8'))
await SwaggerParser.validate(structuredClone(spec))
const ajv = new Ajv2020({ strict: false, allErrors: true })
addFormats(ajv)
const validador = new Map()
const sucessos = new Set()
let rejeicoes = 0

const caixa = []
const smtp = new SMTPServer({
  authOptional: true,
  disabledCommands: ['AUTH', 'STARTTLS'],
  onRcptTo(endereco, _sessao, concluir) {
    concluir(endereco.address.endsWith('@example.com') ? undefined : new Error('Destinatário fictício obrigatório.'))
  },
  onData(fluxo, _sessao, concluir) {
    let mensagem = ''
    fluxo.setEncoding('utf8')
    fluxo.on('data', (parte) => { mensagem += parte })
    fluxo.once('error', concluir)
    fluxo.once('end', () => {
      const codigo = /\b(?:[A-F0-9]{4}-){4}[A-F0-9]{4}\b/.exec(mensagem)?.[0]
      if (codigo) caixa.push(codigo)
      concluir()
    })
  },
})
smtp.listen(0, '127.0.0.1')
await once(smtp.server, 'listening')
process.env.SMTP_URL = 'smtp://127.0.0.1:' + smtp.server.address().port
process.env.SMTP_FROM = 'conta@example.com'
process.env.SWAGGER_HABILITADO = 'true'

const { app } = await import('../src/app.ts')
const { prisma } = await import('../src/lib/prisma.ts')
let servidor

async function receberCodigo() {
  for (let tentativa = 0; tentativa < 100 && caixa.length === 0; tentativa++) await esperar(50)
  assert.ok(caixa.length > 0, 'O código deve chegar à caixa SMTP local.')
  return caixa.shift()
}

const senha = 'GzTest0-' + randomBytes(12).toString('hex')
const senhaNova = 'GzNova1-' + randomBytes(12).toString('hex')
const senhaFinal = 'GzFinal2-' + randomBytes(12).toString('hex')
const semana = ['SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO', 'DOMINGO']

try {
  const [academias, usuarios] = await Promise.all([prisma.academia.count(), prisma.usuario.count()])
  assert.equal(academias + usuarios, 0, 'O banco de teste deve estar vazio.')
  servidor = app.listen(0, '127.0.0.1')
  await once(servidor, 'listening')
  const raiz = 'http://127.0.0.1:' + servidor.address().port + '/api'

  async function chamar(metodo, contrato, { token, corpo, ids = {}, status, query = '' } = {}) {
    const operacao = spec.paths[contrato]?.[metodo]
    assert.ok(operacao, metodo + ' ' + contrato)
    const codigo = status ?? Number(Object.keys(operacao.responses).find((valor) => valor.startsWith('2')))
    const caminho = contrato.replace(/\{([^}]+)\}/g, (_, nome) => {
      assert.ok(ids[nome], 'Falta o ID ' + nome)
      return encodeURIComponent(ids[nome])
    })
    const resposta = await fetch(raiz + caminho + query, {
      method: metodo.toUpperCase(),
      headers: {
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
    const json = await resposta.json()
    const contexto = metodo.toUpperCase() + ' ' + contrato
    assert.equal(resposta.status, codigo, contexto + ' ' + JSON.stringify(json.error ?? json.message ?? json.status))
    const esquema = operacao.responses[codigo]?.content?.['application/json']?.schema
    assert.ok(esquema, contexto + ' status ' + codigo + ' ausente no OpenAPI.')
    const chave = contexto + ' ' + codigo
    if (!validador.has(chave)) {
      validador.set(chave, ajv.compile({ ...esquema, components: { schemas: spec.components.schemas } }))
    }
    const validar = validador.get(chave)
    assert.ok(validar(json), chave + ' ' + JSON.stringify(validar.errors))
    if (codigo < 300) sucessos.add(contexto)
    else rejeicoes++
    return json.data ?? json
  }

  const get = (rota, token, ids, query) => chamar('get', rota, { token, ids, query })
  const post = (rota, corpo, token, ids) => chamar('post', rota, { token, corpo, ids })
  const patch = (rota, corpo, token, ids) => chamar('patch', rota, { token, corpo, ids })
  const login = (email, cliente, academiaSlug, credencial = senha) =>
    post('/auth/login', { email, cliente, academiaSlug, senha: credencial })

  await get('/')
  const saude = await get('/health')
  assert.equal(saude.database, 'online')
  await post('/public/leads', {
    nomeResponsavel: 'Camila Demo', email: 'contato@example.com', telefone: '11900000000',
    nomeAcademia: 'GorilaZone Teste', consentimentoContato: true,
  })

  const emailGestor = 'gestor-qa@example.com'
  const emailGestor2 = 'gestor-qa-2@example.com'
  const emailAluno = 'aluno-qa@example.com'
  const emailProfessor = 'professor-qa@example.com'
  const cadastro = (nome, email) => post('/auth/cadastro-academia', {
    academia: { nome }, proprietario: { nome: 'Gestor de teste', email, senha },
  })
  const centro = (await cadastro('GorilaZone Centro QA', emailGestor)).academia
  const vila = (await cadastro('GorilaZone Vila QA', emailGestor2)).academia
  const gestor = (await login(emailGestor, 'WEB')).accessToken
  const gestor2 = (await login(emailGestor2, 'WEB')).accessToken
  assert.equal((await get('/auth/me', gestor)).academiaAtual.id, centro.id)

  const convite = await post('/equipe/convites', {
    nome: 'Professor QA', email: emailProfessor, papel: 'PROFESSOR',
    professor: { cref: '123456-G/SP', especialidades: ['Força'] },
  }, gestor)
  const membro = { membroId: convite.membro.id }
  await post('/public/equipe/convites/consultar', { token: new URL(convite.linkAceite).hash.slice(1) })
  const paraRevogar = await post('/equipe/convites', { nome: 'Recepção QA', email: 'convite-revogar@example.com', papel: 'RECEPCIONISTA' }, gestor)
  const reemitido = await post('/equipe/convites/{conviteId}/reemitir', {}, gestor, { conviteId: paraRevogar.convite.id })
  await post('/equipe/convites/{conviteId}/revogar', {}, gestor, { conviteId: reemitido.convite.id })
  await post('/public/equipe/convites/aceitar', { token: new URL(convite.linkAceite).hash.slice(1), senha, confirmacaoSenha: senha })
  const professor = (await login(emailProfessor, 'WEB')).accessToken
  await get('/equipe', gestor)
  await get('/equipe/{membroId}', gestor, membro)
  await patch('/equipe/{membroId}', { nome: 'Professor Gustavo' }, gestor, membro)

  const aluno = (await post('/alunos', {
    nome: 'Aluno de teste', email: emailAluno, telefone: '11900000000',
  }, gestor)).aluno
  const aluno2 = (await post('/alunos', {
    nome: 'Aluno de teste', email: emailAluno, telefone: '21900000000',
  }, gestor2)).aluno
  const alunoIds = { alunoId: aluno.id }
  const aluno2Ids = { alunoId: aluno2.id }
  await get('/alunos', professor)
  await get('/alunos/{alunoId}', gestor, alunoIds)
  await patch('/alunos/{alunoId}', { telefone: '11911111111' }, gestor, alunoIds)
  await chamar('get', '/alunos/{alunoId}', { token: gestor2, ids: alunoIds, status: 404 })

  const { ativacao } = await post('/alunos/{alunoId}/ativacao', undefined, gestor, alunoIds)
  await post('/public/alunos/ativar', { codigo: ativacao.codigo, senha })
  await chamar('post', '/public/alunos/ativar', { corpo: { codigo: ativacao.codigo, senha }, status: 409 })
  const segundaAtivacao = await post('/alunos/{alunoId}/ativacao', undefined, gestor2, aluno2Ids)
  await post('/public/alunos/ativar', { codigo: segundaAtivacao.ativacao.codigo })
  await chamar('post', '/auth/login', { corpo: { email: emailAluno, senha, cliente: 'MOBILE' }, status: 409 })
  const sessao = await login(emailAluno, 'MOBILE', centro.slug)
  const sessao2 = await login(emailAluno, 'MOBILE', vila.slug)
  const alunoToken = sessao.accessToken
  const alunoToken2 = sessao2.accessToken
  await chamar('get', '/alunos', { status: 401 })
  await chamar('get', '/alunos', { token: alunoToken, status: 403 })
  assert.equal((await get('/alunos/meu-perfil', alunoToken)).aluno.id, aluno.id)
  assert.equal((await patch('/alunos/meu-perfil', { nome: 'Aluno atualizado', telefone: null }, alunoToken)).aluno.telefone, null)
  const outroCadastro = (await get('/alunos/meu-perfil', alunoToken2)).aluno
  assert.equal(outroCadastro.id, aluno2.id)
  assert.equal(outroCadastro.telefone, '21900000000')
  assert.equal(outroCadastro.usuario.nome, 'Aluno atualizado')

  const plano = (await post('/planos', { nome: 'Mensal', valorCentavos: 9900, periodicidade: 'MENSAL' }, gestor)).plano
  const plano2 = (await post('/planos', { nome: 'Plano Vila', valorCentavos: 15990, periodicidade: 'MENSAL' }, gestor2)).plano
  const planoIds = { planoId: plano.id }
  await get('/planos', gestor)
  await get('/planos/{planoId}', gestor, planoIds)
  await patch('/planos/{planoId}', { descricao: 'Acesso à academia' }, gestor, planoIds)

  assert.equal((await get('/matriculas/minha', alunoToken2)).matricula, null)
  const matricula = (await post('/matriculas', { alunoId: aluno.id, planoId: plano.id }, gestor)).matricula
  await post('/matriculas', { alunoId: aluno2.id, planoId: plano2.id }, gestor2)
  const matriculaIds = { matriculaId: matricula.id }
  await get('/matriculas', gestor)
  await get('/matriculas/{matriculaId}', gestor, matriculaIds)
  await patch('/matriculas/{matriculaId}', { observacoes: 'Plano de demonstração' }, gestor, matriculaIds)
  assert.equal((await get('/matriculas/minha', alunoToken)).matricula.plano.id, plano.id)
  assert.equal((await get('/matriculas/minha', alunoToken2)).matricula.plano.id, plano2.id)

  const pagamento = (await post('/pagamentos', { matriculaId: matricula.id, formaPagamento: 'PIX' }, gestor)).pagamento
  const pagamentoIds = { pagamentoId: pagamento.id }
  await get('/pagamentos', gestor)
  await get('/pagamentos/{pagamentoId}', gestor, pagamentoIds)
  assert.equal((await get('/pagamentos/meus', alunoToken)).pagamentos[0].id, pagamento.id)
  assert.deepEqual((await get('/pagamentos/meus', alunoToken2)).pagamentos, [])

  const treino = (await post('/treinos', {
    alunoId: aluno.id, nome: 'Treino QA', diasSemana: semana,
    exercicios: [{ nome: 'Agachamento', series: 3, repeticoes: '10', cargaKg: 25.5, descansoSegundos: 45 }],
  }, professor)).treino
  const treinoIds = { treinoId: treino.id }
  await get('/treinos', professor)
  await get('/treinos/{treinoId}', professor, treinoIds)
  await patch('/treinos/{treinoId}', { nome: 'Treino de força QA' }, professor, treinoIds)
  assert.equal((await get('/treinos/meus', alunoToken)).treinos[0].id, treino.id)
  assert.equal((await get('/treinos/hoje', alunoToken)).treinos[0].id, treino.id)
  const primeira = (await post('/treinos/{treinoId}/execucoes', undefined, alunoToken, treinoIds)).execucao
  await patch('/treinos/execucoes/{execucaoId}/cancelar', {}, alunoToken, { execucaoId: primeira.id })
  const execucao = (await post('/treinos/{treinoId}/execucoes', undefined, alunoToken, treinoIds)).execucao
  const execucaoIds = { execucaoId: execucao.id }
  const exercicios = [{
    treinoExercicioId: treino.exercicios[0].id, seriesRealizadas: 3,
    repeticoesRealizadas: '10', cargaKg: 25.5, concluido: true,
  }]
  await patch('/treinos/execucoes/{execucaoId}/progresso', { exercicios }, alunoToken, execucaoIds)
  assert.equal((await get('/treinos/execucoes/em-andamento', alunoToken)).execucao.id, execucao.id)
  assert.equal((await get('/treinos/execucoes/em-andamento', alunoToken2)).execucao, null)
  await patch('/treinos/execucoes/{execucaoId}/finalizar', { exercicios }, alunoToken, execucaoIds)
  assert.equal((await get('/treinos/meu-historico', alunoToken)).execucoes[0].id, execucao.id)
  await patch('/treinos/{treinoId}/status', { status: 'INATIVO' }, professor, treinoIds)

  const qr = (await get('/frequencias/meu-qr', alunoToken)).qr
  await chamar('post', '/frequencias/qr', { token: gestor2, corpo: { token: qr.token }, status: 403 })
  await post('/frequencias/qr', { token: qr.token }, gestor)
  await chamar('post', '/frequencias/qr', { token: gestor, corpo: { token: qr.token }, status: 409 })
  await post('/frequencias/manual', { alunoId: aluno2.id }, gestor2)
  assert.equal((await get('/frequencias/minhas', alunoToken)).frequencias[0].tipo, 'QR')
  assert.equal((await get('/frequencias/minhas', alunoToken2)).frequencias[0].tipo, 'MANUAL')
  await get('/frequencias', gestor)

  const avaliacao = (await post('/avaliacoes', { alunoId: aluno.id, pesoKg: 71.5, alturaCm: 170 }, professor)).avaliacao
  const avaliacaoIds = { avaliacaoId: avaliacao.id }
  await get('/avaliacoes', professor)
  await get('/avaliacoes/{avaliacaoId}', professor, avaliacaoIds)
  await patch('/avaliacoes/{avaliacaoId}', { cinturaCm: 80.5 }, professor, avaliacaoIds)
  assert.equal((await get('/avaliacoes/minhas', alunoToken)).avaliacoes[0].id, avaliacao.id)
  assert.deepEqual((await get('/avaliacoes/minhas', alunoToken2)).avaliacoes, [])

  const aviso = (await post('/notificacoes', {
    titulo: 'Horário de sábado', mensagem: 'A academia abre às 8h.', todosAlunos: true,
  }, gestor)).notificacao
  const avisoIds = { notificacaoId: aviso.id }
  await get('/notificacoes', gestor)
  await get('/notificacoes/{notificacaoId}', gestor, avisoIds)
  assert.equal((await get('/notificacoes/minhas', alunoToken)).resumo.naoLidas, 1)
  assert.equal((await get('/notificacoes/minhas', alunoToken2)).resumo.naoLidas, 0)
  await patch('/notificacoes/minhas/{notificacaoId}/lida', undefined, alunoToken, avisoIds)
  await patch('/notificacoes/minhas/lidas', undefined, alunoToken)
  assert.equal((await get('/notificacoes/minhas', alunoToken)).resumo.naoLidas, 0)

  await get('/dashboard/resumo', gestor)
  await get('/relatorios/financeiro', gestor)
  await get('/relatorios/frequencia', gestor)
  await get('/relatorios/risco-abandono', professor)
  const { testarCentral } = await import('./central.casos.mjs')
  const central = await testarCentral({ chamar, post, login, get, raiz, prisma, gestor, gestor2, professor,
    professorId: membro.membroId, aluno, aluno2, alunoToken, senha, caixa })
  if (process.argv.includes('--central-browser')) {
    const { testarNavegadorCentral } = await import('./central.browser.mjs')
    await testarNavegadorCentral({ raiz, central, emailGestor, emailProfessor, senha })
  }

  await post('/pagamentos/{pagamentoId}/estornar', { motivo: 'Conferência de demonstração' }, gestor, pagamentoIds)
  await patch('/matriculas/{matriculaId}/status', { status: 'TRANCADA' }, gestor, matriculaIds)
  await patch('/planos/{planoId}/status', { status: 'INATIVO' }, gestor, planoIds)
  await patch('/alunos/{alunoId}/status', { status: 'TRANCADO' }, gestor, alunoIds)
  await patch('/equipe/{membroId}/status', { status: 'BLOQUEADO' }, gestor, membro)

  assert.equal((await get('/conta/seguranca', alunoToken2)).emailVerificadoEm, null)
  const desconhecido = await post('/conta/recuperacao', { email: 'inexistente@example.com' })
  const semVerificacao = await post('/conta/recuperacao', { email: emailAluno })
  assert.deepEqual(desconhecido, semVerificacao)
  await esperar(100)
  assert.deepEqual(caixa, [])
  await post('/conta/email/solicitar', undefined, alunoToken2)
  const codigoVerificacao = await receberCodigo()
  await post('/conta/email/confirmar', { codigo: codigoVerificacao }, alunoToken2)
  assert.ok((await get('/conta/seguranca', alunoToken2)).emailVerificadoEm)

  const renovada = await post('/auth/refresh', { cliente: 'MOBILE', refreshToken: sessao2.refreshToken })
  assert.equal((await get('/auth/me', renovada.accessToken)).academiaAtual.id, vila.id)
  await post('/conta/recuperacao', { email: emailAluno })
  const codigoRecuperacao = await receberCodigo()
  const recuperar = { email: emailAluno, codigo: codigoRecuperacao, novaSenha: senhaNova }
  await post('/conta/recuperacao/confirmar', recuperar)
  await chamar('post', '/conta/recuperacao/confirmar', { corpo: recuperar, status: 422 })
  await chamar('get', '/auth/me', { token: renovada.accessToken, status: 401 })
  await chamar('post', '/auth/refresh', {
    corpo: { cliente: 'MOBILE', refreshToken: renovada.refreshToken }, status: 401,
  })

  const recuperada = await login(emailAluno, 'MOBILE', vila.slug, senhaNova)
  await patch('/conta/senha', { senhaAtual: senhaNova, novaSenha: senhaFinal }, recuperada.accessToken)
  await chamar('get', '/auth/me', { token: recuperada.accessToken, status: 401 })
  const final = await login(emailAluno, 'MOBILE', vila.slug, senhaFinal)
  await post('/auth/logout', { cliente: 'MOBILE', refreshToken: final.refreshToken })
  await chamar('get', '/auth/me', { token: final.accessToken, status: 401 })

  const esperadas = Object.entries(spec.paths).flatMap(([rota, metodos]) =>
    Object.keys(metodos).map((metodo) => metodo.toUpperCase() + ' ' + rota),
  )
  assert.deepEqual(esperadas.filter((op) => !sucessos.has(op)), [])
  console.log(sucessos.size + ' operações HTTP e ' + rejeicoes +
    ' rejeições esperadas conferidas com OpenAPI, PostgreSQL e SMTP local.')
} finally {
  if (servidor) await new Promise((concluir) => servidor.close(concluir))
  await prisma.$disconnect()
  await new Promise((concluir) => smtp.close(concluir))
}
