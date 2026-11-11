import {
  Bell,
  Building2,
  CalendarCheck,
  ChartNoAxesCombined,
  ClipboardList,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Settings,
  ShieldAlert,
  UserRoundCog,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'

import logoGorilaZone from '@/assets/logo_gorilazone.png'
import { useAuth } from '@/features/auth/context/auth.context'
import type { PapelMembro } from '@/features/auth/types/auth.types'

import styles from './admin-layout.module.css'

type ItemMenu = {
  nome: string
  caminho: string
  icone: LucideIcon
  papeis: PapelMembro[]
  disponivel: boolean
}

const papeisGestao: PapelMembro[] = [
  'PROPRIETARIO',
  'ADMINISTRADOR',
  'RECEPCIONISTA',
  'PROFESSOR',
]

const rotulosPapel: Record<PapelMembro, string> = {
  PROPRIETARIO: 'Proprietário',
  ADMINISTRADOR: 'Administrador',
  RECEPCIONISTA: 'Recepcionista',
  PROFESSOR: 'Professor',
  ALUNO: 'Aluno',
}

const itensMenu: ItemMenu[] = [
  {
    nome: 'Visão geral',
    caminho: '/app/dashboard',
    icone: LayoutDashboard,
    papeis: ['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA'],
    disponivel: true,
  },
  {
  nome: 'Alunos',
  caminho: '/app/alunos',
  icone: UsersRound,
  papeis: [
    'PROPRIETARIO',
    'ADMINISTRADOR',
    'RECEPCIONISTA',
  ],
  disponivel: true,
},
  {
    nome: 'Equipe',
    caminho: '/app/equipe',
    icone: UserRoundCog,
    papeis: ['PROPRIETARIO', 'ADMINISTRADOR'],
    disponivel: true,
  },
  {
    nome: 'Planos e matrículas',
    caminho: '/app/planos',
    icone: ClipboardList,
    papeis: [
      'PROPRIETARIO',
      'ADMINISTRADOR',
      'RECEPCIONISTA',
    ],
    disponivel: true,
  },
  {
    nome: 'Pagamentos',
    caminho: '/app/pagamentos',
    icone: CreditCard,
    papeis: [
      'PROPRIETARIO',
      'ADMINISTRADOR',
      'RECEPCIONISTA',
    ],
    disponivel: true,
  },
  {
    nome: 'Treinos',
    caminho: '/app/treinos',
    icone: Dumbbell,
    papeis: [
      'PROPRIETARIO',
      'ADMINISTRADOR',
      'PROFESSOR',
    ],
    disponivel: true,
  },
  {
    nome: 'Frequência',
    caminho: '/app/frequencia',
    icone: CalendarCheck,
    papeis: ['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA'],
    disponivel: true,
  },
  {
    nome: 'Avaliações',
    caminho: '/app/avaliacoes',
    icone: ClipboardList,
    papeis: ['PROPRIETARIO', 'ADMINISTRADOR', 'PROFESSOR'],
    disponivel: true,
  },
  {
    nome: 'Comunicação',
    caminho: '/app/comunicacao',
    icone: MessageSquareText,
    papeis: papeisGestao,
    disponivel: true,
  },
  {
    nome: 'Risco de abandono',
    caminho: '/app/retencao',
    icone: ShieldAlert,
    papeis: [
      'PROPRIETARIO',
      'ADMINISTRADOR',
      'RECEPCIONISTA',
      'PROFESSOR',
    ],
    disponivel: false,
  },
  {
    nome: 'Relatórios',
    caminho: '/app/relatorios',
    icone: ChartNoAxesCombined,
    papeis: ['PROPRIETARIO', 'ADMINISTRADOR'],
    disponivel: false,
  },
  {
    nome: 'Configurações',
    caminho: '/app/configuracoes',
    icone: Settings,
    papeis: ['PROPRIETARIO', 'ADMINISTRADOR'],
    disponivel: false,
  },
]

export function AdminLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { sessao, sair } = useAuth()

  const [menuAberto, setMenuAberto] = useState(false)
  const [saindo, setSaindo] = useState(false)

  const papelAtual = sessao?.academiaAtual.papel

  const itensVisiveis = useMemo(() => {
    if (!papelAtual) {
      return []
    }

    return itensMenu.filter((item) =>
      item.papeis.includes(papelAtual),
    )
  }, [papelAtual])

  if (!sessao) {
    return null
  }

  const itemAtual = itensMenu.find(
    (item) => item.caminho === location.pathname,
  )

  const iniciaisUsuario = sessao.usuario.nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0))
    .join('')
    .toUpperCase()

  async function encerrarSessao(): Promise<void> {
    setSaindo(true)

    try {
      await sair()
    } catch {
      // A sessão local é removida pelo AuthContext.
    } finally {
      setSaindo(false)
      navigate('/login', {
        replace: true,
      })
    }
  }

  return (
    <div className={styles.layout}>
      <button
        type="button"
        className={`${styles.overlay} ${
          menuAberto ? styles.overlayVisible : ''
        }`}
        aria-label="Fechar menu"
        onClick={() => setMenuAberto(false)}
      />

      <aside
        className={`${styles.sidebar} ${
          menuAberto ? styles.sidebarOpen : ''
        }`}
      >
        <div className={styles.sidebarHeader}>
          <Link
  to="/app/dashboard"
  className={styles.brand}
  aria-label="Painel GorilaZone"
  onClick={() => setMenuAberto(false)}
>
            <img src={logoGorilaZone} alt="" />

            <div>
              <strong>GORILAZONE</strong>
              <span>Portal de gestão</span>
            </div>
          </Link>

          <button
            type="button"
            className={styles.closeMenuButton}
            aria-label="Fechar menu"
            onClick={() => setMenuAberto(false)}
          >
            <X size={21} />
          </button>
        </div>

        <section
          className={styles.academyCard}
          aria-label="Academia atual"
        >
          <div className={styles.academyIcon}>
            <Building2 size={21} />
          </div>

          <div>
            <span>Academia atual</span>
            <strong>{sessao.academiaAtual.nome}</strong>
            <small>
              {rotulosPapel[sessao.academiaAtual.papel]}
            </small>
          </div>
        </section>

        <nav
          className={styles.navigation}
          aria-label="Navegação do painel"
        >
          <span className={styles.navigationLabel}>
            Navegação
          </span>

          <div className={styles.navigationItems}>
            {itensVisiveis.map((item) => {
              const Icone = item.icone

              if (!item.disponivel) {
                return (
                  <div
                    key={item.caminho}
                    className={styles.disabledNavigationItem}
                    aria-disabled="true"
                    title="Módulo em desenvolvimento"
                  >
                    <Icone size={19} />

                    <span>{item.nome}</span>

                    <small>Em breve</small>
                  </div>
                )
              }

              return (
                <NavLink
  key={item.caminho}
  to={item.caminho}
  onClick={() =>
    setMenuAberto(false)
  }
  className={({ isActive }) =>
                    `${styles.navigationItem} ${
                      isActive
                        ? styles.navigationItemActive
                        : ''
                    }`
                  }
                >
                  <Icone size={19} />
                  <span>{item.nome}</span>
                </NavLink>
              )
            })}
          </div>
        </nav>

        <div className={styles.sidebarFooter}>
          <button
            type="button"
            className={styles.logoutButton}
            disabled={saindo}
            onClick={() => void encerrarSessao()}
          >
            <LogOut size={19} />
            <span>{saindo ? 'Saindo...' : 'Sair da conta'}</span>
          </button>
        </div>
      </aside>

      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.topbarHeading}>
            <button
              type="button"
              className={styles.openMenuButton}
              aria-label="Abrir menu"
              onClick={() => setMenuAberto(true)}
            >
              <Menu size={22} />
            </button>

            <div>
              <span>Portal administrativo</span>
              <strong>
                {itemAtual?.nome ?? 'GorilaZone'}
              </strong>
            </div>
          </div>

          <div className={styles.topbarActions}>
            <div
              className={styles.notificationPreview}
              title="Central de notificações será implementada"
            >
              <Bell size={20} />
              <span />
            </div>

            <div className={styles.userSummary}>
              <div className={styles.userAvatar}>
                {iniciaisUsuario}
              </div>

              <div>
                <strong>{sessao.usuario.nome}</strong>
                <span>
                  {rotulosPapel[sessao.academiaAtual.papel]}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
