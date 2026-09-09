export type ContextoAutenticacao = {
  usuarioId: string
  sessaoId: string
  academiaId: string
  membroId: string
  papel: string
}

declare module 'express-serve-static-core' {
  interface Request {
    autenticacao?: ContextoAutenticacao
  }
}