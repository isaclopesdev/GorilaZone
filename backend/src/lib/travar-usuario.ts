import type { Prisma } from '../generated/prisma/client.js'

export async function travarUsuario(transacao: Prisma.TransactionClient, usuarioId: string) {
  await transacao.$queryRaw`SELECT "id" FROM "usuarios" WHERE "id" = ${usuarioId}::uuid FOR UPDATE`
}
