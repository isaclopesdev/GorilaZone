import { zodResolver } from '@hookform/resolvers/zod'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
  UsersRound,
  X,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'
import { useForm } from 'react-hook-form'

import { ApiError } from '@/core/http/api-error'
import { useAuth } from '@/features/auth/context/auth.context'

import {
  criarAlunoFormularioSchema,
  type CriarAlunoFormulario,
} from '../schemas/aluno.schema'
import {
  criarAluno,
  listarAlunos,
} from '../services/alunos.service'
import type {
  AlunoListagem,
  StatusAluno,
} from '../types/aluno.types'

import styles from './alunos-page.module.css'
import { AlunoDetalhesModal } from '../components/aluno-detalhes-modal'

const limitePorPagina = 10

const rotulosStatus: Record<StatusAluno, string> = {
  ATIVO: 'Ativo',
  TRANCADO: 'Trancado',
  CANCELADO: 'Cancelado',
}

function formatarData(data: string | null): string {
  if (!data) {
    return 'Não informado'
  }

  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
  }).format(new Date(data))
}

function formatarTelefone(
  telefone: string | null,
): string {
  if (!telefone) {
    return 'Não informado'
  }

  const numeros = telefone.replace(/\D/g, '')

  if (numeros.length === 11) {
    return numeros.replace(
      /(\d{2})(\d{5})(\d{4})/,
      '($1) $2-$3',
    )
  }

  if (numeros.length === 10) {
    return numeros.replace(
      /(\d{2})(\d{4})(\d{4})/,
      '($1) $2-$3',
    )
  }

  return telefone
}

function obterMensagemErro(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message
  }

  return 'Não foi possível concluir a operação.'
}

function obterIniciais(nome: string): string {
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0))
    .join('')
    .toUpperCase()
}

function LinhaAluno({
  aluno,
  onVerDetalhes,
}: {
  aluno: AlunoListagem
  onVerDetalhes: (alunoId: string) => void
}) {
  return (
    <tr>
      <td>
        <div className={styles.studentIdentity}>
          <div className={styles.avatar}>
            {obterIniciais(aluno.usuario.nome)}
          </div>

          <div>
            <strong>{aluno.usuario.nome}</strong>
            <span>{aluno.usuario.email}</span>
          </div>
        </div>
      </td>

      <td>
        <span className={styles.registration}>
          {aluno.matricula}
        </span>
      </td>

      <td>{formatarTelefone(aluno.telefone)}</td>

      <td>{formatarData(aluno.dataNascimento)}</td>

      <td>
        <span
          className={`${styles.status} ${
            styles[`status${aluno.status}`]
          }`}
        >
          {rotulosStatus[aluno.status]}
        </span>
      </td>

      <td>{formatarData(aluno.matriculadoEm)}</td>
            <td>
        <button
          type="button"
          className={styles.cancelButton}
          aria-label={`Ver detalhes de ${aluno.usuario.nome}`}
          onClick={() => onVerDetalhes(aluno.id)}
        >
          Ver detalhes
        </button>
      </td>
    </tr>
  )
}

