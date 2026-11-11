import { travarUsuario } from '../../lib/travar-usuario.js'
import { env } from '../../config/env.js'
import { AppError } from '../../lib/app-error.js'
import {
  criarHashSenha,
  hashSenhaPrecisaAtualizar,
  verificarSenha,
} from '../../lib/password.js'
import { prisma } from '../../lib/prisma.js'
import {
  criarAccessToken,
  criarFamiliaSessaoId,
  criarHashToken,
  criarTokenOpaco,
} from '../../lib/tokens.js'

type CadastroAcademiaInput = {
  academia: {
    nome: string
    razaoSocial?: string | null
    cnpj?: string | null
    email?: string | null
    telefone?: string | null
  }
  proprietario: {
    nome: string
    email: string
    senha: string
  }
}

type LoginInput = {
  email: string
  senha: string
  cliente: 'WEB' | 'MOBILE'
  academiaSlug?: string
  enderecoIp?: string | null
  agenteUsuario?: string | null
}

type RenovarSessaoInput = {
  refreshToken: string
  cliente: 'WEB' | 'MOBILE'
  enderecoIp?: string | null
  agenteUsuario?: string | null
}

function normalizarEmail(email: string): string {
  return email.trim().toLowerCase()
}

function normalizarTextoOpcional(
  valor: string | null | undefined,
): string | null {
  const texto = valor?.trim()

  return texto ? texto : null
}

function normalizarCnpj(
  cnpj: string | null | undefined,
): string | null {
  const somenteNumeros =
    cnpj?.replace(/\D/g, '')

  return somenteNumeros
    ? somenteNumeros
    : null
}

function criarSlugBase(nome: string): string {
  const slug = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
    .replace(/-+$/g, '')

  return slug || 'academia'
}

async function gerarSlugUnico(
  nome: string,
): Promise<string> {
  const slugBase = criarSlugBase(nome)

  let slug = slugBase
  let sufixo = 2

  while (
    await prisma.academia.findUnique({
      where: {
        slug,
      },
      select: {
        id: true,
      },
    })
  ) {
    slug = `${slugBase}-${sufixo}`
    sufixo += 1
  }

  return slug
}

function calcularExpiracaoRefreshToken(): Date {
  const expiraEm = new Date()

  expiraEm.setUTCDate(
    expiraEm.getUTCDate() +
      env.refreshTokenTtlDays,
  )

  return expiraEm
}

function erroPrismaPossuiCodigo(
  erro: unknown,
  codigo: string,
): boolean {
  if (
    typeof erro !== 'object' ||
    erro === null
  ) {
    return false
  }

  return (
    erro as {
      code?: unknown
    }
  ).code === codigo
}

function mapearAcademias(
  membros: Array<{
    id: string
    papel:
      | 'PROPRIETARIO'
      | 'ADMINISTRADOR'
      | 'RECEPCIONISTA'
      | 'PROFESSOR'
      | 'ALUNO'
    academia: {
      id: string
      nome: string
      slug: string
      status:
        | 'PENDENTE'
        | 'ATIVA'
        | 'SUSPENSA'
        | 'CANCELADA'
    }
  }>,
) {
  return membros.map((membro) => ({
    id: membro.academia.id,
    nome: membro.academia.nome,
    slug: membro.academia.slug,
    status: membro.academia.status,
    membroId: membro.id,
    papel: membro.papel,
  }))
}

async function revogarFamiliaSessao(
  familiaId: string,
  motivo: string,
): Promise<void> {
  await prisma.sessaoUsuario.updateMany({
    where: {
      familiaId,
      revogadaEm: null,
    },
    data: {
      revogadaEm: new Date(),
      motivoRevogacao: motivo,
    },
  })
}

