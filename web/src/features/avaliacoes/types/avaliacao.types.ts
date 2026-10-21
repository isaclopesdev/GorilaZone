export type AvaliacaoFisica = {
  id: string
  pesoKg: number | null
  alturaCm: number | null
  imc: number | null
  gorduraPercentual: number | null
  massaMuscularKg: number | null
  cinturaCm: number | null
  quadrilCm: number | null
  peitoralCm: number | null
  bracoDireitoCm: number | null
  bracoEsquerdoCm: number | null
  coxaDireitaCm: number | null
  coxaEsquerdaCm: number | null
  panturrilhaDireitaCm: number | null
  panturrilhaEsquerdaCm: number | null
  observacoes: string | null
  avaliadoEm: string
  criadoEm: string
  atualizadoEm: string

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

  avaliadoPorMembro: {
    id: string
    papel: string

    usuario: {
      id: string
      nome: string
    }
  }
}

export type DadosListagemAvaliacoes = {
  avaliacoes: AvaliacaoFisica[]

  paginacao: {
    pagina: number
    limite: number
    total: number
    totalPaginas: number
  }
}

export type ListarAvaliacoesFiltros = {
  pagina?: number
  limite?: number
  busca?: string
  alunoId?: string
  dataInicio?: string
  dataFim?: string
}

export type DadosAvaliacao = {
  alunoId?: string
  avaliadoEm?: string
  pesoKg?: number
  alturaCm?: number
  gorduraPercentual?: number
  massaMuscularKg?: number
  cinturaCm?: number
  quadrilCm?: number
  peitoralCm?: number
  bracoDireitoCm?: number
  bracoEsquerdoCm?: number
  coxaDireitaCm?: number
  coxaEsquerdaCm?: number
  panturrilhaDireitaCm?: number
  panturrilhaEsquerdaCm?: number
  observacoes?: string
}