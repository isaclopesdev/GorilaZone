import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { EVENTO_SESSAO_EXPIRADA } from '@/core/http/api'
import { removerAccessToken } from '@/core/http/access-token'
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
  const operacao = useRef(0)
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
      const versao = ++operacao.current
      setCarregandoSessao(true)

      try {
        const sessaoRestaurada =
          await restaurarSessao()

        if (versao !== operacao.current) return
        setSessao(sessaoRestaurada)
        setErroInicializacao(null)
      } catch (error) {
        if (versao !== operacao.current) return
        setSessao(null)

        setErroInicializacao(
          obterMensagemErroInicializacao(
            error,
          ),
        )
      } finally {
        if (versao === operacao.current) setCarregandoSessao(false)
      }
    }, [])

  const entrar = useCallback(
    async (
      credenciais: CredenciaisLogin,
    ): Promise<void> => {
      const versao = ++operacao.current
      removerAccessToken()
      setSessao(null)
      await realizarLogin(credenciais)

      const sessaoAtual =
        await obterSessaoAtual()

      if (versao !== operacao.current) return
      setSessao(sessaoAtual)
      setErroInicializacao(null)
    },
    [],
  )

  const sair =
    useCallback(async (): Promise<void> => {
      operacao.current++
      removerAccessToken()
      setSessao(null)
      await realizarLogout()
    }, [])

  useEffect(() => {
    let ativo = true
    const versao = operacao.current

    restaurarSessao()
      .then((sessaoRestaurada) => {
        if (!ativo || versao !== operacao.current) {
          return
        }

        setSessao(sessaoRestaurada)
        setErroInicializacao(null)
      })
      .catch((error: unknown) => {
        if (!ativo || versao !== operacao.current) {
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
        if (ativo && versao === operacao.current) {
          setCarregandoSessao(false)
        }
      })

    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    const encerrarSessaoLocal = () => {
      operacao.current++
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