export async function cadastrarAcademia(
  dados: CadastroAcademiaInput,
) {
  const emailProprietario =
    normalizarEmail(
      dados.proprietario.email,
    )

  const emailAcademia =
    dados.academia.email
      ? normalizarEmail(
          dados.academia.email,
        )
      : null

  const cnpj = normalizarCnpj(
    dados.academia.cnpj,
  )

  const [
    usuarioExistente,
    academiaComMesmoCnpj,
  ] = await Promise.all([
    prisma.usuario.findUnique({
      where: {
        email: emailProprietario,
      },
      select: {
        id: true,
      },
    }),

    cnpj
      ? prisma.academia.findUnique({
          where: {
            cnpj,
          },
          select: {
            id: true,
          },
        })
      : Promise.resolve(null),
  ])

  if (usuarioExistente) {
    throw new AppError(
      'Já existe um usuário cadastrado com este e-mail.',
      409,
      'EMAIL_JA_CADASTRADO',
    )
  }

  if (academiaComMesmoCnpj) {
    throw new AppError(
      'Já existe uma academia cadastrada com este CNPJ.',
      409,
      'CNPJ_JA_CADASTRADO',
    )
  }

  const [senhaHash, slug] =
    await Promise.all([
      criarHashSenha(
        dados.proprietario.senha,
      ),
      gerarSlugUnico(
        dados.academia.nome,
      ),
    ])

  try {
    return await prisma.$transaction(
      async (transacao) => {
        const proprietario =
          await transacao.usuario.create({
            data: {
              nome: dados.proprietario.nome.trim(),
              email: emailProprietario,
              senhaHash,
              status: 'ATIVO',
            },
            select: {
              id: true,
              nome: true,
              email: true,
              status: true,
              criadoEm: true,
            },
          })

        const academia =
          await transacao.academia.create({
            data: {
              nome: dados.academia.nome.trim(),
              slug,
              razaoSocial:
                normalizarTextoOpcional(
                  dados.academia.razaoSocial,
                ),
              cnpj,
              email: emailAcademia,
              telefone:
                normalizarTextoOpcional(
                  dados.academia.telefone,
                ),
              status: 'ATIVA',
            },
            select: {
              id: true,
              nome: true,
              slug: true,
              status: true,
              criadaEm: true,
            },
          })

        const membro =
          await transacao.membroAcademia.create({
            data: {
              academiaId: academia.id,
              usuarioId: proprietario.id,
              papel: 'PROPRIETARIO',
              status: 'ATIVO',
              entrouEm: new Date(),
            },
            select: {
              id: true,
              papel: true,
              status: true,
              entrouEm: true,
            },
          })

        return {
          academia,
          proprietario,
          membro,
        }
      },
    )
  } catch (erro) {
    if (
      erroPrismaPossuiCodigo(
        erro,
        'P2002',
      )
    ) {
      throw new AppError(
        'E-mail, CNPJ ou identificador da academia já está em uso.',
        409,
        'DADOS_JA_CADASTRADOS',
      )
    }

    throw erro
  }
}

