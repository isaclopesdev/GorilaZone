export type DiaSemana =
  | 'SEGUNDA'
  | 'TERCA'
  | 'QUARTA'
  | 'QUINTA'
  | 'SEXTA'
  | 'SABADO'
  | 'DOMINGO'

export type StatusTreino =
  | 'ATIVO'
  | 'INATIVO'

export type ExercicioTreino = {
  id: string
  ordem: number
  nome: string
  grupoMuscular: string | null
  series: number
  repeticoes: string
  cargaKg: number | null
  descansoSegundos: number | null
  observacoes: string | null
}

export type Treino = {
  id: string
  nome: string
  objetivo: string | null
  descricao: string | null
  diasSemana: DiaSemana[]
  inicioEm: string | null
  fimEm: string | null
  status: StatusTreino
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

  criadoPorMembro: {
    id: string
    papel: string

    usuario: {
      id: string
      nome: string
    }
  }

  exercicios: ExercicioTreino[]
}

export type PaginacaoTreinos = {
  pagina: number
  limite: number
  total: number
  totalPaginas: number
}

export type DadosListagemTreinos = {
  treinos: Treino[]
  paginacao: PaginacaoTreinos
}

export type ListarTreinosFiltros = {
  pagina?: number
  limite?: number
  busca?: string
  alunoId?: string
  status?: StatusTreino
}

export type ExercicioTreinoDados = {
  nome: string
  grupoMuscular?: string
  series: number
  repeticoes: string
  cargaKg?: number
  descansoSegundos?: number
  observacoes?: string
}

export type CriarTreinoDados = {
  alunoId: string
  nome: string
  objetivo?: string
  descricao?: string
  diasSemana: DiaSemana[]
  inicioEm?: string
  fimEm?: string
  exercicios: ExercicioTreinoDados[]
}

export type AtualizarTreinoDados = {
  nome?: string
  objetivo?: string
  descricao?: string
  diasSemana?: DiaSemana[]
  inicioEm?: string
  fimEm?: string
  exercicios?: ExercicioTreinoDados[]
}