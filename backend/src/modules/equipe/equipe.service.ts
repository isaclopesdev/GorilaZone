import { AppError } from '../../lib/app-error.js'
import {
  criarHashSenha,
  verificarSenha,
} from '../../lib/password.js'
import { prisma } from '../../lib/prisma.js'
import {
  criarHashToken,
  criarTokenOpaco,
} from '../../lib/tokens.js'

import type {
  AceitarConviteEquipeInput,
  AtualizarMembroEquipeInput,
  AtualizarStatusMembroEquipeInput,
  CriarConviteEquipeInput,
  ListarEquipeQuery,
} from './equipe.schema.js'

const DURACAO_CONVITE_DIAS = 7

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

const membroEquipeDetalhadoSelect = {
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
      criadoEm: true,
      atualizadoEm: true,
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

const membroEquipeConviteSelect = {
  id: true,
  papel: true,
  status: true,
  entrouEm: true,
  criadoEm: true,

  usuario: {
    select: {
      id: true,
      nome: true,
      email: true,
      status: true,
    },
  },

  perfilProfessor: {
    select: {
      id: true,
      cref: true,
      especialidades: true,
      observacoes: true,
    },
  },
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
    (erro as { code?: unknown }).code ===
    codigo
  )
}

function calcularExpiracaoConvite(): Date {
  const expiraEm = new Date()

  expiraEm.setUTCDate(
    expiraEm.getUTCDate() +
      DURACAO_CONVITE_DIAS,
  )

  return expiraEm
}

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

export async function buscarMembroEquipePorId(
  academiaId: string,
  membroId: string,
) {
  const membro =
    await prisma.membroAcademia.findFirst({
      where: {
        id: membroId,
        academiaId,

        papel: {
          not: 'ALUNO',
        },
      },

      select: membroEquipeDetalhadoSelect,
    })

  if (!membro) {
    throw new AppError(
      'Membro da equipe não encontrado.',
      404,
      'MEMBRO_EQUIPE_NAO_ENCONTRADO',
    )
  }

  return membro
}

type ContextoCriacaoConvite = {
  academiaId: string
  criadoPorMembroId: string
  papelSolicitante: string
}

