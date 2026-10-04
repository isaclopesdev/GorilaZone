import {
  createContext,
  useContext,
} from 'react'

import type { CredenciaisLogin } from '@/features/auth/services/auth.service'
import type { SessaoAtual } from '@/features/auth/types/auth.types'

export type AuthContextValue = {
  sessao: SessaoAtual | null
  estaAutenticado: boolean
  carregandoSessao: boolean
  erroInicializacao: string | null
  entrar: (
    credenciais: CredenciaisLogin,
  ) => Promise<void>
  sair: () => Promise<void>
  verificarSessao: () => Promise<void>
}

export const AuthContext =
  createContext<AuthContextValue | undefined>(
    undefined,
  )

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth precisa ser utilizado dentro de AuthProvider.',
    )
  }

  return context
}