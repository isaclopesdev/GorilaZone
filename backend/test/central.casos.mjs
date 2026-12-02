import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

export async function testarCentral({ chamar, post, login, get, raiz, prisma, gestor, gestor2, professor, professorId, aluno, aluno2, alunoToken, senha, caixa }) {
  const fila = '/acompanhamento'
  const detalhes = fila + '/{tarefaId}'
  const historico = detalhes + '/interacoes'
  const contexto = async (nome, papel) => {
    const email = nome + '@example.com'
    const convite = await post('/equipe/convites', { nome: 'Central ' + nome, papel, email, enviarEmail: false }, gestor)
    await post('/public/equipe/convites/aceitar', { token: new URL(convite.linkAceite).hash.slice(1), senha, confirmacaoSenha: senha })
    return { id: convite.membro.id, token: (await login(email, 'WEB')).accessToken, email }
  }
  const recepcao = await contexto('recepcao-central', 'RECEPCIONISTA')
  const outro = await contexto('professor-dois', 'PROFESSOR')
  const admin = await contexto('admin-central', 'ADMINISTRADOR')
  const canaisAntes = [await prisma.notificacao.count(), caixa.length]
  const nova = (categoria, responsavelId) => ({
    titulo: 'Retornar ao aluno', prazo: '2026-12-01', categoria, responsavelId, alunoId: aluno.id,
    observacao: 'Nota interna de teste por perfil', operacaoId: randomUUID(),
  })
  const criar = (token, corpo, status = 201) => chamar('post', fila, { token, corpo, status })
  const ver = (token, id, status = 200) => chamar('get', detalhes, { token, ids: { tarefaId: id }, status })
  const agir = (token, id, corpo, status = 200) => chamar('post', historico, { token, ids: { tarefaId: id }, corpo, status })
  const tecnica = nova('TECNICA', professorId)
  const t = await criar(gestor, tecnica)
  const adm = await criar(admin.token, nova('ADMINISTRATIVA', recepcao.id))
  assert.equal((await criar(gestor, tecnica, 200)).id, t.id)
  await criar(gestor, { ...tecnica, titulo: 'Diferente' }, 409)
  await criar(recepcao.token, nova('ADMINISTRATIVA', recepcao.id), 403)
  await criar(professor, nova('TECNICA', professorId), 403)
  await criar(gestor, nova('TECNICA', recepcao.id), 422)
  await criar(gestor, { ...nova('TECNICA', professorId), alunoId: aluno2.id }, 404)
  await criar(gestor, nova('TECNICA', (await get('/auth/me', gestor2)).academiaAtual.membroId), 422)
  await criar(gestor, { ...nova('TECNICA', professorId), academiaId: aluno2.academiaId ?? randomUUID() }, 400)
  assert.deepEqual((await get(fila, recepcao.token)).tarefas.map(v => v.id), [adm.id])
  assert.deepEqual((await get(fila, professor)).tarefas.map(v => v.id), [t.id])
  assert.equal((await get(fila, outro.token)).paginacao.total, 0)
  assert.equal((await get(fila, gestor2)).paginacao.total, 0)
  assert.equal((await get(fila, recepcao.token, {}, '?categoria=TECNICA')).paginacao.total, 0)
  assert.equal((await get(fila, professor, {}, '?responsavelId=' + outro.id)).paginacao.total, 0)
  for (const perfil of [recepcao.token, outro.token, gestor2]) await ver(perfil, t.id, 404)
  await ver(professor, adm.id, 404)
  await chamar('get', fila, { token: alunoToken, status: 403 })
  await ver(alunoToken, t.id, 403)
  await agir(alunoToken, t.id, { operacaoId: randomUUID(), versao: 1, acao: 'CONCLUIR', resultado: 'Teste' }, 403)
  await criar(alunoToken, tecnica, 403)
  await chamar('get', fila, { status: 401 })
  for (const r of ['/alunos/meu-perfil', '/notificacoes/minhas']) {
    const json = JSON.stringify(await get(r, alunoToken))
    assert.ok(!json.includes('Nota interna de teste por perfil') && !json.includes(t.id))
  }
  assert.ok(!('evidencia' in (await ver(recepcao.token, adm.id)).tarefa))
  await agir(recepcao.token, adm.id, { operacaoId: randomUUID(), versao: 1, acao:'ATRIBUIR', responsavelId:null }, 403)
  const contato = { operacaoId: randomUUID(), versao: 1, acao: 'REGISTRAR', canal: 'WHATSAPP', resultado: 'Contato feito pessoalmente pela equipe.' }
  await agir(recepcao.token, adm.id, { ...contato, autorId: outro.id, criadoEm: '2020-01-01' }, 400)
  await agir(recepcao.token, adm.id, contato)
  assert.equal((await agir(recepcao.token, adm.id, contato)).reutilizada, true)
  const anotada = await ver(admin.token, adm.id)
  assert.equal(anotada.historico.length, 2)
  assert.equal(anotada.historico[0].autor.id, recepcao.id)
  assert.equal(anotada.historico[0].resultado, contato.resultado)
  assert.ok(Number.isFinite(Date.parse(anotada.historico[0].criadoEm)))
  assert.equal(anotada.tarefa.situacao, 'ABERTA')
  await agir(professor, t.id, { operacaoId: randomUUID(), versao: 1, acao: 'ATRIBUIR', responsavelId: outro.id }, 403)
  const reatribuir = { operacaoId: randomUUID(), versao: 1, acao: 'ATRIBUIR', responsavelId: outro.id }
  await agir(admin.token, t.id, reatribuir)
  await ver(professor, t.id, 404)
  const visivel = await ver(outro.token, t.id)
  assert.equal(visivel.tarefa.responsavel.id, outro.id)
  assert.equal(visivel.historico[0].autor.id, admin.id)
  await agir(outro.token, t.id, { operacaoId: randomUUID(), versao: 2, acao: 'CONCLUIR', resultado: ' ' }, 400)
  const lancar = async payload => {
    const r = await fetch(raiz + fila + '/' + t.id + '/interacoes', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + outro.token }, body: JSON.stringify(payload),
    })
    return r.status
  }
  const base = { versao: 2, acao: 'AGUARDAR', resultado: 'Retorno combinado', proximaAcao: 'Rever a ficha', proximaData: '2026-12-02' }
  const concorrentes = await Promise.all([lancar({ ...base, operacaoId: randomUUID() }), lancar({ ...base, operacaoId: randomUUID() })])
  assert.deepEqual(concorrentes.sort(), [200,409])
  assert.equal((await ver(outro.token,t.id)).tarefa.situacao, 'AGUARDANDO_RETORNO')
  await agir(outro.token, t.id, { operacaoId: randomUUID(), versao:3, acao:'CONCLUIR', resultado:'Ficha revisada.' })
  const fim = await ver(gestor,t.id)
  assert.equal(fim.tarefa.situacao, 'CONCLUIDA')
  assert.deepEqual(fim.historico.map(e=>e.versao), [4,3,2,1])
  assert.equal(fim.historico[1].proximaAcao, 'Rever a ficha')
  assert.equal(fim.historico[1].dataPrevista.slice(0,10), '2026-12-02')
  assert.equal((await get(detalhes, gestor,{tarefaId:t.id},'?pagina=2&limite=2')).historico[0].versao,2)
  await agir(outro.token, t.id, {operacaoId:randomUUID(),versao:4,acao:'REABRIR',resultado:'Nova revisão'},403)
  await agir(gestor, t.id, {operacaoId:randomUUID(),versao:4,acao:'REABRIR',resultado:'Nova revisão'})
  await prisma.membroAcademia.update({where:{id:outro.id},data:{status:'INATIVO'}})
  await criar(gestor,nova('TECNICA',outro.id),422)
  assert.equal((await ver(gestor,t.id)).tarefa.responsavel.status,'INATIVO')
  await agir(gestor,t.id,{operacaoId:randomUUID(),versao:5,acao:'ATRIBUIR',responsavelId:professorId})
  assert.equal((await ver(professor,t.id)).historico.length,6)
  const historicoAntes = await prisma.eventoAcompanhamento.count()
  await get(fila, gestor)
  await ver(gestor, t.id)
  assert.equal(await prisma.eventoAcompanhamento.count(), historicoAntes)
  const semVisitas = (await post('/alunos', { nome: 'Aluna com alerta', email: 'alerta-central@example.com' }, gestor)).aluno
  await prisma.aluno.update({ where: { id: semVisitas.id }, data: { matriculadoEm: new Date(Date.now() - 70 * 86400000) } })
  const alerta = { ...nova('TECNICA', professorId), alunoId: semVisitas.id, origem: 'RETENCAO' }
  const converter = async () => {
    const resposta = await fetch(raiz + fila, { method: 'POST', headers: { Authorization: 'Bearer ' + gestor, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...alerta, operacaoId: randomUUID() }) })
    return { status: resposta.status, recibo: (await resposta.json()).data }
  }
  const episodio = await Promise.all([converter(), converter()])
  assert.deepEqual(episodio.map(x => x.status).sort(), [200, 201])
  assert.equal(episodio[0].recibo.id, episodio[1].recibo.id)
  const sinal = await ver(gestor, episodio[0].recibo.id)
  assert.ok(sinal.tarefa.evidencia.motivos.length > 0)
  await agir(gestor, sinal.tarefa.id, { versao: 1, operacaoId: randomUUID(), acao: 'CONCLUIR', resultado: 'Acompanhamento encerrado.' })
  assert.equal((await converter()).recibo.id, sinal.tarefa.id)
  assert.deepEqual([await prisma.notificacao.count(), caixa.length], canaisAntes)
  console.log('Central QA: cinco perfis, dois professores, duas academias, histórico, reatribuição, conflito e repetição confirmados.')
  return { recepcao, professorId, admin, tecnicaId: t.id, administrativaId: adm.id }
}
