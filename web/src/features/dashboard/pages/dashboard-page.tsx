import { useQuery } from '@tanstack/react-query'
import { api } from '@/core/http/api'

import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  CreditCard,
  ShieldAlert,
  UserRoundCheck,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { useAuth } from '@/features/auth/context/auth.context'
import type {
  PapelMembro,
  StatusAcademia,
} from '@/features/auth/types/auth.types'

import styles from './dashboard-page.module.css'

const rotulosPapel: Record<PapelMembro, string> = {
  PROPRIETARIO: 'Proprietário',
  ADMINISTRADOR: 'Administrador',
  RECEPCIONISTA: 'Recepcionista',
  PROFESSOR: 'Professor',
  ALUNO: 'Aluno',
}

const rotulosStatusAcademia: Record<StatusAcademia, string> = {
  PENDENTE: 'Pendente',
  ATIVA: 'Ativa',
  SUSPENSA: 'Suspensa',
  CANCELADA: 'Cancelada',
}

type ResumoDashboard = {
  indicadores: { alunosAtivos: number; presencasHoje: number; mensalidadesPendentes: number; alunosEmAtencao: number }
  riscoAbandono: { maioresRiscos: Array<{ aluno: { id: string; nome: string; matricula: string }; score: number; nivel: 'BAIXO' | 'MEDIO' | 'ALTO'; diasSemFrequencia: number; motivos: string[] }> }
}

