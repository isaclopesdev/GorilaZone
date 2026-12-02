import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'

export const categorias = { ADMINISTRATIVA: 'Administrativa', TECNICA: 'Técnica' }
export const prioridades = { BAIXA: 'Baixa', NORMAL: 'Normal', ALTA: 'Alta' }
export const situacoes = { ABERTA: 'Aberta', EM_ANDAMENTO: 'Em andamento', AGUARDANDO_RETORNO: 'Aguardando retorno', CONCLUIDA: 'Concluída', CANCELADA: 'Cancelada' }
export const acoes = { REGISTRAR: 'Registrar atendimento', INICIAR: 'Iniciar atendimento', AGUARDAR: 'Combinar retorno', REAGENDAR: 'Alterar prazo', CONCLUIR: 'Concluir', ATRIBUIR: 'Alterar responsável', CANCELAR: 'Cancelar tarefa', REABRIR: 'Reabrir tarefa' }
export const canais = { PRESENCIAL: 'Presencial', TELEFONE: 'Telefone', WHATSAPP: 'WhatsApp', EMAIL: 'E-mail', APP: 'Aplicativo', OUTRO: 'Outro' }
export type Categoria = keyof typeof categorias
export type Membro = { id: string; status: string; papel: string; usuario: { nome: string; status: string } }
export type Tarefa = {
  id: string; titulo: string; categoria: Categoria; situacao: keyof typeof situacoes; prioridade: keyof typeof prioridades
  prazo: string; versao: number; responsavel: Membro | null; aluno: { id: string; matricula: string; membro: { usuario: { nome: string } } } | null
  proximaAcao: string | null; proximaData: string | null
  evidencia?: { calculadoEm: string; nivel: string; motivos: string[]; frequencias30d: number; treinos30d: number } | null
}
type Paginacao = { pagina: number; total: number; totalPaginas: number }
export type Evento = { id: string; acao: string; resultado: string; observacao: string | null; canal: keyof typeof canais | null; criadoEm: string; autor: { usuario: { nome: string } }; proximaAcao: string | null; dataPrevista: string | null }
export type Filtros = Record<string, string | number | undefined>
type Corpo = Record<string, string | number | null | undefined>
async function extrair<T>(r: Promise<{ data: RespostaApi<T> }>) {
  try { return (await r).data.data } catch (erro) { throw normalizarErroApi(erro) }
}
const raiz = '/acompanhamento'
export const listar = (params: Filtros, signal: AbortSignal) => extrair(api.get<RespostaApi<{ tarefas: Tarefa[]; paginacao: Paginacao }>>(raiz, { params, signal }))
export const detalhe = (id: string, pagina: number, signal: AbortSignal) => extrair(api.get<RespostaApi<{ tarefa: Tarefa; historico: Evento[]; paginacao: Paginacao }>>(raiz + '/' + encodeURIComponent(id), { params: { pagina, limite: 12 }, signal }))
export const gravar = (rota: string, dados: Corpo) => extrair(api.post<RespostaApi<{ id: string; reutilizada: boolean }>>(raiz + rota, dados))
export const dia = (x: string) => x.slice(0, 10).split('-').reverse().join('/')
export const momento = (x: string) => new Date(x).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
export const nomeResponsavel = (t: Tarefa) => !t.responsavel ? 'Sem responsável' :
  t.responsavel.usuario.nome + (t.responsavel.status !== 'ATIVO' || t.responsavel.usuario.status !== 'ATIVO' ? ' (indisponível)' : '')
