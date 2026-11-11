import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import {
  Navigate,
  useLocation,
  Route,
  Routes,
} from 'react-router-dom'

import logoGorilaZone from '@/assets/logo_gorilazone.png'
import { useAuth } from '@/features/auth/context/auth.context'
import { AlunosPage } from '@/features/alunos/pages/alunos-page'
import { LoginPage } from '@/features/auth/pages/login-page'
import { DashboardPage } from '@/features/dashboard/pages/dashboard-page'
import { ContactPage } from '@/features/marketing/pages/contact-page'
import { HomePage } from '@/features/marketing/pages/home-page'
import { AdminLayout } from '@/layouts/admin-layout'

import styles from './app-routes.module.css'

const EquipePage = lazy(() => import('@/features/equipe/pages/equipe-page').then(m => ({ default: m.EquipePage })))
const EquipeDetalhesPage = lazy(() => import('@/features/equipe/pages/equipe-detalhes-page').then(m => ({ default: m.EquipeDetalhesPage })))
const AceitarConvitePage = lazy(() => import('@/features/equipe/pages/aceitar-convite-page').then(m => ({ default: m.AceitarConvitePage })))
const TreinosPage = lazy(() => import('@/features/treinos/pages/treinos-page').then(m => ({ default: m.TreinosPage })))
const PlanosMatriculasPage = lazy(() => import('@/features/planos-matriculas/pages/planos-matriculas-page').then(m => ({ default: m.PlanosMatriculasPage })))
const PagamentosPage = lazy(() => import('@/features/pagamentos/pages/pagamentos-page').then(m => ({ default: m.PagamentosPage })))
const FrequenciaPage = lazy(() => import('@/features/frequencia/pages/frequencia-page').then(m => ({ default: m.FrequenciaPage })))
const ComunicacaoPage = lazy(() => import('@/features/comunicacao/pages/comunicacao-page').then(m => ({ default: m.ComunicacaoPage })))
const AvaliacoesPage = lazy(() => import('@/features/avaliacoes/pages/avaliacoes-page').then(m => ({ default: m.AvaliacoesPage })))

function CarregandoSessao() {
  return (
    <main className={styles.statePage}>
      <div className={styles.stateCard}>
        <img src={logoGorilaZone} alt="GorilaZone" />
        <div className={styles.spinner} />
        <strong>Verificando sua sessão</strong>
        <span>Aguarde enquanto validamos seu acesso.</span>
      </div>
    </main>
  )
}

function ErroDeSessao() {
  const {
    erroInicializacao,
    verificarSessao,
  } = useAuth()

  return (
    <main className={styles.statePage}>
      <div className={styles.stateCard}>
        <img src={logoGorilaZone} alt="GorilaZone" />

        <strong>Não foi possível acessar o servidor</strong>

        <span>{erroInicializacao}</span>

        <button
          type="button"
          onClick={() => void verificarSessao()}
        >
          Tentar novamente
        </button>
      </div>
    </main>
  )
}

function AcessoRestrito() {
  const { sair } = useAuth()

  async function encerrarSessao(): Promise<void> {
    try {
      await sair()
    } catch {
      // O AuthContext remove a sessão local mesmo se a API falhar.
    }
  }

  return (
    <main className={styles.statePage}>
      <div className={styles.stateCard}>
        <img src={logoGorilaZone} alt="GorilaZone" />

        <strong>Portal exclusivo para a equipe da academia</strong>

        <span>
          Contas de aluno devem utilizar o aplicativo Mobile da
          GorilaZone.
        </span>

        <button
          type="button"
          onClick={() => void encerrarSessao()}
        >
          Sair da conta
        </button>
      </div>
    </main>
  )
}

function RotaDeLogin() {
  const location = useLocation()
  const {
    sessao,
    estaAutenticado,
    carregandoSessao,
    erroInicializacao,
  } = useAuth()

  if (carregandoSessao) {
    return <CarregandoSessao />
  }

  if (erroInicializacao) {
    return <ErroDeSessao />
  }

  if (estaAutenticado && !location.state?.aceiteConvite) {
    return <Navigate to={sessao?.academiaAtual.papel === 'PROFESSOR' ? '/app/treinos' : '/app/dashboard'} replace />
  }

  return <LoginPage />
}

