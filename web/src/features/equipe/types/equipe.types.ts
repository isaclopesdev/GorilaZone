import type {
  PapelMembro,
  StatusMembro,
  StatusUsuario,
} from '@/features/auth/types/auth.types'

export type PapelEquipe = Exclude<
  PapelMembro,
  'ALUNO'
>

export type PapelConviteEquipe =
  | 'ADMINISTRADOR'
  | 'RECEPCIONISTA'
  | 'PROFESSOR'

export type StatusGerenciavelEquipe =
  | 'ATIVO'
  | 'BLOQUEADO'
  | 'INATIVO'

export type UsuarioEquipeListagem = {
  id: string
  nome: string
  email: string
  status: StatusUsuario
  emailVerificadoEm: string | null
  ultimoLoginEm: string | null
}

export type UsuarioEquipeDetalhado =
  UsuarioEquipeListagem & {
    criadoEm: string
    atualizadoEm: string
  }

export type ProfessorEquipe = {
  id: string
  cref: string | null
  especialidades: string[]
  observacoes: string | null
  criadoEm: string
  atualizadoEm: string
}

export type ProfessorEquipeConvite = {
  id: string
  cref: string | null
  especialidades: string[]
  observacoes: string | null
}

export type MembroEquipeListagem = {
  id: string
  papel: PapelEquipe
  status: StatusMembro
  entrouEm: string | null
  criadoEm: string
  atualizadoEm: string
  desativadoEm: string | null
  usuario: UsuarioEquipeListagem
  professor: ProfessorEquipe | null
}

export type MembroEquipeDetalhado = Omit<
  MembroEquipeListagem,
  'usuario'
> & {
  usuario: UsuarioEquipeDetalhado
}

export type PaginacaoEquipe = {
  pagina: number
  limite: number
  total: number
  totalPaginas: number
}

export type DadosListagemEquipe = {
  membros: MembroEquipeListagem[]
  paginacao: PaginacaoEquipe
}

export type DadosDetalhesMembroEquipe = {
  membro: MembroEquipeDetalhado
}

export type ListarEquipeFiltros = {
  pagina?: number
  limite?: number
  busca?: string
  papel?: PapelEquipe
  status?: StatusMembro
}

export type DadosProfessorConvite = {
  cref?: string
  especialidades?: string[]
  observacoes?: string
}

export type CriarConviteAdministradorDados = {
  nome: string
  email: string
  papel: 'ADMINISTRADOR'
}

export type CriarConviteRecepcionistaDados = {
  nome: string
  email: string
  papel: 'RECEPCIONISTA'
}

export type CriarConviteProfessorDados = {
  nome: string
  email: string
  papel: 'PROFESSOR'
  professor?: DadosProfessorConvite
}

export type CriarConviteEquipeDados =
  | CriarConviteAdministradorDados
  | CriarConviteRecepcionistaDados
  | CriarConviteProfessorDados

export type ConviteEquipeCriado = {
  id: string
  email: string
  papel: PapelConviteEquipe
  expiraEm: string
  criadoEm: string
}

export type MembroEquipeConvite = {
  id: string
  papel: PapelConviteEquipe
  status: StatusMembro
  entrouEm: string | null
  criadoEm: string
  usuario: {
    id: string
    nome: string
    email: string
    status: StatusUsuario
  }
  professor: ProfessorEquipeConvite | null
}

export type DadosCriacaoConviteEquipe = {
  convite: ConviteEquipeCriado
  membro: MembroEquipeConvite

  desenvolvimento?: {
    tokenConvite: string
  }
}

export type AtualizarProfessorEquipeDados = {
  cref?: string | null
  especialidades?: string[]
  observacoes?: string | null
}

export type AtualizarMembroEquipeDados = {
  nome?: string
  professor?: AtualizarProfessorEquipeDados
}

export type AtualizarStatusMembroEquipeDados = {
  status: StatusGerenciavelEquipe
}