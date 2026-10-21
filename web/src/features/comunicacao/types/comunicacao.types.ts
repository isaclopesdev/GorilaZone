export type TipoNotificacao =
  | 'GERAL'
  | 'TREINO'
  | 'PAGAMENTO'
  | 'MATRICULA'
  | 'FREQUENCIA'
  | 'AVALIACAO'
  | 'SISTEMA'

export type Notificacao = {
  id: string
  tipo: TipoNotificacao
  titulo: string
  mensagem: string
  criadoEm: string
  atualizadoEm: string

  criadaPorMembro: {
    id: string
    papel: string

    usuario: {
      id: string
      nome: string
    }
  }

  _count: {
    destinatarios: number
  }
}

export type DadosNotificacoes = {
  notificacoes: Notificacao[]

  paginacao: {
    pagina: number
    limite: number
    total: number
    totalPaginas: number
  }
}

export type CriarNotificacaoDados = {
  tipo: TipoNotificacao
  titulo: string
  mensagem: string
  todosAlunos: boolean
  alunoIds: string[]
}