import {
  Building2,
  CalendarCheck,
  CreditCard,
  ShieldAlert,
  UserRoundCheck,
  UsersRound,
} from 'lucide-react'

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

const indicadores = [
  {
    titulo: 'Alunos ativos',
    descricao: 'Será conectado ao módulo de alunos',
    icone: UsersRound,
  },
  {
    titulo: 'Presenças hoje',
    descricao: 'Será conectado ao controle de frequência',
    icone: CalendarCheck,
  },
  {
    titulo: 'Mensalidades pendentes',
    descricao: 'Será conectado ao módulo financeiro',
    icone: CreditCard,
  },
  {
    titulo: 'Alunos em atenção',
    descricao: 'Será calculado pelo risco de abandono',
    icone: ShieldAlert,
  },
]

export function DashboardPage() {
  const { sessao } = useAuth()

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
        {indicadores.map((indicador) => {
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

                <span>Em preparação</span>
              </div>

              <strong>—</strong>
              <h2>{indicador.titulo}</h2>
              <p>{indicador.descricao}</p>
            </article>
          )
        })}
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
              <span>ESTRUTURA DO SISTEMA</span>
              <h2>Próximos módulos</h2>
            </div>

            <Building2 size={23} />
          </div>

          <div className={styles.progressList}>
            <div className={styles.progressItem}>
              <span className={styles.completedIndicator} />
              <div>
                <strong>Autenticação e segurança</strong>
                <small>Concluído</small>
              </div>
            </div>

            <div className={styles.progressItem}>
              <span className={styles.currentIndicator} />
              <div>
                <strong>Painel administrativo</strong>
                <small>Em desenvolvimento</small>
              </div>
            </div>

            <div className={styles.progressItem}>
              <span />
              <div>
                <strong>Gestão de alunos e equipe</strong>
                <small>Próximo módulo</small>
              </div>
            </div>

            <div className={styles.progressItem}>
              <span />
              <div>
                <strong>Planos, treinos e frequência</strong>
                <small>Planejado</small>
              </div>
            </div>
          </div>
        </article>
      </section>
    </div>
  )
}