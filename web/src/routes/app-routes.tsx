import { lazy, Suspense, type ReactNode } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { ModuleErrorBoundary } from '@/app/module-error-boundary'
import logo from '@/assets/logo_gorilazone.png'
import { inicioDoPerfil, podeAcessarModulo } from '@/core/auth/access-policy'
import { useAuth } from '@/features/auth/context/auth.context'
import { LoginPage } from '@/features/auth/pages/login-page'
import { HomePage } from '@/features/marketing/pages/home-page'
import { AdminLayout } from '@/layouts/admin-layout'
import styles from './app-routes.module.css'
const ContactPage = lazy(() => import('@/features/marketing/pages/contact-page').then(m => ({ default: m.ContactPage })))
const DashboardPage = lazy(() => import('@/features/dashboard/pages/dashboard-page').then(m => ({ default: m.DashboardPage })))
const AlunosPage = lazy(() => import('@/features/alunos/pages/alunos-page').then(m => ({ default: m.AlunosPage })))
const EquipePage = lazy(() => import('@/features/equipe/pages/equipe-page').then(m => ({ default: m.EquipePage })))
const EquipeDetalhesPage = lazy(() => import('@/features/equipe/pages/equipe-detalhes-page').then(m => ({ default: m.EquipeDetalhesPage })))
const AceitarConvitePage = lazy(() => import('@/features/equipe/pages/aceitar-convite-page').then(m => ({ default: m.AceitarConvitePage })))
const PlanosMatriculasPage = lazy(() => import('@/features/planos-matriculas/pages/planos-matriculas-page').then(m => ({ default: m.PlanosMatriculasPage })))
const PagamentosPage = lazy(() => import('@/features/pagamentos/pages/pagamentos-page').then(m => ({ default: m.PagamentosPage })))
const TreinosPage = lazy(() => import('@/features/treinos/pages/treinos-page').then(m => ({ default: m.TreinosPage })))
const AvaliacoesPage = lazy(() => import('@/features/avaliacoes/pages/avaliacoes-page').then(m => ({ default: m.AvaliacoesPage })))
const FrequenciaPage = lazy(() => import('@/features/frequencia/pages/frequencia-page').then(m => ({ default: m.FrequenciaPage })))
const ComunicacaoPage = lazy(() => import('@/features/comunicacao/pages/comunicacao-page').then(m => ({ default: m.ComunicacaoPage })))
const AcompanhamentoPage = lazy(() => import('@/features/acompanhamento/acompanhamento-page'))
const RetencaoPage = lazy(() => import('@/features/retencao/pages/retencao-page').then(m => ({ default: m.RetencaoPage })))
const RelatoriosPage = lazy(() => import('@/features/relatorios/pages/relatorios-page').then(m => ({ default: m.RelatoriosPage })))
function Carregando() {
  return <div className={styles.statePage} role="status">
    <div className={styles.stateCard}>
      <img src={logo} alt="" />
      <div className={styles.spinner} />
      <strong>Preparando seu espaço</strong>
      <span>Carregando as informações da academia.</span>
    </div>
  </div>
}
function ErroDeSessao() {
  const { erroInicializacao, verificarSessao } = useAuth()
  return <main className={styles.statePage}>
    <div className={styles.stateCard}>
      <img src={logo} alt="GorilaZone" />
      <strong>Não foi possível acessar o servidor</strong>
      <span>{erroInicializacao}</span>
      <button type="button" onClick={() => void verificarSessao()}>Tentar novamente</button>
      <Link to="/">Voltar ao site</Link>
    </div>
  </main>
}
function AcessoAluno() {
  const { sair } = useAuth()
  return <main className={styles.statePage}>
    <div className={styles.stateCard}>
      <img src={logo} alt="GorilaZone" />
      <strong>Seu treino está no aplicativo</strong>
      <span>Este painel é destinado à equipe da academia. Alunos utilizam o aplicativo Android da GorilaZone.</span>
      <button type="button" onClick={() => void sair().catch(() => undefined)}>Sair da conta</button>
    </div>
  </main>
}
function RotaDeLogin() {
  const location = useLocation()
  const { sessao, carregandoSessao, erroInicializacao } = useAuth()
  if (carregandoSessao)
    return <Carregando />
  if (erroInicializacao)
    return <ErroDeSessao />
  if (sessao?.academiaAtual.papel === 'ALUNO')
    return <AcessoAluno />
  return sessao && !location.state?.aceiteConvite ? <Navigate replace to={inicioDoPerfil(sessao.academiaAtual.papel)} /> : <LoginPage />
}
function RotaProtegida() {
  const { sessao, carregandoSessao, erroInicializacao } = useAuth()
  if (carregandoSessao)
    return <Carregando />
  if (erroInicializacao)
    return <ErroDeSessao />
  if (!sessao)
    return <Navigate replace to="/login" />
  if (sessao.academiaAtual.papel === 'ALUNO')
    return <AcessoAluno />
  return <AdminLayout />
}
function AcessoModulo({ modulo, children }: {
  modulo: string
  children: ReactNode
}) {
  const { sessao } = useAuth()
  if (!sessao)
    return <Navigate replace to="/login" />
  if (!podeAcessarModulo(sessao.academiaAtual.papel, modulo)) {
    return <section className={styles.stateCard} role="alert">
      <strong>Acesso restrito ao seu perfil</strong>
      <span>Seu perfil não possui permissão para abrir este módulo.</span>
      <Link to={inicioDoPerfil(sessao.academiaAtual.papel)}>Voltar à minha área</Link>
    </section>
  }
  return children
}
function InicioApp() { const { sessao } = useAuth(); return <Navigate replace to={sessao ? inicioDoPerfil(sessao.academiaAtual.papel) : '/login'} /> }
function PaginaNaoEncontrada() {
  return <main className={styles.statePage}>
    <div className={styles.stateCard}>
      <strong>Esta página não foi encontrada.</strong>
      <Link to="/">Voltar ao site</Link>
      <Link to="/app">Abrir minha área</Link>
    </div>
  </main>
}
function Modulos() {
  const { pathname } = useLocation(); return <ModuleErrorBoundary key={pathname}>
    <Suspense fallback={<Carregando />}>
      <Outlet />
    </Suspense>
  </ModuleErrorBoundary>
}
export function AppRoutes() {
  return <Routes>
    <Route path="/convites/equipe" element={<Suspense fallback={<Carregando />}><AceitarConvitePage /></Suspense>} />
    <Route path="/" element={<HomePage />} />
    <Route path="/contato" element={<Suspense fallback={<Carregando />}>
      <ContactPage />
    </Suspense>} />
    <Route path="/login" element={<RotaDeLogin />} />
    <Route path="/alunos" element={<Navigate to="/app/alunos" replace />} />
    <Route path="/app" element={<RotaProtegida />}>
      <Route index element={<InicioApp />} />
      <Route element={<Modulos />}>
        <Route path="dashboard" element={<AcessoModulo modulo="dashboard">
          <DashboardPage />
        </AcessoModulo>} />
        <Route path="alunos" element={<AcessoModulo modulo="alunos">
          <AlunosPage />
        </AcessoModulo>} />
        <Route path="equipe" element={<AcessoModulo modulo="equipe">
          <EquipePage />
        </AcessoModulo>} />
        <Route path="equipe/:membroId" element={<AcessoModulo modulo="equipe"><EquipeDetalhesPage /></AcessoModulo>} />
        <Route path="planos" element={<AcessoModulo modulo="planos">
          <PlanosMatriculasPage />
        </AcessoModulo>} />
        <Route path="pagamentos" element={<AcessoModulo modulo="pagamentos">
          <PagamentosPage />
        </AcessoModulo>} />
        <Route path="treinos" element={<AcessoModulo modulo="treinos">
          <TreinosPage />
        </AcessoModulo>} />
        <Route path="avaliacoes" element={<AcessoModulo modulo="avaliacoes">
          <AvaliacoesPage />
        </AcessoModulo>} />
        <Route path="frequencia" element={<AcessoModulo modulo="frequencia">
          <FrequenciaPage />
        </AcessoModulo>} />
        <Route path="comunicacao" element={<AcessoModulo modulo="comunicacao">
          <ComunicacaoPage />
        </AcessoModulo>} />
        <Route path="acompanhamento" element={<AcessoModulo modulo="acompanhamento"><AcompanhamentoPage /></AcessoModulo>} />
        <Route path="retencao" element={<AcessoModulo modulo="retencao">
          <RetencaoPage />
        </AcessoModulo>} />
        <Route path="relatorios" element={<AcessoModulo modulo="relatorios">
          <RelatoriosPage />
        </AcessoModulo>} />
      </Route>
      <Route path="*" element={<PaginaNaoEncontrada />} />
    </Route>
    <Route path="*" element={<PaginaNaoEncontrada />} />
  </Routes>
}