export function AlunosPage() {
  const queryClient = useQueryClient()
  const { sessao } = useAuth()
  
    const [alunoSelecionadoId, setAlunoSelecionadoId] =
    useState<string | null>(null)

  const [pagina, setPagina] = useState(1)
  const [buscaDigitada, setBuscaDigitada] =
    useState('')
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState<
    StatusAluno | ''
  >('')
  const [formularioAberto, setFormularioAberto] =
    useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: {
      errors,
    },
  } = useForm<CriarAlunoFormulario>({
    resolver: zodResolver(
      criarAlunoFormularioSchema,
    ),
    defaultValues: {
      nome: '',
      email: '',
      matricula: '',
      cpf: '',
      telefone: '',
      dataNascimento: '',
    },
  })

  const consultaAlunos = useQuery({
    queryKey: [
      'alunos',
      sessao?.usuario.id,
      sessao?.academiaAtual.id,
      {
        pagina,
        busca,
        status,
      },
    ],
    enabled: Boolean(sessao),
    queryFn: ({ signal }) =>
      listarAlunos({
        pagina,
        limite: limitePorPagina,
        busca: busca || undefined,
        status: status || undefined,
      }, signal),
  })

  const cadastroAluno = useMutation({
    mutationFn: criarAluno,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['alunos'],
      })

      reset()
      setFormularioAberto(false)
      setPagina(1)
    },
  })

  const alunos = consultaAlunos.data?.alunos ?? []
  const paginacao = consultaAlunos.data?.paginacao

  function pesquisar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPagina(1)
    setBusca(buscaDigitada.trim())
  }

  function alterarStatus(novoStatus: string) {
    setPagina(1)
    setStatus(novoStatus as StatusAluno | '')
  }

  function abrirFormulario() {
    cadastroAluno.reset()
    setFormularioAberto(true)
  }

  function fecharFormulario() {
    if (cadastroAluno.isPending) {
      return
    }

    cadastroAluno.reset()
    reset()
    setFormularioAberto(false)
  }

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>
            Gestão de alunos
          </span>

          <h1>Alunos da academia</h1>

          <p>
            Cadastre alunos e acompanhe os vínculos ativos
            da sua unidade.
          </p>
        </div>

        <button
          type="button"
          className={styles.primaryButton}
          onClick={abrirFormulario}
        >
          <UserPlus size={19} />
          Cadastrar aluno
        </button>
      </header>

      <section
        className={styles.summaryCard}
        aria-label="Resumo dos alunos"
      >
        <div className={styles.summaryIcon}>
          <UsersRound size={24} />
        </div>

        <div>
          <span>Total encontrado</span>
          <strong>
            {paginacao?.total ?? 0}
          </strong>
        </div>

        <p>
          Registros correspondentes aos filtros selecionados.
        </p>
      </section>

      <section className={styles.panel}>
        <div className={styles.filters}>
          <form
            className={styles.searchForm}
            onSubmit={pesquisar}
          >
            <Search size={19} />

            <input
              type="search"
              value={buscaDigitada}
              placeholder="Buscar por nome, e-mail ou matrícula"
              aria-label="Buscar alunos"
              onChange={(event) =>
                setBuscaDigitada(event.target.value)
              }
            />

            <button type="submit">
              Buscar
            </button>
          </form>

          <select
            value={status}
            aria-label="Filtrar por status"
            onChange={(event) =>
              alterarStatus(event.target.value)
            }
          >
            <option value="">Todos os status</option>
            <option value="ATIVO">Ativos</option>
            <option value="TRANCADO">Trancados</option>
            <option value="CANCELADO">Cancelados</option>
          </select>

          <button
            type="button"
            className={styles.refreshButton}
            aria-label="Atualizar listagem"
            title="Atualizar listagem"
            disabled={consultaAlunos.isFetching}
            onClick={() =>
              void consultaAlunos.refetch()
            }
          >
            <RefreshCw
              size={19}
              className={
                consultaAlunos.isFetching
                  ? styles.rotating
                  : undefined
              }
            />
          </button>
        </div>

        {consultaAlunos.isPending ? (
          <div className={styles.state}>
            <div className={styles.spinner} />
            <strong>Carregando alunos</strong>
            <span>
              Aguarde enquanto buscamos os registros.
            </span>
          </div>
        ) : consultaAlunos.isError ? (
          <div className={styles.state}>
            <AlertCircle size={42} />
            <strong>
              Não foi possível carregar os alunos
            </strong>
            <span>
              {obterMensagemErro(
                consultaAlunos.error,
              )}
            </span>
            <button
              type="button"
              onClick={() =>
                void consultaAlunos.refetch()
              }
            >
              Tentar novamente
            </button>
          </div>
        ) : alunos.length === 0 ? (
          <div className={styles.state}>
            <UsersRound size={42} />
            <strong>Nenhum aluno encontrado</strong>
            <span>
              Ajuste os filtros ou cadastre o primeiro
              aluno da academia.
            </span>
            <button
              type="button"
              onClick={abrirFormulario}
            >
              <Plus size={17} />
              Cadastrar aluno
            </button>
          </div>
        ) : (
          <>
            <div className={styles.tableContainer}>
              <table>
                <thead>
                  <tr>
                    <th>Aluno</th>
                    <th>Matrícula</th>
                    <th>Telefone</th>
                    <th>Nascimento</th>
                    <th>Status</th>
                    <th>Matriculado em</th>
                    <th>Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {alunos.map((aluno) => (
                      <LinhaAluno
                      key={aluno.id}
                      aluno={aluno}
                      onVerDetalhes={setAlunoSelecionadoId}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            <footer className={styles.pagination}>
              <span>
                Página {paginacao?.pagina ?? 1} de{' '}
                {Math.max(
                  paginacao?.totalPaginas ?? 1,
                  1,
                )}
              </span>

              <div>
                <button
                  type="button"
                  disabled={pagina <= 1}
                  onClick={() =>
                    setPagina((atual) => atual - 1)
                  }
                >
                  <ChevronLeft size={18} />
                  Anterior
                </button>

                <button
                  type="button"
                  disabled={
                    !paginacao ||
                    pagina >= paginacao.totalPaginas
                  }
                  onClick={() =>
                    setPagina((atual) => atual + 1)
                  }
                >
                  Próxima
                  <ChevronRight size={18} />
                </button>
              </div>
            </footer>
          </>
        )}
      </section>
      

            {alunoSelecionadoId && (
        <AlunoDetalhesModal
          key={alunoSelecionadoId}
          alunoId={alunoSelecionadoId}
          onFechar={() => setAlunoSelecionadoId(null)}
        />
      )}
      {formularioAberto && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-cadastro-aluno"
          >
            <header className={styles.modalHeader}>
              <div>
                <span>Novo cadastro</span>
                <h2 id="titulo-cadastro-aluno">
                  Cadastrar aluno
                </h2>
              </div>

              <button
                type="button"
                aria-label="Fechar formulário"
                disabled={cadastroAluno.isPending}
                onClick={fecharFormulario}
              >
                <X size={21} />
              </button>
            </header>

            <form
              className={styles.studentForm}
              onSubmit={handleSubmit((dados) =>
                cadastroAluno.mutate(dados),
              )}
            >
              <div className={styles.formGrid}>
                <label className={styles.fullField}>
                  <span>Nome completo *</span>
                  <input
                    type="text"
                    autoComplete="name"
                    placeholder="Nome completo do aluno"
                    {...register('nome')}
                  />
                  {errors.nome && (
                    <small>{errors.nome.message}</small>
                  )}
                </label>

                <label className={styles.fullField}>
                  <span>E-mail *</span>
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="aluno@email.com"
                    {...register('email')}
                  />
                  {errors.email && (
                    <small>{errors.email.message}</small>
                  )}
                </label>

                <label>
                  <span>Matrícula</span>
                  <input
                    type="text"
                    placeholder="Gerada automaticamente"
                    {...register('matricula')}
                  />
                  {errors.matricula && (
                    <small>
                      {errors.matricula.message}
                    </small>
                  )}
                </label>

                <label>
                  <span>CPF</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    {...register('cpf')}
                  />
                  {errors.cpf && (
                    <small>{errors.cpf.message}</small>
                  )}
                </label>

                <label>
                  <span>Telefone</span>
                  <input
                    type="tel"
                    autoComplete="tel"
                    placeholder="(11) 99999-9999"
                    {...register('telefone')}
                  />
                  {errors.telefone && (
                    <small>
                      {errors.telefone.message}
                    </small>
                  )}
                </label>

                <label>
                  <span>Data de nascimento</span>
                  <input
                    type="date"
                    max={new Date()
                      .toISOString()
                      .slice(0, 10)}
                    {...register('dataNascimento')}
                  />
                  {errors.dataNascimento && (
                    <small>
                      {errors.dataNascimento.message}
                    </small>
                  )}
                </label>
              </div>

              {cadastroAluno.isError && (
                <div
                  className={styles.formError}
                  role="alert"
                >
                  <AlertCircle size={18} />
                  <span>
                    {obterMensagemErro(
                      cadastroAluno.error,
                    )}
                  </span>
                </div>
              )}

              <footer className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  disabled={cadastroAluno.isPending}
                  onClick={fecharFormulario}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={cadastroAluno.isPending}
                >
                  {cadastroAluno.isPending
                    ? 'Cadastrando...'
                    : 'Cadastrar aluno'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
