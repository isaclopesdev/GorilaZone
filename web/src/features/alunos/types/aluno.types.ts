import type {
  StatusMembro,
  StatusUsuario,
} from '@/features/auth/types/auth.types'

export type StatusAluno =
  | 'ATIVO'
  | 'TRANCADO'
  | 'CANCELADO'

export type UsuarioAluno = {
  id: string
  nome: string
  email: string
}

export type UsuarioAlunoDetalhado = UsuarioAluno & {
  status: StatusUsuario
}

export type AcessoAluno = {
  membroId: string
  status: StatusMembro
}

export type AlunoListagem = {
  id: string
  matricula: string
  status: StatusAluno
  telefone: string | null
  dataNascimento: string | null
  matriculadoEm: string
  criadoEm: string
  usuario: UsuarioAluno
  acesso: AcessoAluno
}

export type AlunoCriado = Omit<
  AlunoListagem,
  'usuario'
> & {
  cpf: string | null
  canceladoEm: string | null
  atualizadoEm: string
  usuario: UsuarioAlunoDetalhado
}

export type PaginacaoAlunos = {
  pagina: number
  limite: number
  total: number
  totalPaginas: number
}

export type DadosListagemAlunos = {
  alunos: AlunoListagem[]
  paginacao: PaginacaoAlunos
}

export type DadosCriacaoAluno = {
  aluno: AlunoCriado
}

export type CriarAlunoDados = {
  nome: string
  email: string
  matricula?: string
  cpf?: string
  telefone?: string
  dataNascimento?: string
}

export type ListarAlunosFiltros = {
  pagina?: number
  limite?: number
  busca?: string
  status?: StatusAluno
}

export type AlunoDetalhado = AlunoCriado

export type DadosDetalhesAluno = {
  aluno: AlunoDetalhado
}

export type AtualizarStatusAlunoDados = {
  status: StatusAluno
}

export type AtualizarDadosAlunoDados = {
  cpf?: string | null
  telefone?: string | null
  dataNascimento?: string | null
}