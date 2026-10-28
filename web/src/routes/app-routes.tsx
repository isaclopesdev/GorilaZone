import type { ReactNode } from 'react'
import {
  Navigate,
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
import { PlanosMatriculasPage } from '@/features/planos-matriculas/pages/planos-matriculas-page'
import { AdminLayout } from '@/layouts/admin-layout'
import { PagamentosPage } from '@/features/pagamentos/pages/pagamentos-page'
import { TreinosPage } from '@/features/treinos/pages/treinos-page'
import { AvaliacoesPage } from '@/features/avaliacoes/pages/avaliacoes-page'
import { FrequenciaPage } from '@/features/frequencia/pages/frequencia-page'
import { ComunicacaoPage } from '@/features/comunicacao/pages/comunicacao-page'
import { RetencaoPage } from '@/features/retencao/pages/retencao-page'
import { RelatoriosPage } from '@/features/relatorios/pages/relatorios-page'
import { EquipePage } from '@/features/equipe/pages/equipe-page'

import styles from './app-routes.module.css'

function CarregandoSessao() {
  return (
    <main className={styles.statePage}>
      <div className={styles.stateCard}>
        <img
          src={logoGorilaZone}
          alt="GorilaZone"
        />

        <div
          className={styles.spinner}
        />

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
  const { sair } =
    useAuth()

  async function encerrarSessao(): Promise<void> {
    try {
      await sair()
    } catch {
      // A sessão local é removida pelo AuthContext.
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
  sessao,
  estaAutenticado,
  carregandoSessao,
  erroInicializacao,
} = useAuth()

  if (
    carregandoSessao
  ) {
    return (
      <CarregandoSessao />
    )
  }

  if (
    erroInicializacao
  ) {
    return (
      <ErroDeSessao />
    )
  }

  if (
  estaAutenticado
) {
  return (
    <Navigate
      to={
        sessao?.academiaAtual.papel ===
        'PROFESSOR'
          ? '/app/treinos'
          : '/app/dashboard'
      }
      replace
    />
  )
}

  return (
    <LoginPage />
  )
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

  if (
    carregandoSessao
  ) {
    return (
      <CarregandoSessao />
    )
  }

  if (
    erroInicializacao
  ) {
    return (
      <ErroDeSessao />
    )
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
    sessao.academiaAtual
      .papel ===
    'ALUNO'
  ) {
    return (
      <AcessoRestrito />
    )
  }

  return children
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <HomePage />
        }
      />

      <Route
        path="/contato"
        element={
          <ContactPage />
        }
      />

      <Route
        path="/login"
        element={
          <RotaDeLogin />
        }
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
          path="dashboard"
          element={
            <DashboardPage />
          }
        />

        <Route
          path="alunos"
          element={
            <AlunosPage />
          }
        />

        <Route
          path="equipe"
          element={
            <EquipePage />
          }
        />

        <Route
          path="planos"
          element={
            <PlanosMatriculasPage />
          }
        />

        <Route
          path="pagamentos"
          element={
            <PagamentosPage />
          }
        />

        <Route
          path="treinos"
          element={
            <TreinosPage />
          }
        />

        <Route
          path="avaliacoes"
          element={
            <AvaliacoesPage />
          }
        />

        <Route
          path="frequencia"
          element={
            <FrequenciaPage />
          }
        />

        <Route
          path="comunicacao"
          element={
            <ComunicacaoPage />
          }
        />

        <Route
          path="retencao"
          element={
            <RetencaoPage />
          }
        />

        <Route
          path="relatorios"
          element={
            <RelatoriosPage />
          }
        />
      </Route>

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