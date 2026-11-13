let accessTokenAtual: string | null = null
let versaoSessao = 0
export function obterAccessToken(): string | null { return accessTokenAtual }
export function obterVersaoSessao(): number { return versaoSessao }
export function definirAccessToken(token: string): void { accessTokenAtual = token }
export function removerAccessToken(): void { accessTokenAtual = null; versaoSessao += 1 }
