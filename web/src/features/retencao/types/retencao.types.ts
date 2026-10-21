export type NivelRisco =
  | 'BAIXO'
  | 'MEDIO'
  | 'ALTO'

export type AlunoRisco = {
  aluno: {
    id: string
    matricula: string
    nome: string
    email: string
    matriculadoEm: string
  }

  score: number
  nivel: NivelRisco
  ultimoCheckinEm: string | null
  diasSemFrequencia: number | null
  frequenciasUltimos30Dias: number
  treinosConcluidosUltimos30Dias: number
  motivos: string[]
}

export type RelatorioRisco = {
  metodologia: {
    tipo: string
    escala: string

    classificacao: {
      baixo: string
      medio: string
      alto: string
    }

    fatores: string[]
  }

  resumo: {
    baixo: number
    medio: number
    alto: number
    total: number
    emAtencao: number
  }

  alunos: AlunoRisco[]

  paginacao: {
    pagina: number
    limite: number
    total: number
    totalPaginas: number
  }
}