export async function criarConviteEquipe(
  contexto: ContextoCriacaoConvite,
  dados: CriarConviteEquipeInput,
) {
  if (
    contexto.papelSolicitante !==
      'PROPRIETARIO' &&
    contexto.papelSolicitante !==
      'ADMINISTRADOR'
  ) {
    throw new AppError(
      'Você não possui permissão para convidar membros para a equipe.',
      403,
      'PERMISSAO_NEGADA',
    )
  }

  if (
    contexto.papelSolicitante ===
      'ADMINISTRADOR' &&
    dados.papel === 'ADMINISTRADOR'
  ) {
    throw new AppError(
      'Somente o proprietário pode convidar administradores.',
      403,
      'PERMISSAO_CONVITE_ADMINISTRADOR_NEGADA',
    )
  }

  const agora = new Date()
  const expiraEm =
    calcularExpiracaoConvite()

  const token = criarTokenOpaco()
  const tokenHash =
    criarHashToken(token)

  try {
    const resultado =
      await prisma.$transaction(
        async (transacao) => {
          const convitePendente =
            await transacao.conviteAcademia.findFirst(
              {
                where: {
                  academiaId:
                    contexto.academiaId,
                  email: dados.email,
                  aceitoEm: null,
                  revogadoEm: null,
                  expiraEm: {
                    gt: agora,
                  },
                },

                select: {
                  id: true,
                  expiraEm: true,
                },
              },
            )

          if (convitePendente) {
            throw new AppError(
              'Já existe um convite pendente para este e-mail.',
              409,
              'CONVITE_PENDENTE_EXISTENTE',
            )
          }

          let usuario =
            await transacao.usuario.findUnique(
              {
                where: {
                  email: dados.email,
                },

                select: {
                  id: true,
                  nome: true,
                  email: true,
                  status: true,
                },
              },
            )

          if (
            usuario?.status ===
              'BLOQUEADO' ||
            usuario?.status ===
              'DESATIVADO'
          ) {
            throw new AppError(
              'O usuário associado a este e-mail não pode ser convidado.',
              409,
              'USUARIO_NAO_DISPONIVEL',
            )
          }

          if (!usuario) {
            usuario =
              await transacao.usuario.create(
                {
                  data: {
                    nome: dados.nome,
                    email: dados.email,
                    status: 'PENDENTE',
                  },

                  select: {
                    id: true,
                    nome: true,
                    email: true,
                    status: true,
                  },
                },
              )
          }

          let membro =
            await transacao.membroAcademia.findUnique(
              {
                where: {
                  academiaId_usuarioId: {
                    academiaId:
                      contexto.academiaId,
                    usuarioId:
                      usuario.id,
                  },
                },

                select: {
                  id: true,
                  papel: true,
                  status: true,
                },
              },
            )

          if (
  membro &&
  membro.papel === 'ALUNO'
) {
  throw new AppError(
    'Este usuário já está vinculado à academia como aluno.',
    409,
    'USUARIO_JA_VINCULADO_COMO_ALUNO',
  )
}

if (
  membro &&
  membro.status !== 'CONVIDADO'
) {
  throw new AppError(
    'Este usuário já possui vínculo com a academia.',
    409,
    'USUARIO_JA_VINCULADO',
  )
}

          if (!membro) {
            membro =
              await transacao.membroAcademia.create(
                {
                  data: {
                    academiaId:
                      contexto.academiaId,
                    usuarioId:
                      usuario.id,
                    papel: dados.papel,
                    status: 'CONVIDADO',
                  },

                  select: {
                    id: true,
                    papel: true,
                    status: true,
                  },
                },
              )
          } else if (
            membro.papel !== dados.papel
          ) {
            membro =
              await transacao.membroAcademia.update(
                {
                  where: {
                    id: membro.id,
                  },

                  data: {
                    papel: dados.papel,
                  },

                  select: {
                    id: true,
                    papel: true,
                    status: true,
                  },
                },
              )
          }

          if (
            dados.papel === 'PROFESSOR'
          ) {
            const cref =
              dados.professor?.cref

            if (cref) {
              const professorComMesmoCref =
                await transacao.professor.findFirst(
                  {
                    where: {
                      academiaId:
                        contexto.academiaId,
                      cref,
                      membroId: {
                        not: membro.id,
                      },
                    },

                    select: {
                      id: true,
                    },
                  },
                )

              if (
                professorComMesmoCref
              ) {
                throw new AppError(
                  'Já existe um professor com este CREF na academia.',
                  409,
                  'CREF_JA_CADASTRADO',
                )
              }
            }

            await transacao.professor.upsert(
              {
                where: {
                  academiaId_membroId: {
                    academiaId:
                      contexto.academiaId,
                    membroId: membro.id,
                  },
                },

                create: {
                  academiaId:
                    contexto.academiaId,
                  membroId: membro.id,
                  cref:
                    dados.professor
                      ?.cref,
                  especialidades:
                    dados.professor
                      ?.especialidades ??
                    [],
                  observacoes:
                    dados.professor
                      ?.observacoes,
                },

                update: {
                  cref:
                    dados.professor
                      ?.cref ??
                    null,
                  especialidades:
                    dados.professor
                      ?.especialidades ??
                    [],
                  observacoes:
                    dados.professor
                      ?.observacoes ??
                    null,
                },
              },
            )
          } else {
            await transacao.professor.deleteMany(
              {
                where: {
                  academiaId:
                    contexto.academiaId,
                  membroId: membro.id,
                },
              },
            )
          }

          await transacao.conviteAcademia.updateMany(
            {
              where: {
                academiaId:
                  contexto.academiaId,
                email: dados.email,
                aceitoEm: null,
                revogadoEm: null,
              },

              data: {
                revogadoEm: agora,
              },
            },
          )

          const convite =
            await transacao.conviteAcademia.create(
              {
                data: {
                  academiaId:
                    contexto.academiaId,
                  criadoPorMembroId:
                    contexto.criadoPorMembroId,
                  email: dados.email,
                  papel: dados.papel,
                  tokenHash,
                  expiraEm,
                },

                select: {
                  id: true,
                  email: true,
                  papel: true,
                  expiraEm: true,
                  criadoEm: true,
                },
              },
            )

          const membroCriado =
            await transacao.membroAcademia.findUniqueOrThrow(
              {
                where: {
                  id: membro.id,
                },

                select:
                  membroEquipeConviteSelect,
              },
            )

          return {
            convite,
            membro: membroCriado,
          }
        },
      )

    return {
      ...resultado,

      token,
    }
  } catch (erro) {
    if (erro instanceof AppError) {
      throw erro
    }

    if (
      possuiCodigoPrisma(
        erro,
        'P2002',
      )
    ) {
      throw new AppError(
        'Já existe um cadastro utilizando estes dados.',
        409,
        'CADASTRO_DUPLICADO',
      )
    }

    throw erro
  }
}

