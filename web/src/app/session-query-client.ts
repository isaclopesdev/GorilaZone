import { QueryClient } from '@tanstack/react-query'
export function criarCacheSessao(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: 1, staleTime: 30000, refetchOnWindowFocus: false },
      mutations: { retry: 0 },
    }
  })
}
export function chaveContextoSessao(usuarioId?: string, academiaId?: string, papel?: string): string {
  return JSON.stringify([usuarioId ?? null, academiaId ?? null, papel ?? null])
}
export function descartarCacheSessao(client: QueryClient): void {
  // Cancel before clear: observers and late responses belong only to the old client.
  void client.cancelQueries().catch(() => undefined)
  client.clear()
}
