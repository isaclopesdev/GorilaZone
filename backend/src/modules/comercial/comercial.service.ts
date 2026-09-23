import { prisma } from '../../lib/prisma.js'

import type { CriarLeadComercialInput } from './comercial.schema.js'

export async function criarLeadComercial(
  dados: CriarLeadComercialInput,
) {
  const lead = await prisma.leadComercial.create({
    data: {
      nomeResponsavel: dados.nomeResponsavel,
      email: dados.email,
      telefone: dados.telefone,
      nomeAcademia: dados.nomeAcademia,
      quantidadeAlunos: dados.quantidadeAlunos,
      cidade: dados.cidade,
      estado: dados.estado,
      mensagem: dados.mensagem,
      consentimentoContatoEm: new Date(),
    },
    select: {
      id: true,
      status: true,
      criadoEm: true,
    },
  })

  return lead
}