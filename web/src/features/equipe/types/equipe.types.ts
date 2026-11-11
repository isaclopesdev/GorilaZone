import type { PapelMembro } from '@/features/auth/types/auth.types'
export type CargoEquipe = Exclude<PapelMembro, 'ALUNO'>
export type SituacaoEquipe = 'CONVIDADO' | 'ATIVO' | 'BLOQUEADO' | 'INATIVO'
export type ConviteEquipe = { id: string; email: string; papel: CargoEquipe; status: 'PENDENTE' | 'ACEITO' | 'EXPIRADO' | 'REVOGADO'; criadoEm: string; expiraEm: string; aceitoEm: string | null; revogadoEm: string | null }
export type ProfessorEquipe = { id?: string; cref: string | null; especialidades: string[]; observacoes: string | null; atualizadoEm?: string }
export type MembroEquipe = { id: string; papel: CargoEquipe; status: SituacaoEquipe; entrouEm: string | null; criadoEm: string; atualizadoEm: string; desativadoEm: string | null;
  usuario: { id: string; nome: string; email: string; status: string }; professor: ProfessorEquipe | null; convite: ConviteEquipe | null;
  emailDisponivel?: boolean; convites?: ConviteEquipe[]; operacoes?: { id: string; acao: string; criadoEm: string; detalhes: Record<string, unknown>; autor: { usuario: { nome: string } } }[] }
export type FiltrosEquipe = { pagina: number; limite: number; busca: string; papel: string; status: string }
export type ListaEquipe = { membros: MembroEquipe[]; paginacao: { pagina: number; total: number; totalPaginas: number }; emailDisponivel: boolean }
export type DadosConviteEquipe = { nome: string; email: string; papel: Exclude<CargoEquipe, 'PROPRIETARIO'>; enviarEmail: boolean; professor?: Omit<ProfessorEquipe, 'id' | 'atualizadoEm'> }
export type ResultadoConvite = { convite: ConviteEquipe; membro: MembroEquipe; linkAceite: string; email: { disponivel: boolean; estado: 'NAO_SOLICITADO' | 'INDISPONIVEL' | 'ACEITO_SMTP' | 'FALHOU' } }
export type ConvitePublico = { academia: { nome: string; slug: string }; papel: CargoEquipe; email: string; expiraEm: string; contaExistente: boolean }
