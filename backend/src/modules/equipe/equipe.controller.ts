import type { Request, RequestHandler } from 'express'
import type { ZodType } from 'zod'
import { AppError } from '../../lib/app-error.js'
import * as schema from './equipe.schema.js'
import * as service from './equipe.service.js'

function validar<T>(schema: ZodType<T>, dados: unknown): T {
  const resultado = schema.safeParse(dados)
  if (!resultado.success) throw new AppError('Confira os dados informados.', 422, 'VALIDATION_ERROR', resultado.error.issues.map(e => ({ campo: e.path.join('.'), mensagem: e.message })))
  return resultado.data
}
function contexto(req: Request): service.ContextoEquipe {
  const a = req.autenticacao
  if (!a?.academiaId || !a.membroId) throw new AppError('Sessão indisponível.', 401, 'CONTEXTO_AUTENTICACAO_AUSENTE')
  return { academiaId: a.academiaId, membroSolicitanteId: a.membroId, papelSolicitante: a.papel }
}
function formatarMembro<T extends { perfilProfessor: unknown }>(membro: T) {
  const { perfilProfessor, ...resto } = membro
  return { ...resto, professor: perfilProfessor }
}
function tratar(acao: (req: Request) => Promise<unknown>, status = 200): RequestHandler {
  return async (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    try { res.status(status).json({ message: 'Operação concluída com sucesso.', data: await acao(req) }) } catch (e) { next(e) }
  }
}
export const listarEquipeController = tratar(async req => {
  const r = await service.listarEquipe(contexto(req).academiaId, validar(schema.listarEquipeQuerySchema, req.query))
  return { ...r, membros: r.membros.map(formatarMembro) }
})
export const buscarMembroEquipePorIdController = tratar(async req => ({ membro: formatarMembro(await service.buscarMembroEquipePorId(contexto(req).academiaId, validar(schema.membroEquipeIdParamsSchema, req.params).membroId)) }))
export const atualizarMembroEquipeController = tratar(async req => ({ membro: formatarMembro(await service.atualizarMembroEquipe(contexto(req), validar(schema.membroEquipeIdParamsSchema, req.params).membroId, validar(schema.atualizarMembroEquipeSchema, req.body))) }))
export const atualizarStatusMembroEquipeController = tratar(async req => ({ membro: formatarMembro(await service.atualizarStatusMembroEquipe(contexto(req), validar(schema.membroEquipeIdParamsSchema, req.params).membroId, validar(schema.atualizarStatusMembroEquipeSchema, req.body))) }))
export const criarConviteEquipeController = tratar(async req => {
  const r = await service.criarConviteEquipe(contexto(req), validar(schema.criarConviteEquipeSchema, req.body))
  return { ...r, membro: formatarMembro(r.membro) }
}, 201)
export const reemitirConviteEquipeController = tratar(async req => {
  const r = await service.gerenciarConviteEquipe(contexto(req), validar(schema.conviteEquipeIdParamsSchema, req.params).conviteId, 'REEMITIR', validar(schema.reemitirConviteEquipeSchema, req.body ?? {}).enviarEmail)
  return 'membro' in r && r.membro ? { ...r, membro: formatarMembro(r.membro) } : r
})
export const revogarConviteEquipeController = tratar(async req => service.gerenciarConviteEquipe(contexto(req), validar(schema.conviteEquipeIdParamsSchema, req.params).conviteId, 'REVOGAR'))
export const consultarConviteEquipeController = tratar(async req => ({ convite: await service.consultarConviteEquipe(validar(schema.consultarConviteEquipeSchema, req.body).token) }))
export const aceitarConviteEquipeController = tratar(async req => {
  const r = await service.aceitarConviteEquipe(validar(schema.aceitarConviteEquipeSchema, req.body))
  return { ...r, membro: formatarMembro(r.membro) }
})
