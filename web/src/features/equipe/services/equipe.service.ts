import { api } from '@/core/http/api'
import { normalizarErroApi } from '@/core/http/api-error'
import type { RespostaApi } from '@/features/auth/types/auth.types'
import type { ConvitePublico, DadosConviteEquipe, FiltrosEquipe, ListaEquipe, MembroEquipe, ProfessorEquipe, ResultadoConvite, SituacaoEquipe } from '../types/equipe.types'

async function extrair<T>(requisicao: Promise<{ data: RespostaApi<T> }>): Promise<T> {
  try { return (await requisicao).data.data } catch (erro) { throw normalizarErroApi(erro) }
}
export const listarEquipe = (filtros: FiltrosEquipe, signal?: AbortSignal) => extrair(api.get<RespostaApi<ListaEquipe>>('/equipe', { params: filtros, signal }))
export const buscarMembro = (id: string, signal?: AbortSignal) => extrair(api.get<RespostaApi<{ membro: MembroEquipe }>>(`/equipe/${encodeURIComponent(id)}`, { signal }))
export const convidar = (dados: DadosConviteEquipe) => extrair(api.post<RespostaApi<ResultadoConvite>>('/equipe/convites', dados))
export const reemitir = (id: string, enviarEmail: boolean) => extrair(api.post<RespostaApi<ResultadoConvite>>(`/equipe/convites/${encodeURIComponent(id)}/reemitir`, { enviarEmail }))
export const revogar = (id: string) => extrair(api.post<RespostaApi<unknown>>(`/equipe/convites/${encodeURIComponent(id)}/revogar`))
export const editarMembro = (id: string, dados: { nome: string; professor?: ProfessorEquipe }) => extrair(api.patch<RespostaApi<{ membro: MembroEquipe }>>(`/equipe/${encodeURIComponent(id)}`, dados))
export const alterarSituacao = (id: string, status: Exclude<SituacaoEquipe, 'CONVIDADO'>) => extrair(api.patch<RespostaApi<{ membro: MembroEquipe }>>(`/equipe/${encodeURIComponent(id)}/status`, { status }))
export const consultarConvite = (token: string) => extrair(api.post<RespostaApi<{ convite: ConvitePublico }>>('/public/equipe/convites/consultar', { token }))
export const aceitarConvite = (token: string, senha: string, confirmacaoSenha?: string) => extrair(api.post<RespostaApi<unknown>>('/public/equipe/convites/aceitar', { token, senha, ...(confirmacaoSenha === undefined ? {} : { confirmacaoSenha }) }))
