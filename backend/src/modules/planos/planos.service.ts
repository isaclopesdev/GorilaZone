import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'

import type {
  AtualizarPlanoInput,
  AtualizarStatusPlanoInput,
  CriarPlanoInput,
  ListarPlanosQuery,
} from './planos.schema.js'

const planoSelect = {
  id: true,
  nome: true,
  descricao: true,
  valorCentavos: true,
  periodicidade: true,
  status: true,
  criadoEm: true,
  atualizadoEm: true,
  desativadoEm: true,
} as const

function possuiCodigoPrisma(
  erro: unknown,
  codigo: string,
): boolean {
  if (
    typeof erro !== 'object' ||
    erro === null ||
    !('code' in erro)
  ) {
    return false
  }

  return (
    erro as {
      code?: unknown
    }
  ).code === codigo
}

async function verificarNomeDisponivel(
  academiaId: string,
  nome: string,
  planoIgnoradoId?: string,
): Promise<void> {
  const planoExistente =
    await prisma.plano.findFirst({
      where: {
        academiaId,

        nome: {
          equals: nome,
          mode: 'insensitive',
        },

        ...(planoIgnoradoId
          ? {
              id: {
                not: planoIgnoradoId,
              },
            }
          : {}),
      },

      select: {
        id: true,
      },
    })

  if (planoExistente) {
    throw new AppError(
      'Já existe um plano com este nome na academia.',
      409,
      'PLANO_NOME_JA_CADASTRADO',
    )
  }
}

export async function criarPlano(
  academiaId: string,
  dados: CriarPlanoInput,
) {
  await verificarNomeDisponivel(
    academiaId,
    dados.nome,
  )

  try {
    return await prisma.plano.create({
      data: {
        academiaId,
        nome: dados.nome,
        descricao:
          dados.descricao ?? null,
        valorCentavos:
          dados.valorCentavos,
        periodicidade:
          dados.periodicidade,
        status: 'ATIVO',
      },

      select: planoSelect,
    })
  } catch (erro) {
    if (
      possuiCodigoPrisma(
        erro,
        'P2002',
      )
    ) {
      throw new AppError(
        'Já existe um plano com estes dados.',
        409,
        'PLANO_DUPLICADO',
      )
    }

    throw erro
  }
}

export async function listarPlanos(
  academiaId: string,
  filtros: ListarPlanosQuery,
) {
  const deslocamento =
    (filtros.pagina - 1) *
    filtros.limite

  const where = {
    academiaId,

    ...(filtros.status
      ? {
          status: filtros.status,
        }
      : {}),

    ...(filtros.periodicidade
      ? {
          periodicidade:
            filtros.periodicidade,
        }
      : {}),

    ...(filtros.busca
      ? {
          OR: [
            {
              nome: {
                contains:
                  filtros.busca,
                mode:
                  'insensitive' as const,
              },
            },
            {
              descricao: {
                contains:
                  filtros.busca,
                mode:
                  'insensitive' as const,
              },
            },
          ],
        }
      : {}),
  }

  const [total, planos] =
    await prisma.$transaction([
      prisma.plano.count({
        where,
      }),

      prisma.plano.findMany({
        where,

        skip: deslocamento,
        take: filtros.limite,

        orderBy: [
          {
            criadoEm: 'desc',
          },
          {
            id: 'desc',
          },
        ],

        select: planoSelect,
      }),
    ])

  return {
    planos,

    paginacao: {
      pagina: filtros.pagina,
      limite: filtros.limite,
      total,
      totalPaginas:
        Math.ceil(
          total /
            filtros.limite,
        ),
    },
  }
}

export async function buscarPlanoPorId(
  academiaId: string,
  planoId: string,
) {
  const plano =
    await prisma.plano.findFirst({
      where: {
        id: planoId,
        academiaId,
      },

      select: planoSelect,
    })

  if (!plano) {
    throw new AppError(
      'Plano não encontrado.',
      404,
      'PLANO_NAO_ENCONTRADO',
    )
  }

  return plano
}

export async function atualizarPlano(
  academiaId: string,
  planoId: string,
  dados: AtualizarPlanoInput,
) {
  await buscarPlanoPorId(
    academiaId,
    planoId,
  )

  if (dados.nome !== undefined) {
    await verificarNomeDisponivel(
      academiaId,
      dados.nome,
      planoId,
    )
  }

  try {
    return await prisma.plano.update({
      where: {
        id: planoId,
        academiaId,
      },

      data: {
        ...(dados.nome !== undefined
          ? {
              nome: dados.nome,
            }
          : {}),

        ...(dados.descricao !==
        undefined
          ? {
              descricao:
                dados.descricao ??
                null,
            }
          : {}),

        ...(dados.valorCentavos !==
        undefined
          ? {
              valorCentavos:
                dados.valorCentavos,
            }
          : {}),

        ...(dados.periodicidade !==
        undefined
          ? {
              periodicidade:
                dados.periodicidade,
            }
          : {}),
      },

      select: planoSelect,
    })
  } catch (erro) {
    if (
      possuiCodigoPrisma(
        erro,
        'P2025',
      )
    ) {
      throw new AppError(
        'Plano não encontrado.',
        404,
        'PLANO_NAO_ENCONTRADO',
      )
    }

    if (
      possuiCodigoPrisma(
        erro,
        'P2002',
      )
    ) {
      throw new AppError(
        'Já existe um plano com este nome.',
        409,
        'PLANO_NOME_JA_CADASTRADO',
      )
    }

    throw erro
  }
}

export async function atualizarStatusPlano(
  academiaId: string,
  planoId: string,
  dados: AtualizarStatusPlanoInput,
) {
  const plano =
    await buscarPlanoPorId(
      academiaId,
      planoId,
    )

  if (
    plano.status === dados.status
  ) {
    return plano
  }

  try {
    return await prisma.plano.update({
      where: {
        id: planoId,
        academiaId,
      },

      data: {
        status: dados.status,

        desativadoEm:
          dados.status ===
          'INATIVO'
            ? plano.desativadoEm ??
              new Date()
            : null,
      },

      select: planoSelect,
    })
  } catch (erro) {
    if (
      possuiCodigoPrisma(
        erro,
        'P2025',
      )
    ) {
      throw new AppError(
        'Plano não encontrado.',
        404,
        'PLANO_NAO_ENCONTRADO',
      )
    }

    throw erro
  }
}