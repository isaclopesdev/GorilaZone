export type NivelRisco =
  | 'BAIXO'
  | 'MEDIO'
  | 'ALTO'

export type AlunoRiscoDashboard = {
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

export type ResumoDashboard = {
  academia: {
    id: string
    nome: string
  }

  indicadores: {
    alunosAtivos: number
    presencasHoje: number
    mensalidadesPendentes: number
    alunosEmAtencao: number
  }

  financeiro: {
    receitaMesCentavos: number
  }

  operacao: {
    matriculasAtivas: number
    planosAtivos: number
    treinosConcluidosMes: number
    avaliacoesMes: number
  }

  riscoAbandono: {
    alto: number
    medio: number
    totalEmAtencao: number
    maioresRiscos: AlunoRiscoDashboard[]
  }

  atualizadoEm: string
}

export type DadosResumoDashboard = {
  resumo: ResumoDashboard
}