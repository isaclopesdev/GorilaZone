import type { PapelMembro } from '@/features/auth/types/auth.types'
export const papeisGestao: PapelMembro[] = ['PROPRIETARIO', 'ADMINISTRADOR', 'RECEPCIONISTA']
export const papeisTecnicos: PapelMembro[] = ['PROPRIETARIO', 'ADMINISTRADOR', 'PROFESSOR']
export const papeisDirecao: PapelMembro[] = ['PROPRIETARIO', 'ADMINISTRADOR']
export const acessoPorModulo: Record<string, PapelMembro[]> = {
  dashboard: papeisGestao, alunos: papeisGestao, equipe: papeisDirecao,
  planos: papeisGestao, pagamentos: papeisGestao, treinos: papeisTecnicos,
  avaliacoes: papeisTecnicos, frequencia: papeisGestao, comunicacao: [...papeisGestao, 'PROFESSOR'],
  acompanhamento: [...papeisGestao, 'PROFESSOR'], retencao: papeisTecnicos, relatorios: papeisGestao,
}
export function podeAcessarModulo(papel: PapelMembro, modulo: string): boolean {
  return acessoPorModulo[modulo]?.includes(papel) ?? false
}
export function inicioDoPerfil(papel: PapelMembro): string {
  return papel === 'PROFESSOR' ? '/app/treinos' : '/app/dashboard'
}
