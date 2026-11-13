import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/context/auth.context'
import { chaveContextoSessao, criarCacheSessao, descartarCacheSessao } from './session-query-client'
function CacheDaSessao({ children }: {
  children: ReactNode
}) {
  const [client] = useState(criarCacheSessao)
  useEffect(() => () => descartarCacheSessao(client), [client])
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
export function SessionDataProvider({ children }: {
  children: ReactNode
}) {
  const { sessao } = useAuth()
  const scope = chaveContextoSessao(sessao?.usuario.id, sessao?.academiaAtual.id, sessao?.academiaAtual.papel)
  // A new identity remounts the entire query tree. keepPreviousData cannot cross academies.
  return <CacheDaSessao key={scope}>{children}</CacheDaSessao>
}
