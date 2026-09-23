export type StatusUsuario =
  | 'PENDENTE'
  | 'ATIVO'
  | 'BLOQUEADO'
  | 'DESATIVADO'

export type StatusAcademia =
  | 'PENDENTE'
  | 'ATIVA'
  | 'SUSPENSA'
  | 'CANCELADA'

export type StatusMembro =
  | 'CONVIDADO'
  | 'ATIVO'
  | 'BLOQUEADO'
  | 'INATIVO'

export type PapelMembro =
  | 'PROPRIETARIO'
  | 'ADMINISTRADOR'
  | 'RECEPCIONISTA'
  | 'PROFESSOR'
  | 'ALUNO'

export type UsuarioAutenticado = {
  id: string
  nome: string
  email: string
  status: StatusUsuario
}

export type AcademiaVinculada = {
  id: string
  nome: string
  slug: string
  status: StatusAcademia
  membroId: string
  papel: PapelMembro
}

export type DadosAutenticacao = {
  usuario: UsuarioAutenticado
  academias: AcademiaVinculada[]
  accessToken: string
  refreshTokenExpiraEm: string
}

export type UsuarioSessao = UsuarioAutenticado & {
  emailVerificadoEm: string | null
  ultimoLoginEm: string | null
  criadoEm: string
}

export type AcademiaAtual = AcademiaVinculada & {
  email: string | null
  telefone: string | null
  statusMembro: StatusMembro
  entrouEm: string | null
}

export type SessaoAtual = {
  usuario: UsuarioSessao
  academiaAtual: AcademiaAtual
  academias: AcademiaVinculada[]
}

export type RespostaApi<T> = {
  message: string
  data: T
}