export async function aceitarConviteEquipe(
  dados: AceitarConviteEquipeInput,
) {
  const tokenHash =
    criarHashToken(dados.token)

  const agora = new Date()

  const convite =
    await prisma.conviteAcademia.findUnique({
      where: {
        tokenHash,
      },

      select: {
        id: true,
        academiaId: true,
        email: true,
        papel: true,
        expiraEm: true,
        aceitoEm: true,
        revogadoEm: true,

        academia: {
          select: {
            id: true,
            nome: true,
            slug: true,
            status: true,
          },
        },
      },
    })

  if (!convite) {
    throw new AppError(
      'O convite informado é inválido.',
      404,
      'CONVITE_INVALIDO',
    )
  }

  if (convite.revogadoEm) {
    throw new AppError(
      'Este convite foi revogado.',
      410,
      'CONVITE_REVOGADO',
    )
  }

  if (convite.aceitoEm) {
    throw new AppError(
      'Este convite já foi utilizado.',
      409,
      'CONVITE_JA_ACEITO',
    )
  }

  if (
    convite.expiraEm.getTime() <=
    agora.getTime()
  ) {
    throw new AppError(
      'Este convite expirou.',
      410,
      'CONVITE_EXPIRADO',
    )
  }

  if (convite.academia.status !== 'ATIVA') {
    throw new AppError(
      'A academia associada ao convite não está ativa.',
      409,
      'ACADEMIA_NAO_ATIVA',
    )
  }

  const usuario =
    await prisma.usuario.findUnique({
      where: {
        email: convite.email,
      },

      select: {
        id: true,
        nome: true,
        email: true,
        status: true,
        senhaHash: true,
        emailVerificadoEm: true,
      },
    })

  if (!usuario) {
    throw new AppError(
      'O usuário associado ao convite não foi encontrado.',
      409,
      'USUARIO_CONVITE_NAO_ENCONTRADO',
    )
  }

  if (
    usuario.status === 'BLOQUEADO' ||
    usuario.status === 'DESATIVADO'
  ) {
    throw new AppError(
      'Este usuário não pode aceitar o convite.',
      403,
      'USUARIO_NAO_DISPONIVEL',
    )
  }

  let novaSenhaHash: string | null = null

  if (usuario.senhaHash) {
    const senhaValida =
      await verificarSenha(
        dados.senha,
        usuario.senhaHash,
      )

    if (!senhaValida) {
      throw new AppError(
        'A senha informada é inválida.',
        401,
        'SENHA_ATUAL_INVALIDA',
      )
    }
  } else {
    novaSenhaHash =
      await criarHashSenha(dados.senha)
  }

  return prisma.$transaction(
    async (transacao) => {
      const aceite =
        await transacao.conviteAcademia.updateMany({
          where: {
            id: convite.id,
            aceitoEm: null,
            revogadoEm: null,
            expiraEm: {
              gt: agora,
            },
          },

          data: {
            aceitoEm: agora,
          },
        })

      if (aceite.count !== 1) {
        throw new AppError(
          'Este convite não está mais disponível.',
          409,
          'CONVITE_NAO_DISPONIVEL',
        )
      }

      const membro =
        await transacao.membroAcademia.findUnique({
          where: {
            academiaId_usuarioId: {
              academiaId:
                convite.academiaId,
              usuarioId:
                usuario.id,
            },
          },

          select: {
            id: true,
            papel: true,
            status: true,
          },
        })

      if (!membro) {
        throw new AppError(
          'O vínculo associado ao convite não foi encontrado.',
          409,
          'VINCULO_CONVITE_NAO_ENCONTRADO',
        )
      }

      if (
        membro.papel !== convite.papel
      ) {
        throw new AppError(
          'O papel do vínculo não corresponde ao convite.',
          409,
          'PAPEL_CONVITE_DIVERGENTE',
        )
      }

      if (
        membro.status !== 'CONVIDADO'
      ) {
        throw new AppError(
          'O vínculo associado ao convite não está aguardando aceite.',
          409,
          'VINCULO_CONVITE_INVALIDO',
        )
      }

      const usuarioAtualizado =
        await transacao.usuario.update({
          where: {
            id: usuario.id,
          },

          data: {
            status: 'ATIVO',

            ...(novaSenhaHash
              ? {
                  senhaHash:
                    novaSenhaHash,
                }
              : {}),

            ...(usuario.emailVerificadoEm
              ? {}
              : {
                  emailVerificadoEm:
                    agora,
                }),
          },

          select: {
            id: true,
            nome: true,
            email: true,
            status: true,
            emailVerificadoEm: true,
          },
        })

      const membroAtualizado =
        await transacao.membroAcademia.update({
          where: {
            id: membro.id,
          },

          data: {
            status: 'ATIVO',
            entrouEm: agora,
            desativadoEm: null,
          },

          select: {
            id: true,
            papel: true,
            status: true,
            entrouEm: true,

            perfilProfessor: {
              select: {
                id: true,
                cref: true,
                especialidades: true,
                observacoes: true,
              },
            },
          },
        })

      return {
        convite: {
          id: convite.id,
          aceitoEm: agora,
        },

        academia: convite.academia,

        usuario: usuarioAtualizado,

        membro: membroAtualizado,
      }
    },
  )
}

