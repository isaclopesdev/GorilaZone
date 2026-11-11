import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { EVENTO_SESSAO_EXPIRADA } from '@/core/http/api'
import { queryClient } from '@/app/query-client'
import { normalizarErroApi } from '@/core/http/api-error'
import {
  obterSessaoAtual,
  realizarLogin,
  realizarLogout,
  restaurarSessao,
  type CredenciaisLogin,
} from '@/features/auth/services/auth.service'
import type { SessaoAtual } from '@/features/auth/types/auth.types'

import {
  AuthContext,
  type AuthContextValue,
} from './auth.context'

type AuthProviderProps = {
  children: ReactNode
}

function obterMensagemErroInicializacao(
  error: unknown,
): string | null {
  const erro = normalizarErroApi(error)

  if (
    erro.statusCode === 401 ||
    erro.statusCode === 403
  ) {
    return null
  }

  return erro.message
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [sessao, setSessao] =
    useState<SessaoAtual | null>(null)

  const [
    carregandoSessao,
    setCarregandoSessao,
  ] = useState(true)

  const [
    erroInicializacao,
    setErroInicializacao,
  ] = useState<string | null>(null)

  const verificarSessao =
    useCallback(async (): Promise<void> => {
      setCarregandoSessao(true)

      try {
        const sessaoRestaurada =
          await restaurarSessao()

        setSessao(sessaoRestaurada)
        setErroInicializacao(null)
      } catch (error) {
        setSessao(null)

        setErroInicializacao(
          obterMensagemErroInicializacao(
            error,
          ),
        )
      } finally {
        setCarregandoSessao(false)
      }
    }, [])

  const entrar = useCallback(
    async (
      credenciais: CredenciaisLogin,
    ): Promise<void> => {
      await realizarLogin(credenciais)
      await queryClient.cancelQueries()
      queryClient.clear()

      const sessaoAtual =
        await obterSessaoAtual()

      setSessao(sessaoAtual)
      setErroInicializacao(null)
    },
    [],
  )

  const sair =
    useCallback(async (): Promise<void> => {
      await queryClient.cancelQueries()
      queryClient.clear()
      setSessao(null)
      await realizarLogout()
    }, [])

  useEffect(() => {
    let ativo = true

    restaurarSessao()
      .then((sessaoRestaurada) => {
        if (!ativo) {
          return
        }

        setSessao(sessaoRestaurada)
        setErroInicializacao(null)
      })
      .catch((error: unknown) => {
        if (!ativo) {
          return
        }

        setSessao(null)

        setErroInicializacao(
          obterMensagemErroInicializacao(
            error,
          ),
        )
      })
      .finally(() => {
        if (ativo) {
          setCarregandoSessao(false)
        }
      })

    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    const encerrarSessaoLocal = () => {
      void queryClient.cancelQueries().then(() => queryClient.clear())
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

  const valor =
    useMemo<AuthContextValue>(
      () => ({
        sessao,
        estaAutenticado:
          sessao !== null,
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
    <AuthContext.Provider
      value={valor}
    >
      {children}
    </AuthContext.Provider>
  )
}
