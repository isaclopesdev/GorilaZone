import type { ReactNode } from 'react'
import {
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'

import logoGorilaZone from '@/assets/logo_gorilazone.png'
import { AlunosPage } from '@/features/alunos/pages/alunos-page'
import { useAuth } from '@/features/auth/context/auth.context'
import { LoginPage } from '@/features/auth/pages/login-page'
import { DashboardPage } from '@/features/dashboard/pages/dashboard-page'
import { EquipePage } from '@/features/equipe/pages/equipe-page'
import { ContactPage } from '@/features/marketing/pages/contact-page'
import { HomePage } from '@/features/marketing/pages/home-page'
import { AdminLayout } from '@/layouts/admin-layout'

import styles from './app-routes.module.css'

function CarregandoSessao() {
  return (
    <main className={styles.statePage}>
      <div className={styles.stateCard}>
        <img
          src={logoGorilaZone}
          alt="GorilaZone"
        />

        <div className={styles.spinner} />

        <strong>
          Verificando sua sessão
        </strong>

        <span>
          Aguarde enquanto validamos seu acesso.
        </span>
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
        <img
          src={logoGorilaZone}
          alt="GorilaZone"
        />

        <strong>
          Não foi possível acessar o servidor
        </strong>

        <span>
          {erroInicializacao}
        </span>

        <button
          type="button"
          onClick={() =>
            void verificarSessao()
          }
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
        <img
          src={logoGorilaZone}
          alt="GorilaZone"
        />

        <strong>
          Portal exclusivo para a equipe da academia
        </strong>

        <span>
          Contas de aluno devem utilizar o aplicativo
          Mobile da GorilaZone.
        </span>

        <button
          type="button"
          onClick={() =>
            void encerrarSessao()
          }
        >
          Sair da conta
        </button>
      </div>
    </main>
  )
}

function RotaDeLogin() {
  const {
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

  if (estaAutenticado) {
    return (
      <Navigate
        to="/app/dashboard"
        replace
      />
    )
  }

  return <LoginPage />
}

function RotaProtegida({
  children,
}: {
  children: ReactNode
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

  if (
    !estaAutenticado ||
    !sessao
  ) {
    return (
      <Navigate
        to="/login"
        replace
      />
    )
  }

  if (
    sessao.academiaAtual.papel ===
    'ALUNO'
  ) {
    return <AcessoRestrito />
  }

  return children
}

function RotaEquipe() {
  const { sessao } = useAuth()

  if (!sessao) {
    return (
      <Navigate
        to="/login"
        replace
      />
    )
  }

  const papel =
    sessao.academiaAtual.papel

  if (
    papel !== 'PROPRIETARIO' &&
    papel !== 'ADMINISTRADOR'
  ) {
    return (
      <Navigate
        to="/app/dashboard"
        replace
      />
    )
  }

  return <EquipePage />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={<HomePage />}
      />

      <Route
        path="/contato"
        element={<ContactPage />}
      />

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
        <Route
          index
          element={
            <Navigate
              to="dashboard"
              replace
            />
          }
        />

        <Route
          path="dashboard"
          element={<DashboardPage />}
        />

        <Route
          path="alunos"
          element={<AlunosPage />}
        />

        <Route
          path="equipe"
          element={<RotaEquipe />}
        />
      </Route>

      <Route
        path="/alunos"
        element={
          <Navigate
            to="/app/alunos"
            replace
          />
        }
      />

      <Route
        path="*"
        element={
          <Navigate
            to="/"
            replace
          />
        }
      />
    </Routes>
  )
}