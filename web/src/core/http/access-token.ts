let accessTokenAtual: string | null = null

export function obterAccessToken(): string | null {
  return accessTokenAtual
}

export function definirAccessToken(accessToken: string): void {
  accessTokenAtual = accessToken
}

export function removerAccessToken(): void {
  accessTokenAtual = null
}