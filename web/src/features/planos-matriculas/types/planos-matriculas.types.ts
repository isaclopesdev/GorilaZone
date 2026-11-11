export type PeriodicidadePlano =
  | 'MENSAL'
  | 'TRIMESTRAL'
  | 'SEMESTRAL'
  | 'ANUAL'

export type StatusPlano =
  | 'ATIVO'
  | 'INATIVO'

export type Plano = {
  id: string
  nome: string
  descricao: string | null
  valorCentavos: number
  periodicidade: PeriodicidadePlano
  status: StatusPlano
  criadoEm: string
  atualizadoEm: string
  desativadoEm: string | null
}

export type Paginacao = {
  pagina: number
  limite: number
  total: number
  totalPaginas: number
}

export type DadosListagemPlanos = {
  planos: Plano[]
  paginacao: Paginacao
}

export type ListarPlanosFiltros = {
  pagina?: number
  limite?: number
  busca?: string
  status?: StatusPlano
  periodicidade?: PeriodicidadePlano
}

export type CriarPlanoDados = {
  nome: string
  descricao?: string
  valorCentavos: number
  periodicidade: PeriodicidadePlano
}

export type AtualizarPlanoDados = {
  nome?: string
  descricao?: string | null
  valorCentavos?: number
  periodicidade?: PeriodicidadePlano
}

export type StatusMatricula =
  | 'ATIVA'
  | 'TRANCADA'
  | 'CANCELADA'
  | 'ENCERRADA'

export type Matricula = {
  id: string
  status: StatusMatricula
  valorCentavos: number
  periodicidade: PeriodicidadePlano
  inicioEm: string
  proximaCobrancaEm: string
  observacoes: string | null
  trancadaEm: string | null
  canceladaEm: string | null
  encerradaEm: string | null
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

  plano: {
    id: string
    nome: string
    descricao: string | null
    valorCentavos: number
    periodicidade: PeriodicidadePlano
    status: StatusPlano
  }

  criadaPorMembro: {
    id: string
    papel: string

    usuario: {
      id: string
      nome: string
    }
  }
}

export type DadosListagemMatriculas = {
  matriculas: Matricula[]
  paginacao: Paginacao
}

export type ListarMatriculasFiltros = {
  pagina?: number
  limite?: number
  busca?: string
  status?: StatusMatricula
  planoId?: string
  alunoId?: string
}

export type CriarMatriculaDados = {
  alunoId: string
  planoId: string
  inicioEm?: string
  observacoes?: string
}