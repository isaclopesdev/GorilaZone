import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { normalizarErroApi } from '@/core/http/api-error'
import {
  obterSessaoAtual,
  realizarLogin,
  realizarLogout,
  restaurarSessao,
  type CredenciaisLogin,
} from '@/features/auth/services/auth.service'
import type { SessaoAtual } from '@/features/auth/types/auth.types'
import { EVENTO_SESSAO_EXPIRADA } from '@/core/http/api'

type AuthContextValue = {
  sessao: SessaoAtual | null
  estaAutenticado: boolean
  carregandoSessao: boolean
  erroInicializacao: string | null
  entrar: (credenciais: CredenciaisLogin) => Promise<void>
  sair: () => Promise<void>
  verificarSessao: () => Promise<void>
}



const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
)

type AuthProviderProps = {
  children: ReactNode
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [sessao, setSessao] = useState<SessaoAtual | null>(null)
  const [carregandoSessao, setCarregandoSessao] = useState(true)
  const [erroInicializacao, setErroInicializacao] = useState<
    string | null
  >(null)

  const verificarSessao = useCallback(async () => {
    setCarregandoSessao(true)

    try {
      const sessaoRestaurada = await restaurarSessao()

      setSessao(sessaoRestaurada)
      setErroInicializacao(null)
    } catch (error) {
      const erro = normalizarErroApi(error)

      setSessao(null)

      if (
        erro.statusCode === 401 ||
        erro.statusCode === 403
      ) {
        setErroInicializacao(null)
      } else {
        setErroInicializacao(erro.message)
      }
    } finally {
      setCarregandoSessao(false)
    }
  }, [])

  const entrar = useCallback(
    async (credenciais: CredenciaisLogin) => {
      await realizarLogin(credenciais)

      const sessaoAtual = await obterSessaoAtual()

      setSessao(sessaoAtual)
      setErroInicializacao(null)
    },
    [],
  )

  const sair = useCallback(async () => {
    try {
      await realizarLogout()
    } finally {
      setSessao(null)
    }
  }, [])

  useEffect(() => {
    void verificarSessao()
  }, [verificarSessao])

  useEffect(() => {
  const encerrarSessaoLocal = () => {
    setSessao(null)
  }

  window.addEventListener(
    EVENTO_SESSAO_EXPIRADA,
    encerrarSessaoLocal,
  )

  return () => {
    window.removeEventListener(
      EVENTO_SESSAO_EXPIRADA,
      encerrarSessaoLocal,
    )
  }
}, [])

  const valor = useMemo<AuthContextValue>(
    () => ({
      sessao,
      estaAutenticado: sessao !== null,
      carregandoSessao,
      erroInicializacao,
      entrar,
      sair,
      verificarSessao,
    }),
    [
      sessao,
      carregandoSessao,
      erroInicializacao,
      entrar,
      sair,
      verificarSessao,
    ],
  )

  return (
    <AuthContext.Provider value={valor}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth precisa ser utilizado dentro de AuthProvider.',
    )
  }

  return context
}