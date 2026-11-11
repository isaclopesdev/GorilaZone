export type TipoFrequencia =
  | 'QR'
  | 'MANUAL'

export type Frequencia = {
  id: string
  tipo: TipoFrequencia
  entradaEm: string
  observacoes: string | null
  criadoEm: string

  aluno: {
    id: string
    matricula: string
    status: string

    membro: {
      id: string

      usuario: {
        id: string
        nome: string
        email: string
      }
    }
  }

  registradoPorMembro: {
    id: string
    papel: string

    usuario: {
      id: string
      nome: string
    }
  }
}

export type DadosListagemFrequencias = {
  frequencias: Frequencia[]

  paginacao: {
    pagina: number
    limite: number
    total: number
    totalPaginas: number
  }
}

export type ListarFrequenciasFiltros = {
  pagina?: number
  limite?: number
  busca?: string
  tipo?: TipoFrequencia
  dataInicio?: string
  dataFim?: string
}