export type RelatorioFinanceiro = {
  periodo: {
    inicio: string
    fimExclusivo: string
  }

  resumo: {
    pagamentosConfirmados: number
    receitaCentavos: number
    pagamentosEstornados: number
    valorEstornadoCentavos: number
    mensalidadesPendentes: number
    valorPendenteCentavos: number
  }

  porFormaPagamento: Array<{
    formaPagamento: string
    quantidade: number
    valorCentavos: number
  }>

  receitaPorDia: Array<{
    data: string
    quantidade: number
    valorCentavos: number
  }>

  pendencias: Array<{
    matriculaId: string

    aluno: {
      id: string
      matricula: string
      nome: string
      email: string
    }

    plano: {
      id: string
      nome: string
    }

    periodicidade: string
    valorCentavos: number
    vencimento: string
    diasEmAtraso: number
  }>
}

export type RelatorioFrequencia = {
  periodo: {
    inicio: string
    fimExclusivo: string
  }

  resumo: {
    totalPresencas: number
    alunosComPresenca: number
    alunosAtivos: number
    participacaoPercentual: number
    entradasQr: number
    entradasManuais: number
  }

  presencasPorDia: Array<{
    data: string
    quantidade: number
  }>

  alunosMaisFrequentes: Array<{
    id: string
    matricula: string
    nome: string
    email: string
    presencas: number
  }>
}