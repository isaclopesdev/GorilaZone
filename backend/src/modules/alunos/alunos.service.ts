import { randomBytes, randomInt } from 'node:crypto'

import { AppError } from '../../lib/app-error.js'
import { criarHashSenha } from '../../lib/password.js'
import { prisma } from '../../lib/prisma.js'
import { travarUsuario } from '../../lib/travar-usuario.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { criarHashCodigoAtivacao } from '../../lib/tokens.js'

import type {
  AtivarContaAlunoInput,
  AtualizarDadosAlunoInput,
  AtualizarMeuPerfilInput,
  AtualizarStatusAlunoInput,
  CriarAlunoInput,
  ListarAlunosQuery,
} from './alunos.schema.js'

const alunoDetalhadoSelect = {
  id: true,
  matricula: true,
  status: true,
  cpf: true,
  telefone: true,
  dataNascimento: true,
  matriculadoEm: true,
  canceladoEm: true,
  criadoEm: true,
  atualizadoEm: true,
  membro: {
    select: {
      id: true,
      status: true,
      usuario: {
        select: {
          id: true,
          nome: true,
          email: true,
          status: true,
        },
      },
    },
  },
} as const

const alunoListagemSelect = {
  id: true,
  matricula: true,
  status: true,
  telefone: true,
  dataNascimento: true,
  matriculadoEm: true,
  criadoEm: true,
  membro: {
    select: {
      id: true,
      status: true,
      usuario: {
        select: {
          id: true,
          nome: true,
          email: true,
        },
      },
    },
  },
} as const

function gerarMatricula(): string {
  const codigo = randomBytes(4)
    .toString('hex')
    .toUpperCase()

  return `GZ-${codigo}`
}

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
    (erro as { code?: unknown }).code === codigo
  )
}

export async function criarAluno(
  academiaId: string,
  dados: CriarAlunoInput,
) {
  const matricula = dados.matricula ?? gerarMatricula()

  try {
    return await prisma.$transaction(
      async (transacao) => {
        const matriculaExistente =
          await transacao.aluno.findUnique({
            where: {
              academiaId_matricula: {
                academiaId,
                matricula,
              },
            },
            select: {
              id: true,
            },
          })

        if (matriculaExistente) {
          throw new AppError(
            'Esta matrícula já está sendo utilizada na academia.',
            409,
            'MATRICULA_JA_CADASTRADA',
          )
        }

        if (dados.cpf) {
          const cpfExistente =
            await transacao.aluno.findFirst({
              where: {
                academiaId,
                cpf: dados.cpf,
              },
              select: {
                id: true,
              },
            })

          if (cpfExistente) {
            throw new AppError(
              'Já existe um aluno com este CPF na academia.',
              409,
              'CPF_JA_CADASTRADO',
            )
          }
        }

        let usuario =
          await transacao.usuario.findUnique({
            where: {
              email: dados.email,
            },
            select: {
              id: true,
              status: true,
            },
          })

        if (
          usuario?.status === 'BLOQUEADO' ||
          usuario?.status === 'DESATIVADO'
        ) {
          throw new AppError(
            'O usuário associado a este e-mail não pode ser vinculado.',
            409,
            'USUARIO_NAO_DISPONIVEL',
          )
        }

        if (!usuario) {
          usuario = await transacao.usuario.create({
            data: {
              nome: dados.nome,
              email: dados.email,
              status: 'PENDENTE',
            },
            select: {
              id: true,
              status: true,
            },
          })
        }

        const vinculoExistente =
          await transacao.membroAcademia.findUnique({
            where: {
              academiaId_usuarioId: {
                academiaId,
                usuarioId: usuario.id,
              },
            },
            select: {
              id: true,
            },
          })

        if (vinculoExistente) {
          throw new AppError(
            'Este usuário já possui vínculo com a academia.',
            409,
            'USUARIO_JA_VINCULADO',
          )
        }

        const membro =
          await transacao.membroAcademia.create({
            data: {
              academiaId,
              usuarioId: usuario.id,
              papel: 'ALUNO',
              status: 'CONVIDADO',
            },
            select: {
              id: true,
            },
          })

        return transacao.aluno.create({
          data: {
            academiaId,
            membroId: membro.id,
            matricula,
            status: 'ATIVO',
            cpf: dados.cpf,
            telefone: dados.telefone,
            dataNascimento: dados.dataNascimento,
          },
          select: alunoDetalhadoSelect,
        })
      },
    )
  } catch (erro) {
    if (erro instanceof AppError) {
      throw erro
    }

    if (possuiCodigoPrisma(erro, 'P2002')) {
      throw new AppError(
        'Já existe um cadastro utilizando estes dados.',
        409,
        'CADASTRO_DUPLICADO',
      )
    }

    throw erro
  }
}