function RotaProtegida({
  children,
  papeisPermitidos,
}: {
  children: ReactNode
  papeisPermitidos?: Array<'PROPRIETARIO' | 'ADMINISTRADOR' | 'RECEPCIONISTA' | 'PROFESSOR'>
}) {
  const {
    sessao,
    estaAutenticado,
    carregandoSessao,
    erroInicializacao,
  } = useAuth()

  if (carregandoSessao) {
    return <CarregandoSessao />
  }

  if (erroInicializacao) {
    return <ErroDeSessao />
  }

  if (!estaAutenticado || !sessao) {
    return <Navigate to="/login" replace />
  }

  if (sessao.academiaAtual.papel === 'ALUNO') {
    return <AcessoRestrito />
  }

  if (papeisPermitidos && !papeisPermitidos.includes(sessao.academiaAtual.papel as (typeof papeisPermitidos)[number])) {
    return <Navigate to={sessao.academiaAtual.papel === 'PROFESSOR' ? '/app/treinos' : '/app/dashboard'} replace />
  }

  return children
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/convites/equipe" element={<Suspense fallback={<CarregandoSessao />}><AceitarConvitePage /></Suspense>} />
      <Route path="/" element={<HomePage />} />
      <Route path="/contato" element={<ContactPage />} />

      <Route
        path="/login"
        element={<RotaDeLogin />}
      />

      <Route
        path="/app"
        element={
          <RotaProtegida>
            <AdminLayout />
          </RotaProtegida>
        }
      >
        <Route index element={<InicioApp />} />
        <Route
  path="dashboard"
  element={<RotaProtegida papeisPermitidos={['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA']}><DashboardPage /></RotaProtegida>}
/>

<Route
  path="alunos"
          element={
            <RotaProtegida papeisPermitidos={['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA']}>
              <AlunosPage />
            </RotaProtegida>
          }
/>
<Route path="equipe" element={<RotaProtegida papeisPermitidos={['PROPRIETARIO', 'ADMINISTRADOR']}><Suspense fallback={<CarregandoSessao />}><EquipePage /></Suspense></RotaProtegida>} />
<Route path="equipe/:membroId" element={<RotaProtegida papeisPermitidos={['PROPRIETARIO', 'ADMINISTRADOR']}><Suspense fallback={<CarregandoSessao />}><EquipeDetalhesPage /></Suspense></RotaProtegida>} />
<Route path="treinos" element={<RotaProtegida papeisPermitidos={['PROPRIETARIO', 'ADMINISTRADOR', 'PROFESSOR']}><Suspense fallback={<CarregandoSessao />}><TreinosPage /></Suspense></RotaProtegida>} />
<Route path="planos" element={<RotaProtegida papeisPermitidos={['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA']}><Suspense fallback={<CarregandoSessao />}><PlanosMatriculasPage /></Suspense></RotaProtegida>} />
<Route path="pagamentos" element={<RotaProtegida papeisPermitidos={['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA']}><Suspense fallback={<CarregandoSessao />}><PagamentosPage /></Suspense></RotaProtegida>} />
<Route path="frequencia" element={<RotaProtegida papeisPermitidos={['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA']}><Suspense fallback={<CarregandoSessao />}><FrequenciaPage /></Suspense></RotaProtegida>} />
<Route path="comunicacao" element={<RotaProtegida papeisPermitidos={['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA', 'PROFESSOR']}><Suspense fallback={<CarregandoSessao />}><ComunicacaoPage /></Suspense></RotaProtegida>} />
<Route path="avaliacoes" element={<RotaProtegida papeisPermitidos={['PROPRIETARIO', 'ADMINISTRADOR', 'PROFESSOR']}><Suspense fallback={<CarregandoSessao />}><AvaliacoesPage /></Suspense></RotaProtegida>} />
</Route>

      <Route
        path="/alunos"
        element={<Navigate to="/app/alunos" replace />}
      />

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  )
}

function InicioApp() {
  const { sessao } = useAuth()
  return <Navigate to={sessao?.academiaAtual.papel === 'PROFESSOR' ? '/app/treinos' : '/app/dashboard'} replace />
}