export async function realizarLogin(
  dados: LoginInput,
) {
  const email = normalizarEmail(
    dados.email,
  )

  const usuario =
    await prisma.usuario.findUnique({
      where: {
        email,
      },
      select: {
        id: true,
        nome: true,
        email: true,
        senhaHash: true,
        status: true,
        membrosAcademias: {
          where: {
            status: 'ATIVO',
            academia: {
              status: 'ATIVA',
            },
          },
          orderBy: {
            criadoEm: 'asc',
          },
          select: {
            id: true,
            papel: true,
            academia: {
              select: {
                id: true,
                nome: true,
                slug: true,
                status: true,
              },
            },
          },
        },
      },
    })

  if (!usuario?.senhaHash) {
    throw new AppError(
      'E-mail ou senha inválidos.',
      401,
      'CREDENCIAIS_INVALIDAS',
    )
  }

  const senhaValida =
    await verificarSenha(
      dados.senha,
      usuario.senhaHash,
    )

  if (!senhaValida) {
    throw new AppError(
      'E-mail ou senha inválidos.',
      401,
      'CREDENCIAIS_INVALIDAS',
    )
  }

  if (usuario.status !== 'ATIVO') {
    throw new AppError(
      'Este usuário não está ativo.',
      403,
      'USUARIO_NAO_ATIVO',
    )
  }

  const membrosDisponiveis = dados.cliente === 'MOBILE'
    ? usuario.membrosAcademias.filter((membro) => membro.papel === 'ALUNO')
    : usuario.membrosAcademias

  if (dados.cliente === 'MOBILE' && membrosDisponiveis.length === 0) {
    throw new AppError(
      'Este aplicativo é para alunos com acesso ativo. Consulte sua academia para ativar o acesso.',
      403,
      'ACESSO_ALUNO_NECESSARIO',
    )
  }

  if (dados.cliente === 'MOBILE' && !dados.academiaSlug && membrosDisponiveis.length > 1) {
    throw new AppError(
      'Escolha em qual academia você quer entrar.',
      409,
      'ACADEMIA_SELECAO_NECESSARIA',
      membrosDisponiveis.map(({ academia }) => ({
        mensagem: academia.nome,
        opcaoAcademia: { slug: academia.slug, nome: academia.nome },
      })),
    )
  }

  const membroAtual = dados.academiaSlug
    ? membrosDisponiveis.find((membro) => membro.academia.slug === dados.academiaSlug)
    : membrosDisponiveis.at(0)

  if (!membroAtual) {
    throw new AppError(
      'Você não possui vínculo ativo com essa academia.',
      403,
      'SEM_ACADEMIA_ATIVA',
    )
  }

  const agora = new Date()
  const refreshToken =
    await criarTokenOpaco()

  const refreshTokenHash =
    await criarHashToken(refreshToken)

  const familiaId =
    await criarFamiliaSessaoId()

  const refreshTokenExpiraEm =
    calcularExpiracaoRefreshToken()

  const atualizarSenhaHash =
    await hashSenhaPrecisaAtualizar(
      usuario.senhaHash,
    )

  const novaSenhaHash =
    atualizarSenhaHash
      ? await criarHashSenha(
          dados.senha,
        )
      : null

  const sessao =
    await prisma.$transaction(
      async (transacao) => {
        const atualizacaoUsuario = await transacao.usuario.updateMany({
          where: { id: usuario.id, senhaHash: usuario.senhaHash, status: 'ATIVO' },
          data: {
            ultimoLoginEm: agora,
            ...(novaSenhaHash
              ? {
                  senhaHash:
                    novaSenhaHash,
                }
              : {}),
          },
        })

        if (atualizacaoUsuario.count !== 1) {
          throw new AppError('E-mail ou senha inválidos.', 401, 'CREDENCIAIS_INVALIDAS')
        }
        const vinculoAtivo = await transacao.membroAcademia.findFirst({ where: { id: membroAtual.id, status: 'ATIVO', papel: membroAtual.papel, academia: { status: 'ATIVA' } }, select: { id: true } })
        if (!vinculoAtivo) throw new AppError('O vínculo com a academia não está ativo. Entre novamente.', 403, 'VINCULO_NAO_ATIVO')
        return transacao.sessaoUsuario.create({
          data: {
            usuarioId: usuario.id,
            familiaId,
            membroAcademiaId: membroAtual.id,
            refreshTokenHash,
            enderecoIp:
              dados.enderecoIp ?? null,
            agenteUsuario:
              dados.agenteUsuario ?? null,
            expiraEm:
              refreshTokenExpiraEm,
          },
          select: {
            id: true,
            expiraEm: true,
          },
        })
      },
    )

  const accessToken =
    await criarAccessToken({
      usuarioId: usuario.id,
      sessaoId: sessao.id,
      academiaId:
        membroAtual.academia.id,
      membroId: membroAtual.id,
      papel: membroAtual.papel,
    })

  return {
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      status: usuario.status,
    },

    academias: mapearAcademias(
      usuario.membrosAcademias,
    ),

    accessToken,
    refreshToken,
    refreshTokenExpiraEm:
      sessao.expiraEm,
  }
}

