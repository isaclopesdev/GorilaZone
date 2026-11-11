import { ApiError } from '@/core/http/api-error'
import type { CargoEquipe, ProfessorEquipe } from './types/equipe.types'
export const cargos: Record<CargoEquipe, string> = { PROPRIETARIO: 'Proprietário', ADMINISTRADOR: 'Administrador', RECEPCIONISTA: 'Recepcionista', PROFESSOR: 'Professor' }
export const situacoes: Record<string, string> = { CONVIDADO: 'Convidado', ATIVO: 'Ativo', BLOQUEADO: 'Bloqueado', INATIVO: 'Inativo', PENDENTE: 'Pendente', ACEITO: 'Aceito', EXPIRADO: 'Expirado', REVOGADO: 'Revogado' }
export const dataHora = (data: string) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(data))
export const mensagemErro = (e: unknown) => e instanceof ApiError ? e.message : 'Não foi possível concluir. Tente novamente.'
export function lerProfessor(form: FormData): ProfessorEquipe {
  return { cref: String(form.get('cref') ?? '').trim() || null, especialidades: String(form.get('especialidades') ?? '').split(',').map(s => s.trim()).filter(Boolean), observacoes: String(form.get('observacoes') ?? '').trim() || null }
}
