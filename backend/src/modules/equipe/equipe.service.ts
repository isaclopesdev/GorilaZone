import { prisma } from '../../lib/prisma.js'

import type {
  ListarEquipeQuery,
} from './equipe.schema.js'

const membroEquipeListagemSelect = {
  id: true,
  papel: true,
  status: true,
  entrouEm: true,
  criadoEm: true,
  atualizadoEm: true,
  desativadoEm: true,

  usuario: {
    select: {
      id: true,
      nome: true,
      email: true,
      status: true,
      emailVerificadoEm: true,
      ultimoLoginEm: true,
    },
  },

  perfilProfessor: {
    select: {
      id: true,
      cref: true,
      especialidades: true,
      observacoes: true,
      criadoEm: true,
      atualizadoEm: true,
    },
  },
} as const

export async function listarEquipe(
  academiaId: string,
  filtros: ListarEquipeQuery,
) {
  const deslocamento =
    (filtros.pagina - 1) * filtros.limite

  const where = {
    academiaId,

    ...(filtros.papel
      ? {
          papel: filtros.papel,
        }
      : {
          papel: {
            not: 'ALUNO' as const,
          },
        }),

    ...(filtros.status
      ? {
          status: filtros.status,
        }
      : {}),

    ...(filtros.busca
      ? {
          OR: [
            {
              usuario: {
                nome: {
                  contains: filtros.busca,
                  mode: 'insensitive' as const,
                },
              },
            },

            {
              usuario: {
                email: {
                  contains: filtros.busca,
                  mode: 'insensitive' as const,
                },
              },
            },

            {
              perfilProfessor: {
                is: {
                  cref: {
                    contains: filtros.busca,
                    mode: 'insensitive' as const,
                  },
                },
              },
            },
          ],
        }
      : {}),
  }

  const [total, membros] =
    await prisma.$transaction([
      prisma.membroAcademia.count({
        where,
      }),

      prisma.membroAcademia.findMany({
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

        select:
          membroEquipeListagemSelect,
      }),
    ])

  return {
    membros,

    paginacao: {
      pagina: filtros.pagina,
      limite: filtros.limite,
      total,
      totalPaginas: Math.ceil(
        total / filtros.limite,
      ),
    },
  }
}   