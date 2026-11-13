import 'dotenv/config'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { spawn, spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { mkdir, writeFile } from 'node:fs/promises'
import { SMTPServer } from 'smtp-server'

const banco = new URL(process.env.DATABASE_URL ?? 'postgresql://invalid/')
assert.ok(process.env.NODE_ENV === 'test' && ['localhost', '127.0.0.1', '[::1]'].includes(banco.hostname) && /^\/gorilazone_equipe_test_\d+$/.test(banco.pathname), 'Use somente o banco descartável dedicado à equipe.')
const senha = 'GzEquipe9-' + randomBytes(10).toString('hex')
let etapa = 'inicialização', browser, web, servidor
const caixa = []
const smtp = new SMTPServer({ authOptional: true, disabledCommands: ['AUTH', 'STARTTLS'], onRcptTo(dest, _s, cb) { cb(dest.address === 'rejeitar@example.com' ? new Error('Destinatário de teste rejeitado.') : undefined) },
  onData(stream, _s, cb) { let text = ''; stream.on('data', d => { text += d }); stream.on('end', () => { caixa.push(text); cb() }); stream.on('error', cb) } })
smtp.listen(0, '127.0.0.1'); await once(smtp.server, 'listening')
process.env.SMTP_URL = 'smtp://127.0.0.1:' + smtp.server.address().port; process.env.SMTP_FROM = 'equipe@example.com'
const { app } = await import('../src/app.ts')
const { prisma } = await import('../src/lib/prisma.ts')
const { criarHashSenha } = await import('../src/lib/password.ts')
const { criarConviteEquipe } = await import('../src/modules/equipe/equipe.service.ts')
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright')
let requisicoes = 0
try {
  assert.equal(await prisma.academia.count(), 0, 'O banco de teste deve estar vazio.')
  servidor = app.listen(3344, 'localhost'); await once(servidor, 'listening')
  async function api(method, path, body, token, expected = 200, cookie) {
    const r = await fetch('http://localhost:3344/api' + path, { method, headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })
    requisicoes++
    if (!(Array.isArray(expected) ? expected : [expected]).includes(r.status)) throw new Error(method + ' ' + path + ': status ' + r.status)
    const json = await r.json()
    return { ...json.data, status: r.status, error: json.error, cookie: r.headers.get('set-cookie')?.split(';')[0] }
  }
  const post = (p, b, t, status = 200) => api('POST', p, b, t, status)
  const get = (p, t, status = 200) => api('GET', p, undefined, t, status)
  const patch = (p, b, t, status = 200) => api('PATCH', p, b, t, status)
  const tokenConvite = c => new URL(c.linkAceite).hash.slice(1)
  const aceitar = (c, status = 200, extra = {}) => post('/public/equipe/convites/aceitar', { token: tokenConvite(c), senha, confirmacaoSenha: senha, ...extra }, undefined, status)
  const cadastro = (nome, email) => post('/auth/cadastro-academia', { academia: { nome }, proprietario: { nome: 'Gestor fictício', email, senha } }, undefined, 201)
  const a = (await cadastro('Academia Alfa Equipe', 'alfa@example.com')).academia
  const b = (await cadastro('Academia Beta Equipe', 'beta@example.com')).academia
  const login = (email, academiaSlug, expected = 200) => post('/auth/login', { email, senha, cliente: 'WEB', academiaSlug }, undefined, expected)
  const dono = (await login('alfa@example.com', a.slug)).accessToken
  const donoB = (await login('beta@example.com', b.slug)).accessToken
  const convidar = (nome, email, papel = 'PROFESSOR', t = dono, extra = {}, expected = 201) => post('/equipe/convites', { nome, email, papel, ...extra }, t, expected)

  etapa = 'convite, confirmação e concorrência'
  const prof = await convidar('Professor fictício', 'prof@example.com', 'PROFESSOR', dono, { professor: { cref: 'QA-101', especialidades: ['Força'] }, enviarEmail: true })
  assert.equal(prof.email.estado, 'ACEITO_SMTP'); assert.ok(caixa.length)
  await convidar('Duplicado', 'prof@example.com', 'PROFESSOR', dono, {}, 409)
  const concorrentes = await Promise.all([convidar('Simultâneo', 'simultaneo@example.com', 'RECEPCIONISTA', dono, {}, [201, 409]), convidar('Simultâneo', 'simultaneo@example.com', 'RECEPCIONISTA', dono, {}, [201, 409])])
  assert.deepEqual(concorrentes.map(c => c.status).sort(), [201, 409])
  await aceitar(prof, 422, { confirmacaoSenha: 'diferente' })
  await aceitar(prof, 422, { senha: 'fraca', confirmacaoSenha: 'fraca' })
  const aceites = await Promise.all([aceitar(prof, [200, 409]), aceitar(prof, [200, 409])]); assert.deepEqual(aceites.map(c => c.status).sort(), [200, 409])
  const contaAntes = await prisma.usuario.findUniqueOrThrow({ where: { email: 'prof@example.com' } })
  const sessaoA = await login('prof@example.com', a.slug)
  etapa = 'vínculo existente e isolamento de sessões'
  const profB = await convidar('Não sobrescrever nome', 'prof@example.com', 'PROFESSOR', donoB)
  assert.equal((await post('/public/equipe/convites/consultar', { token: tokenConvite(profB) })).convite.contaExistente, true)
  await aceitar(profB, 401, { senha: 'incorreta' }); await aceitar(profB)
  assert.equal((await prisma.usuario.findUniqueOrThrow({ where: { id: contaAntes.id } })).senhaHash, contaAntes.senhaHash)
  assert.equal((await prisma.usuario.findUniqueOrThrow({ where: { id: contaAntes.id } })).nome, contaAntes.nome)
  const sessaoB = await login('prof@example.com', b.slug)
  // Old unbound sessions must not regain access after reactivation, or affect another academy.
  await prisma.sessaoUsuario.updateMany({ where: { membroAcademiaId: { in: [prof.membro.id, profB.membro.id] } }, data: { membroAcademiaId: null } })
  await get('/equipe/' + prof.membro.id, donoB, 404)
  await post('/equipe/convites/' + prof.convite.id + '/revogar', {}, donoB, 404)
  await patch('/equipe/' + prof.membro.id, { nome: 'Professor atualizado', professor: { cref: 'QA-102', especialidades: ['Força', 'Mobilidade'], observacoes: 'Observação da academia Alfa' } }, dono)
  const outro = (await get('/equipe/' + profB.membro.id, donoB)).membro
  assert.equal(outro.usuario.nome, 'Professor atualizado'); assert.notEqual(outro.professor.cref, 'QA-102')
  await convidar('CREF duplicado', 'cref-duplicado@example.com', 'PROFESSOR', dono, { professor: { cref: 'QA-102' } }, 409)
  assert.equal(await prisma.usuario.count({ where: { email: 'cref-duplicado@example.com' } }), 0)
  await patch('/equipe/' + prof.membro.id + '/status', { status: 'BLOQUEADO' }, dono)
  await get('/auth/me', sessaoA.accessToken, 401); await get('/auth/me', sessaoB.accessToken)
  await patch('/equipe/' + prof.membro.id + '/status', { status: 'ATIVO' }, dono)
  await get('/auth/me', sessaoA.accessToken, 401)
  await api('POST', '/auth/refresh', { cliente: 'WEB' }, undefined, 401, sessaoA.cookie)
  const profLogin = (await login('prof@example.com', a.slug)).accessToken
  await patch('/equipe/' + prof.membro.id + '/status', { status: 'INATIVO' }, dono)
  await get('/auth/me', profLogin, 401); await get('/auth/me', sessaoB.accessToken)
  await patch('/equipe/' + prof.membro.id + '/status', { status: 'ATIVO' }, dono)
  const renovado = (await login('prof@example.com', a.slug)).accessToken
  const historico = (await get('/equipe/' + prof.membro.id, dono)).membro.operacoes
  assert.ok(historico.some(o => o.acao === 'ALTERAR_SITUACAO' && o.autor.usuario.nome && o.criadoEm))

  etapa = 'hierarquia, reemissão e revogação'
  const admin = await convidar('Admin fictício', 'admin@example.com', 'ADMINISTRADOR'); await aceitar(admin)
  const adminToken = (await login('admin@example.com', a.slug)).accessToken
  const admin2 = await convidar('Admin dois', 'admin2@example.com', 'ADMINISTRADOR'); await aceitar(admin2)
  const recep = await convidar('Recepção fictícia', 'recep@example.com', 'RECEPCIONISTA', adminToken); await aceitar(recep)
  const recepToken = (await login('recep@example.com', a.slug)).accessToken
  await convidar('Admin proibido', 'proibido@example.com', 'ADMINISTRADOR', adminToken, {}, 403)
  const ownerId = (await get('/auth/me', dono)).academiaAtual.membroId
  await patch('/equipe/' + ownerId, { nome: 'Proibido' }, adminToken, 403)
  await patch('/equipe/' + admin2.membro.id, { nome: 'Proibido' }, adminToken, 403)
  await patch('/equipe/' + admin.membro.id, { nome: 'Admin atualizado' }, adminToken)
  for (const id of [ownerId, admin.membro.id, admin2.membro.id]) await patch('/equipe/' + id + '/status', { status: 'INATIVO' }, adminToken, 403)
  await patch('/equipe/' + ownerId + '/status', { status: 'INATIVO' }, dono, 403)
  for (const t of [recepToken, renovado]) { await get('/equipe', t, 403); await convidar('Proibido', 'nao@example.com', 'PROFESSOR', t, {}, 403); await patch('/equipe/' + prof.membro.id, { nome: 'Proibido' }, t, 403) }
  const exp = await convidar('Expiração', 'expira@example.com', 'RECEPCIONISTA')
  await prisma.conviteAcademia.update({ where: { id: exp.convite.id }, data: { expiraEm: new Date(Date.now() - 1000) } })
  await post('/public/equipe/convites/consultar', { token: tokenConvite(exp) }, undefined, 410); await aceitar(exp, 410)
  const reemissoes = await Promise.all([post('/equipe/convites/' + exp.convite.id + '/reemitir', {}, dono, [200, 409]), post('/equipe/convites/' + exp.convite.id + '/reemitir', {}, dono, [200, 409])])
  assert.deepEqual(reemissoes.map(c => c.status).sort(), [200, 409]); const novo = reemissoes.find(c => c.status === 200)
  await aceitar(exp, 410)
  await Promise.all([post('/equipe/convites/' + novo.convite.id + '/revogar', {}, dono), post('/equipe/convites/' + novo.convite.id + '/revogar', {}, dono)])
  await aceitar(novo, 410)
  assert.equal(await prisma.operacaoEquipe.count({ where: { conviteId: novo.convite.id, acao: 'REVOGAR_CONVITE' } }), 1)
  const rejeitado = await convidar('SMTP rejeitado', 'rejeitar@example.com', 'RECEPCIONISTA', dono, { enviarEmail: true }); assert.equal(rejeitado.email.estado, 'FALHOU')
  const contexto = { academiaId: a.id, membroSolicitanteId: ownerId, papelSolicitante: 'PROPRIETARIO' }
  const semSmtpEnv = { ...process.env, EQUIPE_CONTEXT: JSON.stringify(contexto) }; delete semSmtpEnv.SMTP_URL; delete semSmtpEnv.SMTP_FROM
  const semSmtp = spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', "import assert from 'node:assert/strict'; import { criarConviteEquipe } from './src/modules/equipe/equipe.service.ts'; import { prisma } from './src/lib/prisma.ts'; const r=await criarConviteEquipe(JSON.parse(process.env.EQUIPE_CONTEXT),{nome:'Sem SMTP',email:'sem-smtp@example.com',papel:'RECEPCIONISTA',enviarEmail:true}); assert.equal(r.email.estado,'INDISPONIVEL'); await prisma.$disconnect();"], { env: semSmtpEnv, encoding: 'utf8' })
  assert.equal(semSmtp.status, 0, 'SMTP indisponível deve preservar o convite manual.')
  for (let i = 0; i < 7; i++) await convidar('Paginação ' + i, 'pagina' + i + '@example.com', 'RECEPCIONISTA')
  const pagina = await get('/equipe?limite=2&pagina=2&papel=RECEPCIONISTA&status=CONVIDADO', dono); assert.equal(pagina.membros.length, 2)
  const antesGet = await prisma.operacaoEquipe.count()
  await get('/equipe', dono)
  assert.equal(await prisma.operacaoEquipe.count(), antesGet, 'GET de equipe deve ser somente leitura.')
  assert.equal((await get('/equipe?busca=QA-102', dono)).membros[0].id, prof.membro.id)

  etapa = 'Playwright: painel, convite e aceite'
  await mkdir('../.integration-runtime/equipe', { recursive: true })
  web = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', 'localhost', '--port', '5174', '--strictPort'], { cwd: '../web', env: { ...process.env, VITE_API_URL: 'http://localhost:3344/api' }, stdio: 'ignore' })
  for (let i = 0; i < 80; i++) { try { if ((await fetch('http://localhost:5174/login')).ok) break } catch {} await new Promise(r => setTimeout(r, 100)) }
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const ownerContext = await browser.newContext(); const page = await ownerContext.newPage(); page.on('dialog', d => void d.accept())
  const entrar = async (page, email) => { await page.getByLabel('E-mail', { exact: true }).fill(email); await page.getByLabel('Senha', { exact: true }).fill(senha); await page.getByRole('button', { name: 'Entrar na minha área' }).click(); await page.waitForURL(/\/app\//) }
  await page.goto('http://localhost:5174/login'); await entrar(page, 'alfa@example.com')
  await page.getByRole('link', { name: 'Equipe', exact: true }).click(); await page.getByRole('heading', { name: 'Equipe', exact: true }).waitFor()
  await page.getByLabel('Pesquisar funcionário').fill('naoexiste'); await page.getByRole('button', { name: 'Pesquisar', exact: true }).click(); await page.getByText('Nenhum funcionário encontrado.', { exact: false }).waitFor()
  await page.getByLabel('Pesquisar funcionário').fill(''); await page.getByRole('button', { name: 'Pesquisar', exact: true }).click(); await page.getByRole('button', { name: 'Próxima', exact: true }).click(); await page.getByText(/Página 2 de/).waitFor()
  await page.getByRole('button', { name: 'Convidar funcionário', exact: true }).click(); await page.getByLabel('Nome', { exact: true }).fill('Professor navegador'); await page.getByLabel('E-mail', { exact: true }).fill('ui@example.com')
  await page.getByRole('region', { name: 'Convidar funcionário', exact: true }).getByRole('combobox', { name: 'Cargo', exact: true }).selectOption('PROFESSOR'); await page.getByLabel('CREF', { exact: true }).fill('QA-UI'); await page.getByRole('button', { name: 'Criar convite', exact: true }).click()
  const linkField = page.getByLabel('Link de aceite', { exact: true }); await linkField.waitFor(); const link = await linkField.inputValue()
  const guest = await browser.newContext(); const ace = await guest.newPage(); await ace.goto(link); await ace.getByLabel('Nova senha', { exact: true }).waitFor(); assert.equal(new URL(ace.url()).hash, '')
  await ace.getByLabel('Nova senha', { exact: true }).fill(senha); await ace.getByLabel('Confirmar senha', { exact: true }).fill(senha + 'x'); await ace.getByRole('button', { name: 'Aceitar convite', exact: true }).click(); await ace.getByRole('alert').waitFor()
  await ace.getByLabel('Confirmar senha', { exact: true }).fill(senha); await ace.getByRole('button', { name: 'Aceitar convite', exact: true }).click(); await ace.getByText('Você já faz parte da equipe', { exact: true }).waitFor()
  await ace.getByRole('link', { name: 'Entrar na academia', exact: true }).click(); await entrar(ace, 'ui@example.com'); await ace.waitForURL(/\/app\/treinos/); assert.equal(await ace.getByRole('link', { name: 'Equipe', exact: true }).count(), 0)
  etapa = 'Playwright: detalhes, edição, bloqueio e reemissão'
  await page.goto('http://localhost:5174/app/equipe/' + prof.membro.id); await page.getByLabel('Nome da conta').fill('Professor pelo navegador'); await page.getByLabel('CREF', { exact: true }).fill('QA-UI-EDIT'); await page.getByRole('button', { name: 'Salvar dados', exact: true }).click(); await page.getByText('Dados atualizados com sucesso.', { exact: true }).waitFor()
  await page.getByLabel('Nova situação').selectOption('BLOQUEADO'); await page.getByRole('button', { name: 'Atualizar acesso', exact: true }).click(); await page.getByText(/Situação atualizada./).waitFor()
  await page.getByLabel('Nova situação').selectOption('ATIVO'); await page.getByRole('button', { name: 'Atualizar acesso', exact: true }).click(); await page.getByText(/Ativo/, { exact: false }).first().waitFor()
  const uiRev = await convidar('Convite navegador', 'ui-rev@example.com', 'RECEPCIONISTA')
  await page.goto('http://localhost:5174/app/equipe/' + uiRev.membro.id); await page.getByRole('button', { name: 'Reemitir convite', exact: true }).click(); await page.getByLabel('Link de aceite').waitFor(); await page.getByRole('button', { name: 'Revogar convite', exact: true }).click(); await page.getByText('Convite revogado.', { exact: true }).waitFor()
  await ace.goto(uiRev.linkAceite); await ace.getByRole('alert').waitFor()
  etapa = 'Playwright: conta existente, expiração e celular'
  const uiB = await convidar('Preservar nome', 'ui@example.com', 'RECEPCIONISTA', donoB)
  const existing = await guest.newPage(); await existing.goto(uiB.linkAceite); await existing.getByLabel('Senha atual', { exact: true }).waitFor(); assert.equal(await existing.getByLabel('Confirmar senha', { exact: true }).count(), 0)
  await existing.getByLabel('Senha atual').fill(senha); await existing.getByRole('button', { name: 'Aceitar convite', exact: true }).click(); await existing.getByRole('link', { name: 'Entrar na academia', exact: true }).waitFor(); await existing.getByRole('link', { name: 'Entrar na academia', exact: true }).click(); await entrar(existing, 'ui@example.com'); await existing.getByText('Academia Beta Equipe', { exact: true }).first().waitFor()
  const uiExp = await convidar('Expirado navegador', 'ui-exp@example.com', 'RECEPCIONISTA'); await prisma.conviteAcademia.update({ where: { id: uiExp.convite.id }, data: { expiraEm: new Date(0) } }); await ace.goto(uiExp.linkAceite); await ace.getByText('Este convite expirou.', { exact: false }).waitFor()
  await ace.goto('http://localhost:5174/convites/equipe#' + randomBytes(32).toString('hex')); await ace.getByRole('alert').waitFor()
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('http://localhost:5174/app/equipe'); await page.getByRole('heading', { name: 'Equipe', exact: true }).waitFor()
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'A tela não deve transbordar no celular.')
  await page.screenshot({ path: '../.integration-runtime/equipe/equipe-390.png', fullPage: true })
  await page.setViewportSize({ width: 1440, height: 1000 }); await page.screenshot({ path: '../.integration-runtime/equipe/equipe-1440.png', fullPage: true })
  etapa = 'Playwright: recuperacao visual e modulos com API real'
  const publicPage = await browser.newPage()
  const pageErrors = []
  publicPage.on('pageerror', error => pageErrors.push(error.message))
  for (const width of [390, 768, 1440]) {
    await publicPage.setViewportSize({ width, height: 1000 })
    await publicPage.goto('http://localhost:5174/')
    await publicPage.evaluate(() => document.fonts.ready)
    assert.equal(await publicPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.equal(await publicPage.evaluate(() => document.fonts.check('16px Manrope') && document.fonts.check('32px "Barlow Condensed"')), true)
    const photos = await publicPage.locator('img[src*="editorial"]').evaluateAll(images => images.map(image => image.complete && image.naturalWidth > 0))
    assert.ok(photos.length >= 2 && photos.every(Boolean), 'Fotografias devem estar renderizadas.')
    await publicPage.screenshot({ path: '../.integration-runtime/equipe/landing-' + width + '.png', fullPage: true })
  }
  await publicPage.emulateMedia({ reducedMotion: 'reduce' })
  await publicPage.goto('http://localhost:5174/contato')
  await publicPage.getByRole('button', { name: 'Solicitar demonstração' }).click()
  assert.ok(await publicPage.locator('[aria-invalid="true"]').count() > 0, 'Contato valida campos antes do envio.')
  await publicPage.close()
  for (const route of ['dashboard','alunos','planos','pagamentos','treinos','avaliacoes','frequencia','comunicacao','retencao','relatorios']) {
    await page.goto('http://localhost:5174/app/' + route)
    await page.locator('main h1').waitFor()
    assert.equal(await page.getByText('Este módulo encontrou um problema.').count(), 0, route)
    await page.screenshot({ path: '../.integration-runtime/equipe/module-' + route + '.png', fullPage: true })
  }
  const staffContext = await browser.newContext()
  const staff = await staffContext.newPage()
  await staff.goto('http://localhost:5174/login'); await entrar(staff, 'recep@example.com')
  const requested = []
  staff.on('request', request => requested.push(new URL(request.url()).pathname))
  await staff.goto('http://localhost:5174/app/relatorios')
  await staff.getByRole('heading', { name: 'Relatórios', exact: true }).waitFor()
  await staff.getByText('Total de presenças', { exact: true }).waitFor()
  assert.equal(requested.includes('/api/relatorios/financeiro'), false, 'Recepcao nao solicita bloco financeiro.')
  assert.equal(await staff.getByRole('heading', { name: 'Financeiro', exact: true }).count(), 0)
  await staff.goto('http://localhost:5174/app/equipe'); await staff.getByText('Acesso restrito ao seu perfil').waitFor()
  await staffContext.close()
  assert.deepEqual(pageErrors, [])
  const result = { success: true, requisicoes, checks: ['convite, duplicidade e concorrência', 'aceite novo e existente com senha preservada', 'SMTP aceito, rejeitado e indisponível', 'expiração, reemissão e revogação concorrentes', 'edição global de nome e perfil isolado', 'bloqueio, inativação, reativação e sessões isoladas', 'hierarquia dos quatro papéis', 'listagem, busca e paginação', 'Playwright: convite, aceite, login por academia/papel, edição, bloqueio, reativação, reemissão, revogação, expiração, inválido e celular'] }
  await writeFile('../.integration-runtime/equipe/test-results.json', JSON.stringify(result, null, 2)); console.log(JSON.stringify(result))
} catch (e) {
  console.error('Falha na etapa: ' + etapa + '. ' + String(e.message).replaceAll(senha, '[REDACTED]').replace(/https?:\/\/[^\s"']*#[^\s"']*/g, '[INVITATION_URL]').replace(/[A-Za-z0-9_-]{40,}/g, '[REDACTED]'))
  process.exitCode = 1
} finally { await browser?.close(); web?.kill(); if (servidor) await new Promise(r => servidor.close(r)); await prisma.$disconnect(); await new Promise(r => smtp.close(r)) }
