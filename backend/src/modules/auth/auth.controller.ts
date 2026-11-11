import type {
  NextFunction,
  Request,
  Response,
} from 'express'

import { env } from '../../config/env.js'
import { AppError } from '../../lib/app-error.js'

import {
  cadastroAcademiaSchema,
  encerrarSessaoSchema,
  loginSchema,
  renovarSessaoSchema,
} from './auth.schema.js'

import {
  buscarUsuarioAutenticado,
  cadastrarAcademia,
  encerrarSessao,
  realizarLogin,
  renovarSessao,
} from './auth.service.js'

const NOME_COOKIE_REFRESH_TOKEN =
  'gorilazone_refresh_token'

function obterEnderecoIp(
  request: Request,
): string | null {
  return (
    request.ip ??
    request.socket.remoteAddress ??
    null
  )
}

function obterAgenteUsuario(
  request: Request,
): string | null {
  return (
    request
      .get('user-agent')
      ?.slice(0, 500) ?? null
  )
}

function obterRefreshTokenDoCookie(
  request: Request,
): string | undefined {
  const valor =
    request.cookies?.[
      NOME_COOKIE_REFRESH_TOKEN
    ]

  return typeof valor === 'string'
    ? valor
    : undefined
}

function definirCookieRefreshToken(
  response: Response,
  refreshToken: string,
  refreshTokenExpiraEm: Date,
): void {
  response.cookie(
    NOME_COOKIE_REFRESH_TOKEN,
    refreshToken,
    {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: 'strict',
      path: '/api/auth',
      expires: refreshTokenExpiraEm,
      maxAge: Math.max(
        refreshTokenExpiraEm.getTime() -
          Date.now(),
        0,
      ),
    },
  )
}

function removerCookieRefreshToken(
  response: Response,
): void {
  response.clearCookie(
    NOME_COOKIE_REFRESH_TOKEN,
    {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: 'strict',
      path: '/api/auth',
    },
  )
}

export async function cadastrarAcademiaController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const dados =
      cadastroAcademiaSchema.parse(
        request.body,
      )

    const resultado =
      await cadastrarAcademia(dados)

    response.status(201).json({
      message:
        'Academia e proprietário cadastrados com sucesso.',
      data: resultado,
    })
  } catch (erro) {
    next(erro)
  }
}

export async function realizarLoginController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const dados =
      loginSchema.parse(request.body)

    const resultado =
      await realizarLogin({
        email: dados.email,
        senha: dados.senha,
        cliente: dados.cliente,
        academiaSlug: dados.academiaSlug,
        enderecoIp:
          obterEnderecoIp(request),
        agenteUsuario:
          obterAgenteUsuario(request),
      })

    const {
      refreshToken,
      ...dadosPublicos
    } = resultado

    if (dados.cliente === 'WEB') {
      definirCookieRefreshToken(
        response,
        refreshToken,
        resultado.refreshTokenExpiraEm,
      )
    }

    response.status(200).json({
      message:
        'Login realizado com sucesso.',
      data: {
        ...dadosPublicos,
        ...(dados.cliente === 'MOBILE'
          ? {
              refreshToken,
            }
          : {}),
      },
    })
  } catch (erro) {
    next(erro)
  }
}

export async function renovarSessaoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const dados =
      renovarSessaoSchema.parse(
        request.body,
      )

    const refreshToken =
      dados.cliente === 'WEB'
        ? obterRefreshTokenDoCookie(
            request,
          )
        : dados.refreshToken

    if (!refreshToken) {
      throw new AppError(
        'Refresh token não informado.',
        401,
        'REFRESH_TOKEN_NAO_INFORMADO',
      )
    }

    const resultado =
      await renovarSessao({
        refreshToken,
        cliente: dados.cliente,
        enderecoIp:
          obterEnderecoIp(request),
        agenteUsuario:
          obterAgenteUsuario(request),
      })

    const {
      refreshToken: novoRefreshToken,
      ...dadosPublicos
    } = resultado

    if (dados.cliente === 'WEB') {
      definirCookieRefreshToken(
        response,
        novoRefreshToken,
        resultado.refreshTokenExpiraEm,
      )
    }

    response.status(200).json({
      message:
        'Sessão renovada com sucesso.',
      data: {
        ...dadosPublicos,
        ...(dados.cliente === 'MOBILE'
          ? {
              refreshToken:
                novoRefreshToken,
            }
          : {}),
      },
    })
  } catch (erro) {
    removerCookieRefreshToken(response)
    next(erro)
  }
}

export async function encerrarSessaoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const dados =
      encerrarSessaoSchema.parse(
        request.body,
      )

    const refreshToken =
      dados.cliente === 'WEB'
        ? obterRefreshTokenDoCookie(
            request,
          )
        : dados.refreshToken

    if (refreshToken) {
      await encerrarSessao(
        refreshToken,
      )
    }

    removerCookieRefreshToken(response)

    response.status(200).json({
      message:
        'Logout realizado com sucesso.',
    })
  } catch (erro) {
    removerCookieRefreshToken(response)
    next(erro)
  }
}

export async function obterUsuarioAutenticadoController(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const autenticacao =
      request.autenticacao

    if (!autenticacao) {
      throw new AppError(
        'Usuário não autenticado.',
        401,
        'USUARIO_NAO_AUTENTICADO',
      )
    }

    const resultado =
      await buscarUsuarioAutenticado({
        usuarioId:
          autenticacao.usuarioId,
        academiaId:
          autenticacao.academiaId,
        membroId:
          autenticacao.membroId,
      })

    response.status(200).json({
      message:
        'Usuário autenticado encontrado.',
      data: resultado,
    })
  } catch (erro) {
    next(erro)
  }
}