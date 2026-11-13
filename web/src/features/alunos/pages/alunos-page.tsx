import { zodResolver } from '@hookform/resolvers/zod'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  AlertCircle,
  CheckCircle2,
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
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { useForm } from 'react-hook-form'

import { Spinner } from '@/components/ui/spinner'
import { CopyButton } from '@/components/ui/copy-button'
import { ApiError } from '@/core/http/api-error'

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
      <td data-label="Aluno">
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

      <td data-label="Matrícula">
        <div className={styles.registrationCell}>
          <span className={styles.registration}>{aluno.matricula}</span>
          <CopyButton value={aluno.matricula} label={`Copiar matrícula de ${aluno.usuario.nome}`} />
        </div>
      </td>

      <td data-label="Telefone">{formatarTelefone(aluno.telefone)}</td>

      <td data-label="Nascimento">{formatarData(aluno.dataNascimento)}</td>

      <td data-label="Status">
        <span
          className={`${styles.status} ${
            styles[`status${aluno.status}`]
          }`}
        >
          {rotulosStatus[aluno.status]}
        </span>
      </td>

      <td data-label="Matriculado em">{formatarData(aluno.matriculadoEm)}</td>
      <td data-label="Ações">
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
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [mensagemSucesso, setMensagemSucesso] = useState('')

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

  useEffect(() => {
    if (!formularioAberto) return
    const dialog = dialogRef.current
    const focoAnterior = document.activeElement
    const overflowAnterior = document.body.style.overflow
    dialog?.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog?.close()
      document.body.style.overflow = overflowAnterior
      if (focoAnterior instanceof HTMLElement) focoAnterior.focus()
    }
  }, [formularioAberto])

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
      {
        pagina,
        busca,
        status,
      },
    ],
    queryFn: ({ signal }) =>
      listarAlunos({
        pagina,
        limite: limitePorPagina,
        busca: busca || undefined,
        status: status || undefined,
      }, signal),
    placeholderData: keepPreviousData,
  })

  const cadastroAluno = useMutation({
    mutationFn: criarAluno,
    onSuccess: async (dados) => {
      setMensagemSucesso(`Cadastro de ${dados.aluno.usuario.nome} concluído com sucesso.`)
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

  function limparFiltros() {
    setPagina(1)
    setBusca('')
    setBuscaDigitada('')
    setStatus('')
  }

  const temFiltros = Boolean(busca || status)

  function abrirFormulario() {
    setMensagemSucesso('')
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

      <div role="status" aria-live="polite" aria-atomic="true">
        {mensagemSucesso && (
          <div className={styles.successNotice}>
            <CheckCircle2 size={20} aria-hidden="true" />
            <span>{mensagemSucesso}</span>
            <button type="button" aria-label="Fechar confirmação" onClick={() => setMensagemSucesso('')}><X size={18} /></button>
          </div>
        )}
      </div>

      <section
        className={styles.summaryCard}
        aria-label="Resumo dos alunos"
      >
        <div className={styles.summaryIcon}>
          <UsersRound size={24} />
        </div>

        <div>
          <span>{temFiltros ? 'Resultados da busca' : 'Alunos cadastrados'}</span>
          <strong>
            {consultaAlunos.isPending || consultaAlunos.isError ? '—' : paginacao?.total ?? 0}
          </strong>
        </div>

        <p>{temFiltros ? 'Total correspondente aos filtros aplicados.' : 'Encontre um aluno para consultar ou atualizar seu cadastro.'}</p>
      </section>

      <section className={styles.panel} aria-label="Listagem de alunos">
        <div className={styles.panelHeading}>
          <h2>Lista de alunos</h2>
          <span role="status" aria-live="polite">
            {consultaAlunos.isFetching && !consultaAlunos.isPending ? <><Spinner size={16} /> Atualizando lista…</> : 'Cadastro e acompanhamento'}
          </span>
        </div>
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

        {temFiltros && (
          <div className={styles.activeFilters}>
            <span>Filtros aplicados:</span>
            {busca && <strong>“{busca}”</strong>}
            {status && <strong>{rotulosStatus[status]}</strong>}
            <button type="button" onClick={limparFiltros}><X size={14} /> Limpar filtros</button>
          </div>
        )}

        {consultaAlunos.isPending ? (
          <div className={styles.state} role="status">
            <Spinner size={32} />
            <strong>Carregando alunos</strong>
            <span>
              Aguarde enquanto buscamos os registros.
            </span>
          </div>
        ) : consultaAlunos.isError ? (
          <div className={styles.state} role="alert">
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
              disabled={consultaAlunos.isFetching}
              onClick={() => void consultaAlunos.refetch()}
            >
              {consultaAlunos.isFetching ? 'Tentando novamente…' : 'Tentar novamente'}
            </button>
          </div>
        ) : alunos.length === 0 ? (
          <div className={styles.state}>
            <UsersRound size={42} />
            <strong>{temFiltros ? 'Nenhum resultado para esses filtros' : 'Sua lista de alunos começa aqui'}</strong>
            <span>{temFiltros ? 'Confira o nome, e-mail ou matrícula. Você também pode limpar os filtros para ver todos os alunos.' : 'Cadastre o primeiro aluno para acompanhar seus dados e a situação na academia.'}</span>
            <button type="button" onClick={temFiltros ? limparFiltros : abrirFormulario}>
              {temFiltros ? <X size={17} /> : <Plus size={17} />}
              {temFiltros ? 'Ver todos os alunos' : 'Cadastrar primeiro aluno'}
            </button>
          </div>
        ) : (
          <>
            <div className={styles.tableContainer} aria-busy={consultaAlunos.isFetching}>
              <table aria-label="Alunos cadastrados">
                <thead>
                  <tr>
                    <th scope="col">Aluno</th>
                    <th scope="col">Matrícula</th>
                    <th scope="col">Telefone</th>
                    <th scope="col">Nascimento</th>
                    <th scope="col">Status</th>
                    <th scope="col">Matriculado em</th>
                    <th scope="col">Ações</th>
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
                {((paginacao?.pagina ?? 1) - 1) * limitePorPagina + 1}–{((paginacao?.pagina ?? 1) - 1) * limitePorPagina + alunos.length} de {paginacao?.total ?? 0} alunos · Página {paginacao?.pagina ?? 1} de{' '}
                {Math.max(
                  paginacao?.totalPaginas ?? 1,
                  1,
                )}
              </span>

              <div>
                <button
                  type="button"
                  disabled={pagina <= 1 || consultaAlunos.isFetching}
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
                    consultaAlunos.isFetching ||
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
        <dialog
          ref={dialogRef}
          className={`${styles.modal} ${styles.detailsDialog}`}
          aria-labelledby="titulo-cadastro-aluno"
          aria-describedby="cadastro-ajuda"
          onCancel={(event) => { event.preventDefault(); fecharFormulario() }}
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
              noValidate
              onSubmit={handleSubmit((dados) =>
                cadastroAluno.mutate(dados),
              )}
            >
              <p id="cadastro-ajuda" className={styles.formHint}>Preencha nome e e-mail para começar. Os demais dados são opcionais.</p>
              <fieldset className={styles.formFieldset} disabled={cadastroAluno.isPending}>
              <legend className={styles.srOnly}>Dados do novo aluno</legend>
              <div className={styles.formGrid}>
                <label className={styles.fullField}>
                  <span id="cadastro-nome-rotulo">Nome completo *</span>
                  <input
                    type="text"
                    autoComplete="name"
                    placeholder="Nome completo do aluno"
                    aria-labelledby="cadastro-nome-rotulo"
                    aria-invalid={Boolean(errors.nome)}
                    aria-describedby={errors.nome ? 'cadastro-nome-erro' : undefined}
                    {...register('nome')}
                  />
                  {errors.nome && (
                    <small id="cadastro-nome-erro">{errors.nome.message}</small>
                  )}
                </label>

                <label className={styles.fullField}>
                  <span id="cadastro-email-rotulo">E-mail *</span>
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="aluno@email.com"
                    aria-labelledby="cadastro-email-rotulo"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'cadastro-email-erro' : undefined}
                    {...register('email')}
                  />
                  {errors.email && (
                    <small id="cadastro-email-erro">{errors.email.message}</small>
                  )}
                </label>

                <label>
                  <span id="cadastro-matricula-rotulo">Matrícula</span>
                  <input
                    type="text"
                    placeholder="Gerada automaticamente"
                    aria-labelledby="cadastro-matricula-rotulo"
                    aria-invalid={Boolean(errors.matricula)}
                    aria-describedby={errors.matricula ? 'cadastro-matricula-erro' : undefined}
                    {...register('matricula')}
                  />
                  {errors.matricula && (
                    <small id="cadastro-matricula-erro">
                      {errors.matricula.message}
                    </small>
                  )}
                </label>

                <label>
                  <span id="cadastro-cpf-rotulo">CPF</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    aria-labelledby="cadastro-cpf-rotulo"
                    aria-invalid={Boolean(errors.cpf)}
                    aria-describedby={errors.cpf ? 'cadastro-cpf-erro' : undefined}
                    {...register('cpf')}
                  />
                  {errors.cpf && (
                    <small id="cadastro-cpf-erro">{errors.cpf.message}</small>
                  )}
                </label>

                <label>
                  <span id="cadastro-telefone-rotulo">Telefone</span>
                  <input
                    type="tel"
                    autoComplete="tel"
                    placeholder="(11) 99999-9999"
                    aria-labelledby="cadastro-telefone-rotulo"
                    aria-invalid={Boolean(errors.telefone)}
                    aria-describedby={errors.telefone ? 'cadastro-telefone-erro' : undefined}
                    {...register('telefone')}
                  />
                  {errors.telefone && (
                    <small id="cadastro-telefone-erro">
                      {errors.telefone.message}
                    </small>
                  )}
                </label>

                <label>
                  <span id="cadastro-dataNascimento-rotulo">Data de nascimento</span>
                  <input
                    type="date"
                    max={new Date()
                      .toISOString()
                      .slice(0, 10)}
                    aria-labelledby="cadastro-dataNascimento-rotulo"
                    aria-invalid={Boolean(errors.dataNascimento)}
                    aria-describedby={errors.dataNascimento ? 'cadastro-dataNascimento-erro' : undefined}
                    {...register('dataNascimento')}
                  />
                  {errors.dataNascimento && (
                    <small id="cadastro-dataNascimento-erro">
                      {errors.dataNascimento.message}
                    </small>
                  )}
                </label>
              </div>

              </fieldset>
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
                  {cadastroAluno.isPending && <Spinner size={18} />}
                  {cadastroAluno.isPending
                    ? 'Cadastrando...'
                    : 'Cadastrar aluno'}
                </button>
              </footer>
            </form>
        </dialog>
      )}
    </div>
  )
}
