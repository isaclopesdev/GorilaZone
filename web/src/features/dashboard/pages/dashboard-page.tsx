import {
  Building2,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import logoGorilaZone from '@/assets/logo_gorilazone.png'
import { useAuth } from '@/features/auth/context/auth.context'
import type { PapelMembro } from '@/features/auth/types/auth.types'

import styles from './dashboard-page.module.css'

const rotulosPapel: Record<PapelMembro, string> = {
  PROPRIETARIO: 'Proprietário',
  ADMINISTRADOR: 'Administrador',
  RECEPCIONISTA: 'Recepcionista',
  PROFESSOR: 'Professor',
  ALUNO: 'Aluno',
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { sessao, sair } = useAuth()
  const [saindo, setSaindo] = useState(false)

  if (!sessao) {
    return null
  }

  const primeiroNome =
    sessao.usuario.nome.trim().split(/\s+/)[0] || 'Usuário'

  async function encerrarSessao(): Promise<void> {
    setSaindo(true)

    try {
      await sair()
    } catch {
      // O estado local da sessão já é removido pelo AuthContext.
    } finally {
      setSaindo(false)
      navigate('/login', {
        replace: true,
      })
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <img src={logoGorilaZone} alt="GorilaZone" />

          <div>
            <strong>GORILAZONE</strong>
            <span>Portal de gestão</span>
          </div>
        </div>

        <button
          className={styles.logoutButton}
          type="button"
          disabled={saindo}
          onClick={() => void encerrarSessao()}
        >
          <LogOut size={18} />
          {saindo ? 'Saindo...' : 'Sair'}
        </button>
      </header>

      <main className={styles.main}>
        <section className={styles.heading}>
          <div>
            <span className={styles.eyebrow}>
              Painel principal
            </span>

            <h1>Olá, {primeiroNome}</h1>

            <p>
              Bem-vindo ao ambiente de gestão da sua
              academia.
            </p>
          </div>

          <div className={styles.statusBadge}>
            <span />
            Sistema conectado
          </div>
        </section>

        <section className={styles.successCard}>
          <div className={styles.successIcon}>
            <ShieldCheck size={28} />
          </div>

          <div>
            <strong>Autenticação Web concluída</strong>

            <p>
              Sua conta foi validada pelo backend e a sessão
              está protegida pelo sistema GorilaZone.
            </p>
          </div>
        </section>

        <section className={styles.informationGrid}>
          <article className={styles.informationCard}>
            <div className={styles.cardIcon}>
              <UserRound size={22} />
            </div>

            <span>Usuário conectado</span>
            <strong>{sessao.usuario.nome}</strong>
            <small>{sessao.usuario.email}</small>
          </article>

          <article className={styles.informationCard}>
            <div className={styles.cardIcon}>
              <Building2 size={22} />
            </div>

            <span>Academia atual</span>
            <strong>{sessao.academiaAtual.nome}</strong>
            <small>
              Status: {sessao.academiaAtual.status}
            </small>
          </article>

          <article className={styles.informationCard}>
            <div className={styles.cardIcon}>
              <LayoutDashboard size={22} />
            </div>

            <span>Nível de acesso</span>
            <strong>
              {rotulosPapel[sessao.academiaAtual.papel]}
            </strong>
            <small>
              Permissões vinculadas à academia
            </small>
          </article>
        </section>

        <section className={styles.nextSteps}>
          <span>PRÓXIMOS MÓDULOS</span>

          <h2>O painel de gestão começa aqui</h2>

          <p>
            Alunos, professores, planos, pagamentos,
            treinos, frequência e relatórios serão
            adicionados nesta estrutura.
          </p>
        </section>
      </main>
    </div>
  )
}