export function DashboardPage() {
  const { sessao } = useAuth()
  const podeVerResumo = Boolean(sessao && ['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA'].includes(sessao.academiaAtual.papel))
  const resumo = useQuery({
    queryKey: ['dashboard-resumo', sessao?.usuario.id, sessao?.academiaAtual.id],
    enabled: podeVerResumo,
    queryFn: async ({ signal }) => (await api.get<{ data: { resumo: ResumoDashboard } }>('/dashboard/resumo', { signal })).data.data.resumo,
  })

  if (!sessao) {
    return null
  }

  const primeiroNome =
    sessao.usuario.nome.trim().split(/\s+/)[0] || 'Usuário'

  const dataAtualFormatada = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(new Date())
  const maioresRiscos = resumo.data?.riscoAbandono.maioresRiscos ?? []

  return (
    <div className={styles.page}>
      <section className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>
            Visão geral da operação
          </span>

          <h1>Olá, {primeiroNome}</h1>

          <p>
            Acompanhe os principais indicadores de{' '}
            {sessao.academiaAtual.nome}.
          </p>
        </div>

        <div className={styles.currentDate}>
          <CalendarCheck size={18} />
          <span>{dataAtualFormatada}</span>
        </div>
      </section>

      <section
        className={styles.metricsGrid}
        aria-label="Indicadores da academia"
      >
        {[
          { titulo: 'Alunos ativos', descricao: 'Alunos com vínculo ativo', icone: UsersRound, valor: resumo.data?.indicadores.alunosAtivos },
          { titulo: 'Presenças hoje', descricao: 'Registros de entrada no dia', icone: CalendarCheck, valor: resumo.data?.indicadores.presencasHoje },
          { titulo: 'Mensalidades pendentes', descricao: 'Matrículas com cobrança vencida', icone: CreditCard, valor: resumo.data?.indicadores.mensalidadesPendentes },
          { titulo: 'Alunos em atenção', descricao: 'Classificação heurística: risco médio ou alto', icone: ShieldAlert, valor: resumo.data?.indicadores.alunosEmAtencao },
        ].map((indicador) => {
          const Icone = indicador.icone

          return (
            <article
              key={indicador.titulo}
              className={styles.metricCard}
            >
              <div className={styles.metricHeader}>
                <div className={styles.metricIcon}>
                  <Icone size={21} />
                </div>

                <span>{!podeVerResumo ? 'Acesso limitado' : resumo.isLoading ? 'Carregando' : resumo.isError ? 'Indisponível' : indicador.valor === 0 ? 'Sem registros' : 'Atualizado'}</span>
              </div>

              <strong>{!podeVerResumo || resumo.isError ? '—' : indicador.valor ?? '—'}</strong>
              <h2>{indicador.titulo}</h2>
              <p>{!podeVerResumo ? 'Indicador indisponível para este perfil.' : resumo.isError ? 'Não foi possível carregar este indicador.' : indicador.descricao}</p>
            </article>
          )
        })}
      </section>

      <section className={styles.priorityPanel} aria-labelledby="priority-title">
        <div className={styles.priorityHeading}>
          <div>
            <span>ACOMPANHAMENTO</span>
            <h2 id="priority-title">Alunos que pedem atenção</h2>
            <p>Sinalizações baseadas em frequência e atividade recente para orientar a equipe.</p>
          </div>
          <Link to="/app/alunos" className={styles.priorityLink}>Ver alunos <ArrowUpRight size={16} /></Link>
        </div>
        <p className={styles.methodNote}><AlertTriangle size={16} /> Classificação heurística por regras explícitas. É um sinal para acompanhamento da equipe, não uma previsão de abandono.</p>
        {!podeVerResumo ? <div className={styles.priorityState}>O resumo de acompanhamento está disponível para proprietário, administrador e recepcionista.</div> : resumo.isLoading ? <div className={styles.priorityState} role="status">Carregando prioridades…</div> : resumo.isError ? <div className={styles.priorityState} role="alert">Não foi possível carregar os alunos em atenção.</div> : maioresRiscos.length === 0 ? <div className={styles.priorityState}>Nenhum aluno requer atenção pelos critérios atuais.</div> : (
          <div className={styles.riskList}>
            {maioresRiscos.map((risco) => <article className={styles.riskRow} key={risco.aluno.id}>
              <div><strong>{risco.aluno.nome}</strong><span>Matrícula {risco.aluno.matricula} · {risco.diasSemFrequencia} dias sem frequência</span></div>
              <span className={`${styles.riskBadge} ${styles[`risk${risco.nivel}`]}`}>{risco.nivel === 'ALTO' ? 'Alto' : risco.nivel === 'MEDIO' ? 'Médio' : 'Baixo'} · {risco.score}</span>
              <small>{risco.motivos[0] ?? 'Acompanhe a atividade recente deste aluno.'}</small>
            </article>)}
          </div>
        )}
      </section>

      <section className={styles.dashboardGrid}>
        <article className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <span>ACESSO ATUAL</span>
              <h2>Informações da sessão</h2>
            </div>

            <UserRoundCheck size={23} />
          </div>

          <div className={styles.accessList}>
            <div className={styles.accessItem}>
              <span>Usuário</span>
              <strong>{sessao.usuario.nome}</strong>
              <small>{sessao.usuario.email}</small>
            </div>

            <div className={styles.accessItem}>
              <span>Academia</span>
              <strong>{sessao.academiaAtual.nome}</strong>
              <small>{sessao.academiaAtual.slug}</small>
            </div>

            <div className={styles.accessItem}>
              <span>Nível de acesso</span>
              <strong>
                {rotulosPapel[sessao.academiaAtual.papel]}
              </strong>
              <small>
                Permissões vinculadas à academia atual
              </small>
            </div>

            <div className={styles.accessItem}>
              <span>Status da academia</span>
              <strong>
                {
                  rotulosStatusAcademia[
                    sessao.academiaAtual.status
                  ]
                }
              </strong>
              <small>
                Status validado pelo backend GorilaZone
              </small>
            </div>
          </div>
        </article>

        <article className={styles.panel}>
          <div className={styles.panelHeader}>
            <div>
              <span>PRÓXIMOS PASSOS</span>
              <h2>Rotina da academia</h2>
            </div>

            <Building2 size={23} />
          </div>

          <div className={styles.progressList}>
            <div className={styles.progressItem}>
              <span className={styles.completedIndicator} />
              <div>
                <strong>Revise alunos com cobrança vencida</strong>
                <small>{resumo.data?.indicadores.mensalidadesPendentes ?? '—'} matrículas pendentes</small>
              </div>
            </div>

            <div className={styles.progressItem}>
              <span className={styles.currentIndicator} />
              <div>
                <strong>Acompanhe a frequência de hoje</strong>
                <small>{resumo.data?.indicadores.presencasHoje ?? '—'} presenças registradas</small>
              </div>
            </div>

            <div className={styles.progressItem}>
              <span />
              <div>
                <strong>Atualize os cadastros da academia</strong>
                <small>{resumo.data?.indicadores.alunosAtivos ?? '—'} alunos ativos</small>
              </div>
            </div>

            <div className={styles.progressItem}>
              <span />
              <div>
                <strong>Converse com quem está em atenção</strong>
                <small>Sinal baseado nos critérios exibidos acima</small>
              </div>
            </div>
          </div>
        </article>
      </section>
    </div>
  )
}
