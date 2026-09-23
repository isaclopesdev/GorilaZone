import { api } from '@/core/http/api'

import type { FormularioContatoComercial } from '../schemas/contato.schema'

export type ConfirmacaoSolicitacaoComercial = {
  protocolo: string
  status: string
  enviadoEm: string
}

type RespostaSolicitacaoComercial = {
  message: string
  data: ConfirmacaoSolicitacaoComercial
}

export async function enviarSolicitacaoComercial(
  formulario: FormularioContatoComercial,
): Promise<RespostaSolicitacaoComercial> {
  const quantidadeAlunos = formulario.quantidadeAlunos.trim()
  const cidade = formulario.cidade.trim()
  const estado = formulario.estado.trim()
  const mensagem = formulario.mensagem.trim()

  const response = await api.post<RespostaSolicitacaoComercial>(
    '/public/leads',
    {
      nomeResponsavel: formulario.nomeResponsavel.trim(),
      email: formulario.email.trim().toLowerCase(),
      telefone: formulario.telefone.trim(),
      nomeAcademia: formulario.nomeAcademia.trim(),

      quantidadeAlunos:
        quantidadeAlunos === ''
          ? undefined
          : Number(quantidadeAlunos),

      cidade: cidade === '' ? undefined : cidade,

      estado:
        estado === ''
          ? undefined
          : estado.toUpperCase(),

      mensagem: mensagem === '' ? undefined : mensagem,

      consentimentoContato: formulario.consentimentoContato,
    },
  )

  return response.data
}