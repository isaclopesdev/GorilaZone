import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'


export async function testarNavegadorCentral({ raiz, central, emailGestor, emailProfessor, senha }) {
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright')
  const web = fileURLToPath(new URL('../../web/', import.meta.url))
  const requireWeb = createRequire(new URL('../../web/package.json', import.meta.url))
  const { createServer } = await import(pathToFileURL(requireWeb.resolve('vite')).href)
  const vite = await createServer({ root: web, logLevel: 'error',
    define: { 'import.meta.env.VITE_API_URL': JSON.stringify('/api') },
    server: { host:'127.0.0.1', port:0, proxy: { '/api': new URL(raiz).origin } } })
  let navegador
  try {
    await vite.listen()
    const site = 'http://127.0.0.1:' + vite.httpServer.address().port
    navegador = await chromium.launch(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : { channel:'chrome' })
    async function entrar(email, width) {
      const pagina = await navegador.newPage({ viewport: { width, height: 850 } })
      await pagina.goto(site + '/login')
      await pagina.getByLabel('E-mail', { exact:true }).fill(email)
      await pagina.getByLabel('Senha', { exact:true }).fill(senha)
      await pagina.getByRole('button', { name:'Entrar na minha área' }).click()
      await pagina.waitForURL(/\/app\//)
      await pagina.goto(site + '/app/acompanhamento')
      await pagina.getByRole('heading', { name:'Central de acompanhamento' }).waitFor()
      return pagina
    }
    const gestao = await entrar(emailGestor, 1280)
    await gestao.getByRole('button', { name:'Nova tarefa',exact:true }).click()
    await gestao.getByLabel('Título', { exact:true }).fill('Conferir matrícula no balcão')
    await gestao.getByLabel('Prazo', { exact:true }).fill('2026-12-08')
    await gestao.getByRole('button', { name:'Responsável',exact:true }).click()
    await gestao.getByRole('button', { name:'Central recepcao-central',exact:true }).click()
    await gestao.getByLabel('Nota interna (opcional)').fill('Separar a ficha impressa.')
    await gestao.getByRole('button', { name:'Criar tarefa',exact:true }).click()
    await gestao.getByRole('heading', { name:'Conferir matrícula no balcão' }).waitFor()
    const destino = gestao.url()
    const recepcao = await entrar(central.recepcao.email, 390)
    await recepcao.getByRole('button', { name:/Conferir matrícula no balcão/ }).click()
    await recepcao.getByRole('heading', { name:'Conferir matrícula no balcão' }).waitFor()
    await recepcao.getByRole('combobox', { name:'Ação', exact:true }).selectOption('CONCLUIR')
    await recepcao.getByLabel('Resultado', { exact:true }).fill('Matrícula conferida na recepção.')
    await recepcao.getByRole('button', { name:'Salvar atualização' }).click()
    await recepcao.getByText('Matrícula conferida na recepção.', { exact:true }).waitFor()
    await recepcao.reload()
    await recepcao.getByText('Matrícula conferida na recepção.', { exact:true }).waitFor()
    assert.ok(await recepcao.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const professor = await entrar(emailProfessor, 390)
    assert.equal(await professor.getByRole('button', { name:'Nova tarefa',exact:true }).count(),0)
    await professor.goto(destino)
    await professor.getByRole('alert').filter({ hasText:'Tarefa não encontrada' }).waitFor()
    await professor.goto(site + '/app/acompanhamento?tarefa=' + central.tecnicaId)
    await professor.getByRole('heading', { name:'Histórico interno' }).waitFor()
    await gestao.reload()
    await gestao.getByText('Matrícula conferida na recepção.', { exact:true }).waitFor()
    console.log('Chromium: gestão criou e atribuiu pela interface, recepção concluiu em tela móvel, resultado persistiu após recarga e professor acessou somente sua tarefa técnica.')
  } finally { await navegador?.close(); await vite.close() }
}
