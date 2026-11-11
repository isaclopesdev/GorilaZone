export type DetalheErro = {
  campo?: string
  mensagem: string
  opcaoAcademia?: { slug: string; nome: string }
}

export class AppError extends Error {
  readonly statusCode: number
  readonly code: string
  readonly details?: DetalheErro[]

  constructor(
    message: string,
    statusCode = 400,
    code = 'BAD_REQUEST',
    details?: DetalheErro[],
  ) {
    super(message)

    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }
}