export async function listarAlunos(
  academiaId: string,
  filtros: ListarAlunosQuery,
) {
  const deslocamento =
    (filtros.pagina - 1) * filtros.limite

  const where = {
    academiaId,

    ...(filtros.status
      ? {
          status: filtros.status,
        }
      : {}),

    ...(filtros.busca
      ? {
          OR: [
            {
              matricula: {
                contains: filtros.busca,
                mode: 'insensitive' as const,
              },
            },
            {
              membro: {
                usuario: {
                  nome: {
                    contains: filtros.busca,
                    mode: 'insensitive' as const,
                  },
                },
              },
            },
            {
              membro: {
                usuario: {
                  email: {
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

  const [total, alunos] = await prisma.$transaction([
    prisma.aluno.count({
      where,
    }),

    prisma.aluno.findMany({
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
      select: alunoListagemSelect,
    }),
  ])

  return {
    alunos,
    paginacao: {
      pagina: filtros.pagina,
      limite: filtros.limite,
      total,
      totalPaginas: Math.ceil(total / filtros.limite),
    },
  }
}

export async function buscarAlunoPorId(
  academiaId: string,
  alunoId: string,
) {
  const aluno = await prisma.aluno.findFirst({
    where: {
      id: alunoId,
      academiaId,
    },
    select: alunoDetalhadoSelect,
  })

  if (!aluno) {
    throw new AppError(
      'Aluno não encontrado.',
      404,
      'ALUNO_NAO_ENCONTRADO',
    )
  }

  return aluno
}

export async function buscarMeuPerfilAluno(
  academiaId: string,
  membroId: string,
) {
  const aluno = await prisma.aluno.findFirst({
    where: {
      academiaId,
      membroId,
    },
    select: alunoDetalhadoSelect,
  })

  if (!aluno) {
    throw new AppError(
      'Perfil de aluno não encontrado.',
      404,
      'ALUNO_NAO_ENCONTRADO',
    )
  }

  return aluno
}

export async function atualizarMeuPerfilAluno(
  academiaId: string, membroId: string, usuarioId: string, dados: AtualizarMeuPerfilInput,
) {
  return prisma.$transaction(async (transacao) => {
    const aluno = await transacao.aluno.findFirst({
      where: { academiaId, membroId, membro: { usuarioId, papel: 'ALUNO', status: 'ATIVO' } },
      select: { id: true },
    })
    if (!aluno) throw new AppError('Perfil de aluno não encontrado.', 404, 'ALUNO_NAO_ENCONTRADO')
    const usuario = await transacao.usuario.updateMany({
      where: { id: usuarioId, status: 'ATIVO' }, data: { nome: dados.nome },
    })
    if (usuario.count !== 1) throw new AppError('Sua conta não está ativa.', 403, 'USUARIO_NAO_ATIVO')
    return transacao.aluno.update({
      where: { id: aluno.id, academiaId, membroId },
      data: { telefone: dados.telefone },
      select: alunoDetalhadoSelect,
    })
  })
}

async function travarAlunoParaAtivacao(
  transacao: Prisma.TransactionClient, academiaId: string, alunoId: string,
) {
  await transacao.$queryRaw`SELECT "id" FROM "alunos"
    WHERE "id" = ${alunoId}::uuid AND "academia_id" = ${academiaId}::uuid
    FOR NO KEY UPDATE`
}

export async function criarCodigoAtivacaoAluno(
  academiaId: string,
  alunoId: string,
  criadoPorMembroId: string,
) {
  const agora = new Date()
  const expiraEm = new Date(
    agora.getTime() + 24 * 60 * 60 * 1000,
  )
  const codigo = randomInt(
    0,
    1_000_000_000_000,
  ).toString().padStart(12, '0')
  const codigoHash = criarHashCodigoAtivacao(codigo)

  const ativacao = await prisma.$transaction(
    async (transacao) => {
      await travarAlunoParaAtivacao(transacao, academiaId, alunoId)
      const [responsavel, aluno] = await Promise.all([
        transacao.membroAcademia.findFirst({
          where: {
            id: criadoPorMembroId,
            academiaId,
            status: 'ATIVO',
            papel: {
              in: ['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA'],
            },
          },
          select: {
            id: true,
          },
        }),

        transacao.aluno.findFirst({
          where: {
            id: alunoId,
            academiaId,
          },
          select: {
            id: true,
            status: true,
            membro: {
              select: {
                id: true,
                status: true,
                usuario: {
                  select: {
                    status: true,
                  },
                },
              },
            },
          },
        }),
      ])

      if (!responsavel) {
        throw new AppError(
          'O responsável não possui permissão para gerar códigos de ativação.',
          403,
          'PERMISSAO_ATIVACAO_NEGADA',
        )
      }

      if (!aluno) {
        throw new AppError(
          'Aluno não encontrado.',
          404,
          'ALUNO_NAO_ENCONTRADO',
        )
      }

      if (aluno.status !== 'ATIVO') {
        throw new AppError(
          'Somente alunos ativos podem receber um código de ativação.',
          409,
          'ALUNO_INATIVO',
        )
      }

      if (aluno.membro.status !== 'CONVIDADO') {
        throw new AppError(
          'O acesso deste aluno já foi ativado ou está bloqueado.',
          409,
          'ACESSO_ALUNO_NAO_PENDENTE',
        )
      }

      if (
        aluno.membro.usuario.status === 'BLOQUEADO' ||
        aluno.membro.usuario.status === 'DESATIVADO'
      ) {
        throw new AppError(
          'A conta associada a este aluno não está disponível.',
          409,
          'USUARIO_NAO_DISPONIVEL',
        )
      }

      await transacao.ativacaoAluno.updateMany({
        where: {
          academiaId,
          alunoId,
          utilizadoEm: null,
          revogadoEm: null,
        },
        data: {
          revogadoEm: agora,
        },
      })

      return transacao.ativacaoAluno.create({
        data: {
          academiaId,
          alunoId,
          criadoPorMembroId,
          codigoHash,
          expiraEm,
        },
        select: {
          id: true,
          expiraEm: true,
        },
      })
    },
  )

  return {
    codigo,
    expiraEm: ativacao.expiraEm,
  }
}

export async function ativarContaAluno(
  dados: AtivarContaAlunoInput,
) {
  const codigoHash = criarHashCodigoAtivacao(dados.codigo)
  const agora = new Date()

  const ativacao = await prisma.ativacaoAluno.findUnique({
    where: {
      codigoHash,
    },
    select: {
      id: true,
      academiaId: true,
      alunoId: true,
      expiraEm: true,
      utilizadoEm: true,
      revogadoEm: true,
      academia: {
        select: {
          status: true,
        },
      },
      aluno: {
        select: {
          id: true,
          status: true,
          membro: {
            select: {
              id: true,
              status: true,
              papel: true,
              usuario: {
                select: {
                  id: true,
                  status: true,
                  senhaHash: true,
                },
              },
            },
          },
        },
      },
    },
  })

  if (!ativacao) {
    throw new AppError(
      'O código de ativação é inválido.',
      404,
      'CODIGO_ATIVACAO_INVALIDO',
    )
  }

  if (ativacao.revogadoEm) {
    throw new AppError(
      'Este código de ativação foi revogado.',
      410,
      'CODIGO_ATIVACAO_REVOGADO',
    )
  }

  if (ativacao.utilizadoEm) {
    throw new AppError(
      'Este código de ativação já foi utilizado.',
      409,
      'CODIGO_ATIVACAO_UTILIZADO',
    )
  }

  if (ativacao.expiraEm.getTime() <= agora.getTime()) {
    throw new AppError(
      'Este código de ativação expirou. Solicite um novo código à academia.',
      410,
      'CODIGO_ATIVACAO_EXPIRADO',
    )
  }

  if (ativacao.academia.status !== 'ATIVA') {
    throw new AppError(
      'A academia associada ao código não está ativa.',
      409,
      'ACADEMIA_NAO_ATIVA',
    )
  }

  if (ativacao.aluno.status !== 'ATIVO') {
    throw new AppError(
      'O cadastro do aluno não está ativo.',
      409,
      'ALUNO_INATIVO',
    )
  }

  if (
    ativacao.aluno.membro.papel !== 'ALUNO' ||
    ativacao.aluno.membro.status !== 'CONVIDADO'
  ) {
    throw new AppError(
      'O vínculo deste aluno não está aguardando ativação.',
      409,
      'ACESSO_ALUNO_NAO_PENDENTE',
    )
  }

  if (
    ativacao.aluno.membro.usuario.status === 'BLOQUEADO' ||
    ativacao.aluno.membro.usuario.status === 'DESATIVADO'
  ) {
    throw new AppError(
      'Esta conta não pode ser ativada.',
      403,
      'USUARIO_NAO_DISPONIVEL',
    )
  }

  let novaSenhaHash: string | null = null

  if (ativacao.aluno.membro.usuario.senhaHash) {
    if (dados.senha !== undefined) {
      throw new AppError(
        'Esta conta já possui uma senha. Ative o vínculo sem informar outra senha e entre com sua senha atual.',
        409,
        'SENHA_JA_CADASTRADA',
      )
    }
  } else {
    if (!dados.senha) {
      throw new AppError(
        'Defina uma senha para concluir a ativação da sua conta.',
        422,
        'SENHA_OBRIGATORIA',
      )
    }

    novaSenhaHash = await criarHashSenha(dados.senha)
  }

  return prisma.$transaction(
    async (transacao) => {
      await travarUsuario(transacao, ativacao.aluno.membro.usuario.id)
      await travarAlunoParaAtivacao(transacao, ativacao.academiaId, ativacao.alunoId)
      const agora = new Date()
      const codigoConsumido =
        await transacao.ativacaoAluno.updateMany({
          where: {
            id: ativacao.id,
            utilizadoEm: null,
            revogadoEm: null,
            expiraEm: {
              gt: agora,
            },
          },
          data: {
            utilizadoEm: agora,
          },
        })

      if (codigoConsumido.count !== 1) {
        throw new AppError(
          'Este código já foi utilizado ou não está mais disponível.',
          409,
          'CODIGO_ATIVACAO_INDISPONIVEL',
        )
      }

      const alunoAtual = await transacao.aluno.findFirst({
        where: {
          id: ativacao.alunoId,
          academiaId: ativacao.academiaId,
          status: 'ATIVO',
        },
        select: {
          id: true,
          membro: {
            select: {
              id: true,
              status: true,
              papel: true,
              entrouEm: true,
              usuario: {
                select: {
                  id: true,
                  status: true,
                  senhaHash: true,
                },
              },
            },
          },
        },
      })

      if (!alunoAtual) {
        throw new AppError(
          'O cadastro do aluno não está mais disponível para ativação.',
          409,
          'ALUNO_INATIVO',
        )
      }

      if (
        alunoAtual.membro.papel !== 'ALUNO' ||
        alunoAtual.membro.status !== 'CONVIDADO'
      ) {
        throw new AppError(
          'O vínculo deste aluno já foi ativado ou alterado.',
          409,
          'ACESSO_ALUNO_NAO_PENDENTE',
        )
      }

      if (
        alunoAtual.membro.usuario.status === 'BLOQUEADO' ||
        alunoAtual.membro.usuario.status === 'DESATIVADO'
      ) {
        throw new AppError(
          'Esta conta não pode ser ativada.',
          403,
          'USUARIO_NAO_DISPONIVEL',
        )
      }

      if (
        alunoAtual.membro.usuario.senhaHash &&
        novaSenhaHash
      ) {
        throw new AppError(
          'A conta recebeu uma senha antes da conclusão da ativação. Tente novamente sem informar uma nova senha.',
          409,
          'SENHA_JA_CADASTRADA',
        )
      }

      if (
        !alunoAtual.membro.usuario.senhaHash &&
        !novaSenhaHash
      ) {
        throw new AppError(
          'Defina uma senha para concluir a ativação da sua conta.',
          422,
          'SENHA_OBRIGATORIA',
        )
      }

      const membroAtivado =
        await transacao.membroAcademia.updateMany({
          where: {
            id: alunoAtual.membro.id,
            academiaId: ativacao.academiaId,
            status: 'CONVIDADO',
            papel: 'ALUNO',
          },
          data: {
            status: 'ATIVO',
            entrouEm: alunoAtual.membro.entrouEm ?? agora,
            desativadoEm: null,
          },
        })

      if (membroAtivado.count !== 1) {
        throw new AppError(
          'Não foi possível ativar o vínculo do aluno.',
          409,
          'ACESSO_ALUNO_NAO_PENDENTE',
        )
      }

      await transacao.usuario.update({
        where: {
          id: alunoAtual.membro.usuario.id,
        },
        data: {
          status: 'ATIVO',
          ...(novaSenhaHash
            ? {
                senhaHash: novaSenhaHash,
              }
            : {}),
        },
      })

      await transacao.ativacaoAluno.updateMany({
        where: {
          academiaId: ativacao.academiaId,
          alunoId: ativacao.alunoId,
          id: {
            not: ativacao.id,
          },
          utilizadoEm: null,
          revogadoEm: null,
        },
        data: {
          revogadoEm: agora,
        },
      })

      return {
        contaAtivada: true,
        senhaDefinida: Boolean(
          alunoAtual.membro.usuario.senhaHash || novaSenhaHash,
        ),
      }
    },
  )
}

export async function atualizarStatusAluno(
  academiaId: string,
  alunoId: string,
  dados: AtualizarStatusAlunoInput,
) {
  return prisma.$transaction(async (transacao) => {
    const aluno = await transacao.aluno.findFirst({
      where: {
        id: alunoId,
        academiaId,
      },
      select: {
        id: true,
        canceladoEm: true,
        membro: {
          select: {
            id: true,
            status: true,
            entrouEm: true,
            desativadoEm: true,
            usuario: {
              select: {
                status: true,
                senhaHash: true,
              },
            },
          },
        },
      },
    })

    if (!aluno) {
      throw new AppError(
        'Aluno não encontrado.',
        404,
        'ALUNO_NAO_ENCONTRADO',
      )
    }

    const agora = new Date()

    if (dados.status === 'ATIVO') {
      await transacao.matricula.updateMany({
        where: {
          academiaId,
          alunoId,
          status: 'TRANCADA',
        },
        data: {
          status: 'ATIVA',
          trancadaEm: null,
        },
      })

      if (aluno.membro.status === 'INATIVO') {
        const contaPodeAcessar =
          aluno.membro.usuario.status === 'ATIVO' &&
          Boolean(aluno.membro.usuario.senhaHash)

        await transacao.membroAcademia.update({
          where: {
            id: aluno.membro.id,
          },
          data: {
            status: contaPodeAcessar ? 'ATIVO' : 'CONVIDADO',
            desativadoEm: null,
            ...(contaPodeAcessar && !aluno.membro.entrouEm
              ? {
                  entrouEm: agora,
                }
              : {}),
          },
        })
      }
    }

    if (dados.status === 'TRANCADO') {
      await transacao.matricula.updateMany({
        where: {
          academiaId,
          alunoId,
          status: 'ATIVA',
        },
        data: {
          status: 'TRANCADA',
          trancadaEm: agora,
        },
      })
    }

    if (dados.status === 'CANCELADO') {
      await transacao.matricula.updateMany({
        where: {
          academiaId,
          alunoId,
          status: {
            in: ['ATIVA', 'TRANCADA'],
          },
        },
        data: {
          status: 'CANCELADA',
          trancadaEm: null,
          canceladaEm: agora,
        },
      })

      if (aluno.membro.status !== 'BLOQUEADO') {
        await transacao.membroAcademia.update({
          where: {
            id: aluno.membro.id,
          },
          data: {
            status: 'INATIVO',
            desativadoEm: aluno.membro.desativadoEm ?? agora,
          },
        })
      }
    }

    if (dados.status !== 'ATIVO') {
      await transacao.execucaoTreino.updateMany({
        where: {
          academiaId,
          alunoId,
          status: 'EM_ANDAMENTO',
        },
        data: {
          status: 'CANCELADO',
          canceladoEm: agora,
          motivoCancelamento:
            dados.status === 'TRANCADO'
              ? 'Execução encerrada porque a matrícula do aluno foi trancada.'
              : 'Execução encerrada porque o cadastro do aluno foi cancelado.',
        },
      })
    }

    return transacao.aluno.update({
      where: {
        id: alunoId,
        academiaId,
      },
      data: {
        status: dados.status,
        canceladoEm:
          dados.status === 'CANCELADO'
            ? aluno.canceladoEm ?? agora
            : null,
      },
      select: alunoDetalhadoSelect,
    })
  })
}

export async function atualizarDadosAluno(
  academiaId: string,
  alunoId: string,
  dados: AtualizarDadosAlunoInput,
) {
  try {
    return await prisma.aluno.update({
      where: {
        id: alunoId,
        academiaId,
      },
      data: {
        ...(dados.cpf !== undefined
          ? { cpf: dados.cpf }
          : {}),

        ...(dados.telefone !== undefined
          ? { telefone: dados.telefone }
          : {}),

        ...(dados.dataNascimento !== undefined
          ? { dataNascimento: dados.dataNascimento }
          : {}),
      },
      select: alunoDetalhadoSelect,
    })
  } catch (erro) {
    if (possuiCodigoPrisma(erro, 'P2025')) {
      throw new AppError(
        'Aluno não encontrado.',
        404,
        'ALUNO_NAO_ENCONTRADO',
      )
    }

    if (possuiCodigoPrisma(erro, 'P2002')) {
      throw new AppError(
        'Já existe um aluno com este CPF na academia.',
        409,
        'CPF_JA_CADASTRADO',
      )
    }

    throw erro
  }
}