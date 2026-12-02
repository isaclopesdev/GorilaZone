import { z } from 'zod'

export const categoria = z.enum(['ADMINISTRATIVA', 'TECNICA'])
export const prioridade = z.enum(['BAIXA', 'NORMAL', 'ALTA'])
export const situacao = z.enum(['ABERTA', 'EM_ANDAMENTO', 'AGUARDANDO_RETORNO', 'CONCLUIDA', 'CANCELADA'])
const canal = z.enum(['PRESENCIAL', 'TELEFONE', 'WHATSAPP', 'EMAIL', 'APP', 'OUTRO'])
const texto = (max: number) => z.string().trim().min(1).max(max)
const dia = z.iso.date()
export const pagina = z.strictObject({
  pagina: z.coerce.number().int().min(1).max(100000).default(1),
  limite: z.coerce.number().int().min(1).max(100).default(20),
})
export const filtros = pagina.extend({
  busca: texto(140).optional(), alunoId: z.uuid().optional(),
  categoria: categoria.optional(), situacao: situacao.optional(), prioridade: prioridade.optional(),
  responsavelId: z.union([z.uuid(), z.literal('SEM')]).optional(),
  prazo: z.enum(['ATRASADAS', 'HOJE']).optional(), risco: z.enum(['BAIXO','MEDIO','ALTO']).optional(),
})
export const criar = z.strictObject({
  operacaoId: z.uuid(), titulo: texto(140), categoria, prazo: dia, prioridade: prioridade.default('NORMAL'),
  alunoId: z.uuid().optional(), responsavelId: z.uuid().optional(),
  observacao: texto(1500).optional(), origem: z.enum(['MANUAL', 'RETENCAO']).default('MANUAL'),
}).refine(d => d.origem !== 'RETENCAO' || (d.alunoId && d.categoria === 'TECNICA'), {
  message: 'Um alerta de retenção precisa de aluno e categoria técnica.',
})
const base = z.strictObject({ operacaoId: z.uuid(), versao: z.number().int().positive(), observacao: texto(1500).optional() })
export const interagir = z.discriminatedUnion('acao', [
  base.extend({ acao: z.literal('ATRIBUIR'), responsavelId: z.uuid().nullable() }),
  base.extend({ acao: z.literal('INICIAR') }),
  base.extend({ acao: z.literal('REGISTRAR'), resultado: texto(500), canal: canal.optional() }),
  base.extend({ acao: z.literal('AGUARDAR'), resultado: texto(500), proximaAcao: texto(500), proximaData: dia, canal: canal.optional() }),
  base.extend({ acao: z.literal('REAGENDAR'), prazo: dia, resultado: texto(500) }),
  base.extend({ acao: z.literal('CONCLUIR'), resultado: texto(500) }),
  base.extend({ acao: z.literal('CANCELAR'), resultado: texto(500) }),
  base.extend({ acao: z.literal('REABRIR'), resultado: texto(500) }),
])
export type Criacao = z.infer<typeof criar>
export type Interacao = z.infer<typeof interagir>
export type Filtros = z.infer<typeof filtros>
export type Pagina = z.infer<typeof pagina>