type ContextoEdicaoMembroEquipe = {
  academiaId: string
  membroSolicitanteId: string
  papelSolicitante: string
}

export async function atualizarMembroEquipe(
  contexto: ContextoEdicaoMembroEquipe,
  membroId: string,
  dados: AtualizarMembroEquipeInput,
) {
  if (
    contexto.papelSolicitante !== 'PROPRIETARIO' &&
    contexto.papelSolicitante !== 'ADMINISTRADOR'
  ) {
    throw new AppError(
      'Você não possui permissão para editar membros da equipe.',
      403,
      'PERMISSAO_NEGADA',
    )
  }

  const membroAtual =
    await prisma.membroAcademia.findFirst({
      where: {
        id: membroId,
        academiaId: contexto.academiaId,

        papel: {
          not: 'ALUNO',
        },
      },

      select: {
        id: true,
        usuarioId: true,
        papel: true,
        status: true,

        perfilProfessor: {
          select: {
            id: true,
          },
        },
      },
    })

  if (!membroAtual) {
    throw new AppError(
      'Membro da equipe não encontrado.',
      404,
      'MEMBRO_EQUIPE_NAO_ENCONTRADO',
    )
  }

  if (
    contexto.papelSolicitante === 'ADMINISTRADOR'
  ) {
    if (
      membroAtual.papel === 'PROPRIETARIO'
    ) {
      throw new AppError(
        'Administradores não podem editar o proprietário da academia.',
        403,
        'PERMISSAO_EDITAR_PROPRIETARIO_NEGADA',
      )
    }

    if (
      membroAtual.papel === 'ADMINISTRADOR' &&
      membroAtual.id !==
        contexto.membroSolicitanteId
    ) {
      throw new AppError(
        'Administradores não podem editar outros administradores.',
        403,
        'PERMISSAO_EDITAR_ADMINISTRADOR_NEGADA',
      )
    }
  }

  if (
    dados.professor &&
    membroAtual.papel !== 'PROFESSOR'
  ) {
    throw new AppError(
      'Dados profissionais só podem ser alterados para membros com papel de professor.',
      422,
      'DADOS_PROFESSOR_NAO_PERMITIDOS',
    )
  }

  const cref =
    dados.professor?.cref

  if (
    dados.professor &&
    cref !== undefined &&
    cref !== null
  ) {
    const professorComMesmoCref =
      await prisma.professor.findFirst({
        where: {
          academiaId:
            contexto.academiaId,

          cref,

          membroId: {
            not: membroAtual.id,
          },
        },

        select: {
          id: true,
        },
      })

    if (professorComMesmoCref) {
      throw new AppError(
        'Já existe um professor com este CREF na academia.',
        409,
        'CREF_JA_CADASTRADO',
      )
    }
  }

  try {
    return await prisma.$transaction(
      async (transacao) => {
        if (dados.nome !== undefined) {
          await transacao.usuario.update({
            where: {
              id: membroAtual.usuarioId,
            },

            data: {
              nome: dados.nome,
            },
          })
        }

        if (
          membroAtual.papel === 'PROFESSOR' &&
          dados.professor
        ) {
          await transacao.professor.upsert({
            where: {
              academiaId_membroId: {
                academiaId:
                  contexto.academiaId,
                membroId:
                  membroAtual.id,
              },
            },

            create: {
              academiaId:
                contexto.academiaId,

              membroId:
                membroAtual.id,

              cref:
                dados.professor.cref ??
                null,

              especialidades:
                dados.professor
                  .especialidades ??
                [],

              observacoes:
                dados.professor
                  .observacoes ??
                null,
            },

            update: {
              ...(dados.professor.cref !==
              undefined
                ? {
                    cref:
                      dados.professor.cref,
                  }
                : {}),

              ...(dados.professor
                .especialidades !==
              undefined
                ? {
                    especialidades:
                      dados.professor
                        .especialidades,
                  }
                : {}),

              ...(dados.professor
                .observacoes !== undefined
                ? {
                    observacoes:
                      dados.professor
                        .observacoes,
                  }
                : {}),
            },
          })
        }

        const membroAtualizado =
          await transacao.membroAcademia.findFirst({
            where: {
              id: membroAtual.id,
              academiaId:
                contexto.academiaId,
            },

            select:
              membroEquipeDetalhadoSelect,
          })

        if (!membroAtualizado) {
          throw new AppError(
            'Membro da equipe não encontrado após a atualização.',
            404,
            'MEMBRO_EQUIPE_NAO_ENCONTRADO',
          )
        }

        return membroAtualizado
      },
    )
  } catch (erro) {
    if (erro instanceof AppError) {
      throw erro
    }

    if (
      possuiCodigoPrisma(
        erro,
        'P2002',
      )
    ) {
      throw new AppError(
        'Já existe um cadastro utilizando estes dados.',
        409,
        'CADASTRO_DUPLICADO',
      )
    }

    throw erro
  }
}

