import 'dotenv/config'

import { randomBytes } from 'node:crypto'
import { once } from 'node:events'

const banco = new URL(process.env.DATABASE_URL ?? 'postgresql://invalid/')
if (process.env.NODE_ENV === 'production' || !['127.0.0.1', 'localhost', '[::1]'].includes(banco.hostname) ||
    !['postgresql:', 'postgres:'].includes(banco.protocol) || banco.pathname !== '/gorilazone_tcc') {
  throw new Error('A demonstração exige o banco PostgreSQL local gorilazone_tcc e um ambiente de desenvolvimento.')
}

const { app } = await import('../src/app.ts')
const { prisma } = await import('../src/lib/prisma.ts')
let servidor

try {
  const [academias, usuarios] = await Promise.all([prisma.academia.count(), prisma.usuario.count()])
  if (academias || usuarios) throw new Error('O banco de demonstração já contém contas. Use um banco local vazio.')

  servidor = app.listen(0, '127.0.0.1')
  await once(servidor, 'listening')
  const api = 'http://127.0.0.1:' + servidor.address().port + '/api'
  const senha = 'GzTcc9-' + randomBytes(10).toString('hex')
  const emailGestor = 'gestor@example.com'
  const emailAluno = 'marina@example.com'
  const emailPrimeiroAcesso = 'rafael@example.com'
  let token

  async function chamar(metodo, rota, corpo) {
    const resposta = await fetch(api + rota, {
      method: metodo,
      headers: {
        ...(corpo ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
    })
    if (!resposta.ok) {
      const erro = await resposta.json()
      throw new Error(metodo + ' ' + rota + ' devolveu ' + resposta.status + '. ' + erro.message)
    }
    return (await resposta.json()).data
  }

  await chamar('POST', '/auth/cadastro-academia', {
    academia: { nome: 'GorilaZone Vila', email: 'recepcao@example.com', telefone: '1130000000' },
    proprietario: { nome: 'Camila Ribeiro', email: emailGestor, senha },
  })
  ;({ accessToken: token } = await chamar('POST', '/auth/login', { email: emailGestor, senha, cliente: 'WEB' }))
  const { aluno } = await chamar('POST', '/alunos', { nome: 'Marina Costa', email: emailAluno, telefone: '11900000000' })
  await chamar('POST', '/alunos', { nome: 'Rafael Santos', email: emailPrimeiroAcesso })
  const { ativacao } = await chamar('POST', '/alunos/' + aluno.id + '/ativacao')
  await chamar('POST', '/public/alunos/ativar', { codigo: ativacao.codigo, senha })

  const { plano } = await chamar('POST', '/planos', {
    nome: 'Mensal Livre', periodicidade: 'MENSAL', valorCentavos: 12990,
  })
  const { matricula } = await chamar('POST', '/matriculas', { alunoId: aluno.id, planoId: plano.id })
  await chamar('POST', '/pagamentos', {
    matriculaId: matricula.id, formaPagamento: 'PIX', referencia: 'Mensalidade de demonstração',
  })
  await chamar('POST', '/treinos', {
    alunoId: aluno.id,
    nome: 'Força de pernas',
    objetivo: 'Treino orientado pela equipe',
    diasSemana: ['SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO', 'DOMINGO'],
    exercicios: [
      { nome: 'Agachamento com barra', series: 3, repeticoes: '10', cargaKg: 25, descansoSegundos: 45 },
      { nome: 'Elevação de panturrilha', series: 3, repeticoes: '12', descansoSegundos: 30 },
    ],
  })
  for (const [dias, pesoKg, cinturaCm] of [[28, 72, 81], [14, 71.8, 80.5], [0, 71.5, 80]]) {
    const avaliadoEm = new Date(Date.now() - dias * 86_400_000).toISOString().slice(0, 10)
    await chamar('POST', '/avaliacoes', { alunoId: aluno.id, avaliadoEm, pesoKg, cinturaCm, alturaCm: 170 })
  }
  await chamar('POST', '/notificacoes', {
    tipo: 'GERAL',
    titulo: 'Horário de sábado',
    mensagem: 'A academia abre às 8h. Consulte a recepção para agendar uma avaliação.',
    alunoIds: [aluno.id],
  })

  console.log('Academia fictícia GorilaZone Vila pronta.')
  console.log('Painel — ' + emailGestor)
  console.log('App — ' + emailAluno)
  console.log('Senha descartável das duas contas — ' + senha)
  console.log('Primeiro acesso — em Alunos, gere um código para ' + emailPrimeiroAcesso + '.')
} finally {
  if (servidor) await new Promise((concluir) => servidor.close(concluir))
  await prisma.$disconnect()
}
