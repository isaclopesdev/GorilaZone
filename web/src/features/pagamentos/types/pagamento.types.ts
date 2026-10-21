import type {
  Matricula,
  Paginacao,
} from '@/features/planos-matriculas/types/planos-matriculas.types'

export type StatusPagamento =
  | 'CONFIRMADO'
  | 'ESTORNADO'

export type FormaPagamento =
  | 'DINHEIRO'
  | 'PIX'
  | 'CARTAO_DEBITO'
  | 'CARTAO_CREDITO'
  | 'TRANSFERENCIA'
  | 'BOLETO'
  | 'OUTRO'

export type Pagamento = {
  id: string
  valorCentavos: number
  formaPagamento: FormaPagamento
  status: StatusPagamento
  competenciaEm: string | null
  pagoEm: string
  referencia: string | null
  observacoes: string | null
  estornadoEm: string | null
  motivoEstorno: string | null
  criadoEm: string
  atualizadoEm: string

  matricula: Pick<
    Matricula,
    | 'id'
    | 'status'
    | 'valorCentavos'
    | 'periodicidade'
    | 'inicioEm'
    | 'aluno'
    | 'plano'
  >

  registradoPorMembro: {
    id: string
    papel: string

    usuario: {
      id: string
      nome: string
    }
  }

  estornadoPorMembro: {
    id: string
    papel: string

    usuario: {
      id: string
      nome: string
    }
  } | null
}

export type DadosListagemPagamentos = {
  pagamentos: Pagamento[]
  paginacao: Paginacao
}

export type ListarPagamentosFiltros = {
  pagina?: number
  limite?: number
  busca?: string
  status?: StatusPagamento
  formaPagamento?: FormaPagamento
  dataInicio?: string
  dataFim?: string
}

export type CriarPagamentoDados = {
  matriculaId: string
  valorCentavos?: number
  formaPagamento: FormaPagamento
  pagoEm?: string
  competencia?: string
  referencia?: string
  observacoes?: string
}