import {
  Algorithm,
  Version,
  hash,
  parseOptions,
  verify,
} from '@node-rs/argon2'

const politicaArgon2 = {
  algorithm: Algorithm.Argon2id,
  version: Version.V0x13,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
} as const

export async function criarHashSenha(senha: string): Promise<string> {
  return hash(senha, politicaArgon2)
}

export async function verificarSenha(
  senha: string,
  hashArmazenado: string,
): Promise<boolean> {
  try {
    return await verify(hashArmazenado, senha)
  } catch {
    return false
  }
}

export function hashSenhaPrecisaAtualizar(hashArmazenado: string): boolean {
  try {
    const parametros = parseOptions(hashArmazenado)

    return (
      parametros.algorithm !== politicaArgon2.algorithm ||
      parametros.version !== politicaArgon2.version ||
      parametros.memoryCost !== politicaArgon2.memoryCost ||
      parametros.timeCost !== politicaArgon2.timeCost ||
      parametros.parallelism !== politicaArgon2.parallelism ||
      parametros.outputLen !== politicaArgon2.outputLen ||
      parametros.saltLen < 16
    )
  } catch {
    return true
  }
}