type ContextoAtualizacaoStatusMembroEquipe = {
  academiaId: string
  membroSolicitanteId: string
  papelSolicitante: string
}

export async function atualizarStatusMembroEquipe(
  contexto: ContextoAtualizacaoStatusMembroEquipe,
  membroId: string,
  dados: AtualizarStatusMembroEquipeInput,
) {
  if (
    contexto.papelSolicitante !== 'PROPRIETARIO' &&
    contexto.papelSolicitante !== 'ADMINISTRADOR'
  ) {
    throw new AppError(
      'Você não possui permissão para alterar o status de membros da equipe.',
      403,
      'PERMISSAO_NEGADA',
    )
  }

  const membroAtual =
    await prisma.membroAcademia.findFirst({
      where: {
        id: membroId,
        academiaId: contexto.academiaId,

        papel: {
          not: 'ALUNO',
        },
      },

      select: {
        id: true,
        papel: true,
        status: true,
        desativadoEm: true,
      },
    })

  if (!membroAtual) {
    throw new AppError(
      'Membro da equipe não encontrado.',
      404,
      'MEMBRO_EQUIPE_NAO_ENCONTRADO',
    )
  }

  if (
    membroAtual.id ===
    contexto.membroSolicitanteId
  ) {
    throw new AppError(
      'Você não pode alterar o status do seu próprio vínculo.',
      403,
      'AUTOALTERACAO_STATUS_NAO_PERMITIDA',
    )
  }

  if (
    membroAtual.papel === 'PROPRIETARIO'
  ) {
    throw new AppError(
      'O proprietário da academia não pode ser bloqueado ou inativado por este recurso.',
      403,
      'ALTERACAO_STATUS_PROPRIETARIO_NEGADA',
    )
  }

  if (
    contexto.papelSolicitante === 'ADMINISTRADOR' &&
    membroAtual.papel === 'ADMINISTRADOR'
  ) {
    throw new AppError(
      'Administradores não podem alterar o status de outros administradores.',
      403,
      'ALTERACAO_STATUS_ADMINISTRADOR_NEGADA',
    )
  }

  if (
    membroAtual.status === 'CONVIDADO'
  ) {
    throw new AppError(
      'Este membro ainda está aguardando o aceite do convite.',
      409,
      'MEMBRO_AGUARDANDO_CONVITE',
    )
  }

  const agora = new Date()

  try {
    return await prisma.membroAcademia.update({
      where: {
        id: membroAtual.id,
        academiaId: contexto.academiaId,
      },

      data: {
        status: dados.status,

        desativadoEm:
          dados.status === 'INATIVO'
            ? membroAtual.desativadoEm ??
              agora
            : null,
      },

      select:
        membroEquipeDetalhadoSelect,
    })
  } catch (erro) {
    if (
      possuiCodigoPrisma(
        erro,
        'P2025',
      )
    ) {
      throw new AppError(
        'Membro da equipe não encontrado.',
        404,
        'MEMBRO_EQUIPE_NAO_ENCONTRADO',
      )
    }

    throw erro
  }
}