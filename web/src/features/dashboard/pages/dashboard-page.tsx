import { AlertCircle, ArrowRight, ArrowUpRight, CalendarCheck, Check, ChevronRight, CircleDollarSign, ClipboardCheck, CreditCard, Dumbbell, RefreshCw, ShieldAlert, UsersRound } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import training from '@/assets/home/gorilazone-training-editorial.webp'
import { ApiError } from '@/core/http/api-error'
import { podeAcessarModulo } from '@/core/auth/access-policy'
import { useAuth } from '@/features/auth/context/auth.context'
import { buscarResumoDashboard } from '../services/dashboard.service'
import type { NivelRisco } from '../types/dashboard.types'
import styles from './dashboard-page.module.css'
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const number = new Intl.NumberFormat('pt-BR')
const riskLabels: Record<NivelRisco, string> = { ALTO: 'Alto', MEDIO: 'Médio', BAIXO: 'Baixo' }
function initials(name: string) { return name.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase() }
function dateTime(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? 'Horário indisponível' : new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(date) }
export function DashboardPage() {
  const { sessao } = useAuth()
  const [riskFilter, setRiskFilter] = useState<'TODOS' | 'ALTO' | 'MEDIO'>('TODOS')
  const query = useQuery({
    queryKey: ['dashboard', 'resumo', sessao?.usuario.id, sessao?.academiaAtual.id],
    queryFn: ({ signal }) => buscarResumoDashboard(signal),
    enabled: Boolean(sessao), refetchInterval: 60000,
  })
  if (!sessao)
    return null
  const summary = query.data?.resumo
  const firstName = sessao.usuario.nome.trim().split(/\s+/)[0] || 'equipe'
  const hours = new Date().getHours()
  const greeting = hours < 12 ? 'Bom dia' : hours < 18 ? 'Boa tarde' : 'Boa noite'
  const date = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
  const canRisk = podeAcessarModulo(sessao.academiaAtual.papel, 'retencao')
  const canTrain = podeAcessarModulo(sessao.academiaAtual.papel, 'treinos')
  const canReports = podeAcessarModulo(sessao.academiaAtual.papel, 'relatorios')
  const risks = summary?.riscoAbandono.maioresRiscos.filter(item => riskFilter === 'TODOS' || item.nivel === riskFilter) ?? []
  const crossAcademy = summary && summary.academia.id !== sessao.academiaAtual.id
  const metrics = summary ? [
    { label: 'Alunos ativos', value: summary.indicadores.alunosAtivos, note: 'Na academia', icon: UsersRound, to: '/app/alunos' },
    { label: 'Presenças hoje', value: summary.indicadores.presencasHoje, note: 'Entradas registradas', icon: CalendarCheck, to: '/app/frequencia' },
    { label: 'Mensalidades pendentes', value: summary.indicadores.mensalidadesPendentes, note: 'Para acompanhar', icon: CreditCard, to: '/app/pagamentos' },
    { label: 'Alunos em atenção', value: summary.indicadores.alunosEmAtencao, note: 'Sinais de risco médio ou alto', icon: ShieldAlert, to: canRisk ? '/app/retencao' : '/app/comunicacao' },
  ] : []
  return <div className={styles.page}>
    <header className={styles.heading}>
      <div>
        <p className={styles.eyebrow}>{date}</p>
        <h1>{greeting}, {firstName}.</h1>
        <p>Uma visão do dia. E de quem precisa de você.</p>
      </div>
      <button className={styles.refresh} type="button" disabled={query.isFetching} onClick={() => void query.refetch()}>
        <RefreshCw size={14} className={query.isFetching ? styles.spinning : ''} />
        {query.isFetching ? 'Atualizando…' : 'Atualizar'}
      </button>
    </header>
    {query.isLoading ? <section className={styles.loading} role="status" aria-label="Carregando indicadores">
      <div />
      <div />
      <div />
      <div />
      <span>Buscando os dados da academia…</span>
    </section> : query.isError || !summary || crossAcademy ? <section className={styles.error} role="alert">
      <AlertCircle size={28} />
      <h2>Não foi possível carregar a visão geral</h2>
      <p>{crossAcademy ? 'A resposta não corresponde à academia atual. Atualize a sessão antes de continuar.' : query.error instanceof ApiError ? query.error.message : 'Confira a conexão com a API e tente novamente.'}</p>
      <button type="button" onClick={() => void query.refetch()}>Tentar novamente <RefreshCw size={15} /></button>
    </section> : <>
      <section className={styles.welcome} aria-label="Acesso rápido ao acompanhamento">
        <img src={training} alt="" width="1672" height="940" />
        <div>
          <span>GENTE EM PRIMEIRO LUGAR.</span>
          <h2>Uma academia forte<br />começa com presença.</h2>
          <Link to="/app/frequencia">Abrir frequência <ArrowUpRight size={16} /></Link>
        </div>
        <p>
          {sessao.academiaAtual.nome}
          <span>VISÃO GERAL DA OPERAÇÃO</span>
        </p>
      </section>
      <section className={styles.metrics} aria-label="Indicadores atuais">{metrics.map(metric => <Link className={styles.metric} key={metric.label} to={metric.to}>
        <div>
          <span>{metric.label}</span>
          <metric.icon size={17} strokeWidth={1.5} />
        </div>
        <strong>{number.format(metric.value)}</strong>
        <p>
          {metric.note}
          <ArrowUpRight size={13} />
        </p>
      </Link>)}</section>
      <div className={styles.mainGrid}>
        <section className={styles.attention}>
          <header className={styles.panelHeader}>
            <div>
              <span className={styles.kicker}>ACOMPANHAMENTO</span>
              <h2>Quem merece uma conversa?</h2>
            </div>
            <ShieldAlert size={19} />
          </header>
          <div className={styles.riskIntro}>
            <div>
              <strong>{number.format(summary.riscoAbandono.totalEmAtencao)}</strong>
              <span>alunos com sinais de atenção</span>
            </div>
            <p>Frequência e atividade recente ajudam a equipe a priorizar o contato.</p>
          </div>
          <div className={styles.filters} aria-label="Filtrar prioridades por nível de risco">
            {(['TODOS', 'ALTO', 'MEDIO'] as const).map(level => <button key={level} type="button" aria-pressed={riskFilter === level} onClick={() => setRiskFilter(level)}>{level === 'TODOS' ? 'Prioridades' : 'Risco ' + riskLabels[level].toLowerCase()}</button>)}
            <span>CLASSIFICAÇÃO HEURÍSTICA</span>
          </div>
          {risks.length ? <ul className={styles.riskList}>{risks.map(item => <li key={item.aluno.id}>
            <span className={styles.studentAvatar}>{initials(item.aluno.nome)}</span>
            <div className={styles.student}>
              <strong>{item.aluno.nome}</strong>
              <span>{item.diasSemFrequencia === null ? 'Sem frequência registrada' : item.diasSemFrequencia === 0 ? 'Última presença hoje' : item.diasSemFrequencia + ' dias sem frequência'}</span>
            </div>
            <span className={styles.riskBadge + (item.nivel === 'ALTO' ? ' ' + styles.high : '')}>{riskLabels[item.nivel]}</span>
          </li>)}</ul> : <div className={styles.empty}>
            <Check size={23} />
            <strong>{riskFilter === 'TODOS' ? 'Nenhuma prioridade nesta lista.' : 'Nenhum aluno neste nível na lista.'}</strong>
            <p>A lista se atualiza conforme os registros da academia.</p>
          </div>}
          <footer className={styles.panelFooter}>{canRisk ? <Link to="/app/retencao">Consultar fatores e acompanhamento <ArrowRight size={15} /></Link> : <Link to="/app/comunicacao">Abrir comunicação com alunos <ArrowRight size={15} /></Link>}</footer>
        </section>
        <aside className={styles.aside}>
          <section className={styles.finance}>
            <header>
              <span className={styles.kicker}>FINANCEIRO / MÊS ATUAL</span>
              <CircleDollarSign size={19} />
            </header>
            <span className={styles.financeLabel}>Receita registrada</span>
            <strong>{currency.format(summary.financeiro.receitaMesCentavos / 100)}</strong>
            <div className={styles.financeInfo}>
              <CreditCard size={16} />
              <span><b>{number.format(summary.indicadores.mensalidadesPendentes)}</b> mensalidades pendentes</span>
            </div>
            <Link to="/app/pagamentos">Conferir pagamentos <ArrowUpRight size={16} /></Link>
          </section>
          <section className={styles.actions}>
            <span className={styles.kicker}>PRÓXIMO PASSO</span>
            <Link to="/app/alunos">
              <UsersRound size={17} />
              <span>Gerenciar alunos</span>
              <ChevronRight size={15} />
            </Link>
            <Link to="/app/frequencia">
              <CalendarCheck size={17} />
              <span>Registrar uma presença</span>
              <ChevronRight size={15} />
            </Link>
            {canTrain && <Link to="/app/treinos">
              <Dumbbell size={17} />
              <span>Consultar fichas de treino</span>
              <ChevronRight size={15} />
            </Link>}
            <Link to="/app/comunicacao">
              <ArrowUpRight size={17} />
              <span>Enviar uma comunicação</span>
              <ChevronRight size={15} />
            </Link>
          </section>
        </aside>
      </div>
      <section className={styles.operation} aria-label="Operação no mês">
        <div>
          <span className={styles.kicker}>A OPERAÇÃO EM MOVIMENTO</span>
          <h2>O trabalho que acontece.</h2>
        </div>
        <div>
          <ClipboardCheck size={19} />
          <strong>{number.format(summary.operacao.matriculasAtivas)}</strong>
          <span>Matrículas ativas</span>
        </div>
        <div>
          <Dumbbell size={19} />
          <strong>{number.format(summary.operacao.treinosConcluidosMes)}</strong>
          <span>Treinos concluídos no mês</span>
        </div>
        <div>
          <UsersRound size={19} />
          <strong>{number.format(summary.operacao.avaliacoesMes)}</strong>
          <span>Avaliações no mês</span>
        </div>
        {canReports && <Link to="/app/relatorios" aria-label="Abrir relatórios da operação">
          <ArrowUpRight size={23} />
        </Link>}
      </section>
      <footer className={styles.updateNote}><span className={styles.liveDot} /> Atualizado às {dateTime(summary.atualizadoEm)}<span>Regras de risco auxiliam a equipe; não preveem cancelamentos.</span></footer>
    </>}
  </div>
}