export async function renovarSessao(
  dados: RenovarSessaoInput,
) {
  const refreshTokenHash =
    await criarHashToken(
      dados.refreshToken,
    )

  const agora = new Date()

  const sessaoAtual =
    await prisma.sessaoUsuario.findUnique({
      where: {
        refreshTokenHash,
      },
      select: {
        id: true,
        usuarioId: true,
        familiaId: true,
        membroAcademiaId: true,
        expiraEm: true,
        revogadaEm: true,
        usuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            status: true,
            membrosAcademias: {
              where: {
                status: 'ATIVO',
                academia: {
                  status: 'ATIVA',
                },
              },
              orderBy: {
                criadoEm: 'asc',
              },
              select: {
                id: true,
                papel: true,
                academia: {
                  select: {
                    id: true,
                    nome: true,
                    slug: true,
                    status: true,
                  },
                },
              },
            },
          },
        },
      },
    })

  if (!sessaoAtual) {
    throw new AppError(
      'Refresh token inválido.',
      401,
      'REFRESH_TOKEN_INVALIDO',
    )
  }

  if (sessaoAtual.revogadaEm) {
    await revogarFamiliaSessao(
      sessaoAtual.familiaId,
      'REUTILIZACAO_DE_REFRESH_TOKEN',
    )

    throw new AppError(
      'Esta sessão não é mais válida. Entre novamente.',
      401,
      'REFRESH_TOKEN_REUTILIZADO',
    )
  }

  if (
    sessaoAtual.expiraEm.getTime() <=
    agora.getTime()
  ) {
    await revogarFamiliaSessao(
      sessaoAtual.familiaId,
      'SESSAO_EXPIRADA',
    )

    throw new AppError(
      'A sessão expirou. Entre novamente.',
      401,
      'SESSAO_EXPIRADA',
    )
  }

  if (
    sessaoAtual.usuario.status !==
    'ATIVO'
  ) {
    await revogarFamiliaSessao(
      sessaoAtual.familiaId,
      'USUARIO_NAO_ATIVO',
    )

    throw new AppError(
      'Este usuário não está ativo.',
      403,
      'USUARIO_NAO_ATIVO',
    )
  }

  const membroAtual = sessaoAtual.usuario.membrosAcademias.find(
    (membro) => membro.id === sessaoAtual.membroAcademiaId,
  )

  if (!membroAtual || (dados.cliente === 'MOBILE' && membroAtual.papel !== 'ALUNO')) {
    await revogarFamiliaSessao(sessaoAtual.familiaId, 'VINCULO_SESSAO_INVALIDO')

    throw new AppError(
      'O vínculo desta sessão mudou. Entre novamente e escolha sua academia.',
      401,
      'VINCULO_SESSAO_INVALIDO',
    )
  }

  const novoRefreshToken =
    await criarTokenOpaco()

  const novoRefreshTokenHash =
    await criarHashToken(
      novoRefreshToken,
    )

  const rotacao =
    await prisma.$transaction(
      async (transacao) => {
        await travarUsuario(transacao, sessaoAtual.usuarioId)
        const vinculoAtivo = await transacao.membroAcademia.findFirst({ where: { id: membroAtual.id, status: 'ATIVO', papel: membroAtual.papel, academia: { status: 'ATIVA' } }, select: { id: true } })
        if (!vinculoAtivo) throw new AppError('O vínculo com a academia não está ativo. Entre novamente.', 403, 'VINCULO_NAO_ATIVO')

        const atualizacao =
          await transacao.sessaoUsuario.updateMany({
            where: {
              id: sessaoAtual.id,
              revogadaEm: null,
              expiraEm: {
                gt: agora,
              },
            },
            data: {
              ultimoUsoEm: agora,
              revogadaEm: agora,
              motivoRevogacao:
                'ROTACIONADA',
            },
          })

        if (atualizacao.count !== 1) {
          await transacao.sessaoUsuario.updateMany({
            where: {
              familiaId:
                sessaoAtual.familiaId,
              revogadaEm: null,
            },
            data: {
              revogadaEm: agora,
              motivoRevogacao:
                'REUTILIZACAO_DE_REFRESH_TOKEN',
            },
          })

          return {
            reutilizado: true as const,
          }
        }

        const novaSessao =
          await transacao.sessaoUsuario.create({
            data: {
              usuarioId:
                sessaoAtual.usuarioId,
              familiaId:
                sessaoAtual.familiaId,
              membroAcademiaId: membroAtual.id,
              refreshTokenHash:
                novoRefreshTokenHash,
              enderecoIp:
                dados.enderecoIp ?? null,
              agenteUsuario:
                dados.agenteUsuario ?? null,
              expiraEm:
                sessaoAtual.expiraEm,
            },
            select: {
              id: true,
              expiraEm: true,
            },
          })

        await transacao.sessaoUsuario.update({
          where: {
            id: sessaoAtual.id,
          },
          data: {
            substituidaPorId:
              novaSessao.id,
          },
        })

        return {
          reutilizado: false as const,
          novaSessao,
        }
      },
    )

  if (rotacao.reutilizado) {
    throw new AppError(
      'Esta sessão não é mais válida. Entre novamente.',
      401,
      'REFRESH_TOKEN_REUTILIZADO',
    )
  }

  const accessToken =
    await criarAccessToken({
      usuarioId:
        sessaoAtual.usuario.id,
      sessaoId:
        rotacao.novaSessao.id,
      academiaId:
        membroAtual.academia.id,
      membroId: membroAtual.id,
      papel: membroAtual.papel,
    })

  return {
    usuario: {
      id: sessaoAtual.usuario.id,
      nome: sessaoAtual.usuario.nome,
      email:
        sessaoAtual.usuario.email,
      status:
        sessaoAtual.usuario.status,
    },

    academias: mapearAcademias(
      sessaoAtual.usuario
        .membrosAcademias,
    ),

    accessToken,
    refreshToken: novoRefreshToken,
    refreshTokenExpiraEm:
      rotacao.novaSessao.expiraEm,
  }
}

