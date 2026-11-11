import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { AppError } from '../lib/app-error.js'
import { prisma } from '../lib/prisma.js'

import {
  verificarAccessToken,
  type DadosAccessToken,
} from '../lib/tokens.js'

function extrairAccessToken(
  request: Request,
): string | null {
  const authorization =
    request.get('authorization')

  if (!authorization) {
    return null
  }

  const partes = authorization
    .trim()
    .split(/\s+/)

  if (partes.length !== 2) {
    return null
  }

  const [tipo, token] = partes

  if (
    tipo?.toLowerCase() !== 'bearer' ||
    !token
  ) {
    return null
  }

  return token
}

export async function autenticar(
  request: Request,
  _response: Response,
  next: NextFunction,
): Promise<void> {
  const accessToken =
    extrairAccessToken(request)

  if (!accessToken) {
    next(
      new AppError(
        'Access token não informado.',
        401,
        'ACCESS_TOKEN_NAO_INFORMADO',
      ),
    )

    return
  }

  let dadosAccessToken: DadosAccessToken

  try {
    dadosAccessToken =
      await verificarAccessToken(accessToken)
  } catch {
    next(
      new AppError(
        'Access token inválido ou expirado.',
        401,
        'ACCESS_TOKEN_INVALIDO',
      ),
    )

    return
  }

  const {
    usuarioId,
    sessaoId,
    academiaId,
    membroId,
    papel,
  } = dadosAccessToken

  if (!academiaId || !membroId || !papel) {
    next(
      new AppError(
        'O token não possui o contexto da academia.',
        401,
        'CONTEXTO_ACADEMIA_AUSENTE',
      ),
    )

    return
  }

  try {
    const sessao =
      await prisma.sessaoUsuario.findUnique({
        where: {
          id: sessaoId,
        },
        select: {
          id: true,
          usuarioId: true,
          membroAcademiaId: true,
          criadoEm: true,
          expiraEm: true,
          revogadaEm: true,
          usuario: {
            select: {
              status: true,
              membrosAcademias: {
                where: {
                  id: membroId,
                  academiaId,
                  status: 'ATIVO',
                  academia: {
                    status: 'ATIVA',
                  },
                },
                take: 1,
                select: {
                  id: true,
                  academiaId: true,
                  papel: true,
                },
              },
            },
          },
        },
      })

    const agora = new Date()

    if (
      !sessao ||
      sessao.usuarioId !== usuarioId ||
      (sessao.membroAcademiaId !== null && sessao.membroAcademiaId !== membroId) ||
      sessao.revogadaEm ||
      sessao.expiraEm.getTime() <=
        agora.getTime()
    ) {
      throw new AppError(
        'A sessão é inválida ou expirou.',
        401,
        'SESSAO_INVALIDA',
      )
    }

    if (sessao.usuario.status !== 'ATIVO') {
      throw new AppError(
        'Este usuário não está ativo.',
        403,
        'USUARIO_NAO_ATIVO',
      )
    }

    const membro =
      sessao.usuario.membrosAcademias.at(0)

    // Legacy sessions have no stored membership. Revoke only the JWT's academy context.
    if (sessao.membroAcademiaId === null && await prisma.operacaoEquipe.findFirst({
      where: { academiaId, alvoMembroId: membroId, acao: 'ALTERAR_SITUACAO', criadoEm: { gte: sessao.criadoEm } },
      select: { id: true },
    })) {
      throw new AppError('O acesso deste vínculo foi encerrado. Entre novamente.', 401, 'SESSAO_INVALIDA')
    }

    if (!membro) {
      throw new AppError(
        'O vínculo com a academia não está ativo.',
        403,
        'VINCULO_NAO_ATIVO',
      )
    }

    if (membro.papel !== papel) {
      throw new AppError(
        'O nível de acesso do usuário foi alterado.',
        403,
        'PAPEL_DESATUALIZADO',
      )
    }

    request.autenticacao = {
      usuarioId,
      sessaoId,
      academiaId: membro.academiaId,
      membroId: membro.id,
      papel: membro.papel,
    }

    next()
  } catch (erro) {
    next(erro)
  }
}
