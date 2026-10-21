import {
  createHmac,
  timingSafeEqual,
} from 'node:crypto'

import { env } from '../config/env.js'
import { AppError } from './app-error.js'

type PayloadCheckin = {
  v: 1
  academiaId: string
  alunoId: string
  membroId: string
  exp: number
}

const TTL_SEGUNDOS = 120

function assinar(
  payloadBase64: string,
): string {
  return createHmac(
    'sha256',
    env.jwtAccessSecret,
  )
    .update(
      `gorilazone-checkin-v1.${payloadBase64}`,
    )
    .digest('base64url')
}

export function gerarCheckinToken(
  dados: {
    academiaId: string
    alunoId: string
    membroId: string
  },
) {
  const agora =
    Math.floor(
      Date.now() / 1000,
    )

  const payload: PayloadCheckin = {
    v: 1,
    academiaId:
      dados.academiaId,
    alunoId:
      dados.alunoId,
    membroId:
      dados.membroId,
    exp:
      agora +
      TTL_SEGUNDOS,
  }

  const payloadBase64 =
    Buffer.from(
      JSON.stringify(payload),
      'utf8',
    ).toString('base64url')

  const assinatura =
    assinar(payloadBase64)

  return {
    token:
      `${payloadBase64}.${assinatura}`,

    expiraEm:
      new Date(
        payload.exp * 1000,
      ),
  }
}

export function verificarCheckinToken(
  token: string,
): PayloadCheckin {
  const partes =
    token.split('.')

  if (
    partes.length !== 2
  ) {
    throw new AppError(
      'QR Code inválido.',
      422,
      'QR_INVALIDO',
    )
  }

  const [
    payloadBase64,
    assinaturaRecebida,
  ] = partes

  if (
    !payloadBase64 ||
    !assinaturaRecebida
  ) {
    throw new AppError(
      'QR Code inválido.',
      422,
      'QR_INVALIDO',
    )
  }

  const assinaturaEsperada =
    assinar(
      payloadBase64,
    )

  const bufferRecebido =
    Buffer.from(
      assinaturaRecebida,
      'utf8',
    )

  const bufferEsperado =
    Buffer.from(
      assinaturaEsperada,
      'utf8',
    )

  if (
    bufferRecebido.length !==
      bufferEsperado.length ||
    !timingSafeEqual(
      bufferRecebido,
      bufferEsperado,
    )
  ) {
    throw new AppError(
      'QR Code inválido.',
      422,
      'QR_INVALIDO',
    )
  }

  let payload: unknown

  try {
    payload =
      JSON.parse(
        Buffer.from(
          payloadBase64,
          'base64url',
        ).toString('utf8'),
      )
  } catch {
    throw new AppError(
      'QR Code inválido.',
      422,
      'QR_INVALIDO',
    )
  }

  if (
    typeof payload !==
      'object' ||
    payload === null
  ) {
    throw new AppError(
      'QR Code inválido.',
      422,
      'QR_INVALIDO',
    )
  }

  const dados =
    payload as Partial<PayloadCheckin>

  if (
    dados.v !== 1 ||
    typeof dados.academiaId !==
      'string' ||
    typeof dados.alunoId !==
      'string' ||
    typeof dados.membroId !==
      'string' ||
    typeof dados.exp !==
      'number'
  ) {
    throw new AppError(
      'QR Code inválido.',
      422,
      'QR_INVALIDO',
    )
  }

  const agora =
    Math.floor(
      Date.now() / 1000,
    )

  if (
    dados.exp <= agora
  ) {
    throw new AppError(
      'Este QR Code expirou.',
      410,
      'QR_EXPIRADO',
    )
  }

  return dados as PayloadCheckin
}