export async function encerrarSessao(
  refreshToken: string,
): Promise<void> {
  const refreshTokenHash =
    await criarHashToken(refreshToken)

  const sessao = await prisma.sessaoUsuario.findUnique({
    where: { refreshTokenHash },
    select: { id: true, familiaId: true },
  })

  if (!sessao) return

  const agora = new Date()
  const revogacao = { revogadaEm: agora, motivoRevogacao: 'LOGOUT' }

  await prisma.$transaction(async (transacao) => {
    // Lock the token being presented before checking for a new rotation.
    await transacao.sessaoUsuario.updateMany({
      where: { id: sessao.id, revogadaEm: null },
      data: { ...revogacao, ultimoUsoEm: agora },
    })
    await transacao.sessaoUsuario.updateMany({
      where: { familiaId: sessao.familiaId, revogadaEm: null },
      data: revogacao,
    })
  })
}

export async function buscarUsuarioAutenticado(
  dados: {
    usuarioId: string
    academiaId: string
    membroId: string
  },
) {
  const usuario =
    await prisma.usuario.findUnique({
      where: {
        id: dados.usuarioId,
      },
      select: {
        id: true,
        nome: true,
        email: true,
        status: true,
        emailVerificadoEm: true,
        ultimoLoginEm: true,
        criadoEm: true,
        membrosAcademias: {
          where: {
            status: 'ATIVO',
            academia: {
              status: 'ATIVA',
            },
          },
          select: {
            id: true,
            papel: true,
            status: true,
            entrouEm: true,
            academia: {
              select: {
                id: true,
                nome: true,
                slug: true,
                status: true,
                email: true,
                telefone: true,
              },
            },
          },
        },
      },
    })

  if (!usuario) {
    throw new AppError(
      'Usuário autenticado não encontrado.',
      401,
      'USUARIO_AUTENTICADO_NAO_ENCONTRADO',
    )
  }

  const membroAtual =
    usuario.membrosAcademias.find(
      (membro) =>
        membro.id === dados.membroId &&
        membro.academia.id ===
          dados.academiaId,
    )

  if (!membroAtual) {
    throw new AppError(
      'O vínculo com a academia não está ativo.',
      403,
      'VINCULO_NAO_ATIVO',
    )
  }

  return {
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      status: usuario.status,
      emailVerificadoEm:
        usuario.emailVerificadoEm,
      ultimoLoginEm:
        usuario.ultimoLoginEm,
      criadoEm: usuario.criadoEm,
    },

    academiaAtual: {
      id: membroAtual.academia.id,
      nome: membroAtual.academia.nome,
      slug: membroAtual.academia.slug,
      status:
        membroAtual.academia.status,
      email:
        membroAtual.academia.email,
      telefone:
        membroAtual.academia.telefone,
      membroId: membroAtual.id,
      papel: membroAtual.papel,
      statusMembro:
        membroAtual.status,
      entrouEm: membroAtual.entrouEm,
    },

    academias: mapearAcademias(
      usuario.membrosAcademias,
    ),
  }
}