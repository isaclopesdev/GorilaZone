import { Activity, ArrowUpRight, Bell, Building2, CalendarCheck, ChartNoAxesCombined, ClipboardList, CreditCard, Dumbbell, LayoutDashboard, LogOut, Menu, MessageSquareText, ShieldAlert, UserRoundCog, UsersRound, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import logo from '@/assets/logo_gorilazone.png'
import { inicioDoPerfil, podeAcessarModulo } from '@/core/auth/access-policy'
import { useAuth } from '@/features/auth/context/auth.context'
import type { PapelMembro } from '@/features/auth/types/auth.types'
import styles from './admin-layout.module.css'
const labels: Record<PapelMembro, string> = { PROPRIETARIO: 'Proprietário', ADMINISTRADOR: 'Administrador', RECEPCIONISTA: 'Recepcionista', PROFESSOR: 'Professor', ALUNO: 'Aluno' }
const groups = [
  {
    label: 'ACADEMIA', items: [
      { slug: 'dashboard', name: 'Visão geral', icon: LayoutDashboard },
      { slug: 'alunos', name: 'Alunos', icon: UsersRound },
      { slug: 'equipe', name: 'Equipe', icon: UserRoundCog },
      { slug: 'planos', name: 'Planos e matrículas', icon: ClipboardList },
      { slug: 'pagamentos', name: 'Pagamentos', icon: CreditCard },
    ]
  },
  {
    label: 'ACOMPANHAMENTO', items: [
      { slug: 'acompanhamento', name: 'Central de acompanhamento', icon: ClipboardList },
      { slug: 'treinos', name: 'Treinos', icon: Dumbbell },
      { slug: 'avaliacoes', name: 'Avaliações físicas', icon: Activity },
      { slug: 'frequencia', name: 'Frequência', icon: CalendarCheck },
      { slug: 'comunicacao', name: 'Comunicação', icon: MessageSquareText },
    ]
  },
  {
    label: 'INTELIGÊNCIA DA OPERAÇÃO', items: [
      { slug: 'retencao', name: 'Acompanhamento de risco', icon: ShieldAlert },
      { slug: 'relatorios', name: 'Relatórios', icon: ChartNoAxesCombined },
    ]
  },
]
export function AdminLayout() {
  const { sessao, sair } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const menuRef = useRef<HTMLElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!menuOpen)
      return
    const previous = document.body.style.overflow
    const trigger = triggerRef.current
    document.body.style.overflow = 'hidden'
    const focusables = () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [])
    focusables()[1]?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape')
        setMenuOpen(false)
      if (event.key === 'Tab') {
        const els = focusables(), first = els[0], last = els[els.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        }
        if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = previous; document.removeEventListener('keydown', onKey); trigger?.focus() }
  }, [menuOpen])
  if (!sessao)
    return null
  const role = sessao.academiaAtual.papel
  const current = groups.flatMap(g => g.items).find(i => pathname === '/app/' + i.slug)
  const initials = sessao.usuario.nome.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase()
  async function logout() {
    setLeaving(true); try {
      await sair()
    }
      catch { /* local session is already closed */ }
      finally {
      setLeaving(false)
      navigate('/login', { replace: true })
    }
  }
  return <div className={styles.layout}>
    {menuOpen && <button className={styles.overlay} type="button" onClick={() => setMenuOpen(false)} aria-label="Fechar navegação" />}
    <aside id="painel-navigation" ref={menuRef} className={styles.sidebar + (menuOpen ? ' ' + styles.sidebarOpen : '')} aria-label="Menu principal">
      <div className={styles.brandRow}>
        <Link to={inicioDoPerfil(role)} className={styles.brand} onClick={() => setMenuOpen(false)} aria-label="GorilaZone, início do painel">
          <img src={logo} alt="" width="37" height="37" />
          <span>GORILA<span>ZONE</span></span>
        </Link>
        <button className={styles.closeMenu} type="button" aria-label="Fechar menu" onClick={() => setMenuOpen(false)}>
          <X size={21} />
        </button>
      </div>
      <section className={styles.academy} aria-label="Academia atual">
        <Building2 size={18} />
        <div>
          <small>SEU ESPAÇO</small>
          <strong>{sessao.academiaAtual.nome}</strong>
          <span>{labels[role]}</span>
        </div>
      </section>
      <nav className={styles.navigation} aria-label="Navegação do painel">{groups.map(group => {
        const items = group.items.filter(item => podeAcessarModulo(role, item.slug))
        return items.length ? <div className={styles.group} key={group.label}>
          <span className={styles.groupLabel}>{group.label}</span>
          {items.map(item => <NavLink key={item.slug} to={'/app/' + item.slug} onClick={() => setMenuOpen(false)} className={({ isActive }) => styles.navItem + (isActive ? ' ' + styles.navActive : '')}>
            <item.icon size={17} strokeWidth={1.6} />
            <span>{item.name}</span>
          </NavLink>)}
        </div> : null
      })}</nav>
      <div className={styles.sidebarFooter}>
        <div><span className={styles.footerMark} /> WEB / GORILAZONE</div>
        <button type="button" disabled={leaving} onClick={() => void logout()}>
          <LogOut size={17} />
          {leaving ? 'Encerrando sessão…' : 'Sair da conta'}
          <ArrowUpRight size={15} />
        </button>
      </div>
    </aside>
    <div className={styles.workspace}>
      <header className={styles.topbar}>
        <div className={styles.breadcrumb}>
          <button ref={triggerRef} className={styles.openMenu} type="button" aria-label="Abrir menu" aria-expanded={menuOpen} aria-controls="painel-navigation" onClick={() => setMenuOpen(true)}>
            <Menu size={22} />
          </button>
          <span>Seu espaço</span>
          <span>/</span>
          <strong>{current?.name ?? 'GorilaZone'}</strong>
        </div>
        <div className={styles.topbarActions}>
          {podeAcessarModulo(role, 'comunicacao') && <Link to="/app/comunicacao" className={styles.notifications} aria-label="Abrir comunicação e notificações" title="Comunicação e notificações">
            <Bell size={18} />
          </Link>}
          <div className={styles.user}>
            <span className={styles.avatar}>{initials}</span>
            <div>
              <strong>{sessao.usuario.nome}</strong>
              <small>{labels[role]}</small>
            </div>
          </div>
        </div>
      </header>
      <main id="conteudo-painel" className={styles.content}>
        <Outlet />
      </main>
    </div>
  </div>
}
