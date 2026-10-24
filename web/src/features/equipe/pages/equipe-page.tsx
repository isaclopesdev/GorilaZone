import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  UserPlus,
  UserRoundCog,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import { ApiError } from '@/core/http/api-error'
import { useAuth } from '@/features/auth/context/auth.context'
import type { StatusMembro } from '@/features/auth/types/auth.types'

import { ConviteEquipeModal } from '../components/convite-equipe-modal'
import { EquipeDetalhesModal } from '../components/equipe-detalhes-modal'
import { listarEquipe } from '../services/equipe.service'
import type {
  MembroEquipeListagem,
  PapelEquipe,
} from '../types/equipe.types'

import styles from './equipe-page.module.css'

const limitePorPagina = 10

const rotulosPapel: Record<PapelEquipe, string> = {
  PROPRIETARIO: 'Proprietário',
  ADMINISTRADOR: 'Administrador',
  RECEPCIONISTA: 'Recepcionista',
  PROFESSOR: 'Professor',
}

const rotulosStatus: Record<StatusMembro, string> = {
  CONVIDADO: 'Convidado',
  ATIVO: 'Ativo',
  BLOQUEADO: 'Bloqueado',
  INATIVO: 'Inativo',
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
    .map((parte) =>
      parte.charAt(0),
    )
    .join('')
    .toUpperCase()
}

function formatarData(
  data: string | null,
): string {
  if (!data) {
    return 'Não informado'
  }

  return new Intl.DateTimeFormat(
    'pt-BR',
    {
      dateStyle: 'short',
    },
  ).format(new Date(data))
}

function LinhaMembro({
  membro,
  onVerDetalhes,
}: {
  membro: MembroEquipeListagem
  onVerDetalhes: (
    membroId: string,
  ) => void
}) {
  const especialidades =
    membro.professor
      ?.especialidades ??
    []

  return (
    <tr>
      <td>
        <div className={styles.memberIdentity}>
          <div className={styles.avatar}>
            {obterIniciais(
              membro.usuario.nome,
            )}
          </div>

          <div>
            <strong>
              {membro.usuario.nome}
            </strong>

            <span>
              {membro.usuario.email}
            </span>
          </div>
        </div>
      </td>

      <td>
        <span className={styles.role}>
          {rotulosPapel[membro.papel]}
        </span>
      </td>

      <td>
        <span
          className={`${styles.status} ${
            styles[
              `status${membro.status}`
            ]
          }`}
        >
          {rotulosStatus[membro.status]}
        </span>
      </td>

      <td>
        {membro.professor?.cref ??
          'Não se aplica'}
      </td>

      <td>
        {especialidades.length > 0
          ? especialidades.join(', ')
          : 'Não informado'}
      </td>

      <td>
        {formatarData(
          membro.entrouEm,
        )}
      </td>

      <td>
        <button
          type="button"
          className={styles.actionButton}
          onClick={() =>
            onVerDetalhes(
              membro.id,
            )
          }
        >
          Ver detalhes
        </button>
      </td>
    </tr>
  )
}

export function EquipePage() {
  const { sessao } = useAuth()

  const academiaId =
    sessao?.academiaAtual.id ??
    null

  const membroSolicitanteId =
    sessao?.academiaAtual
      .membroId ??
    null

  const papelAtual =
    sessao?.academiaAtual.papel

  const papelGerencia =
    papelAtual ===
      'PROPRIETARIO' ||
    papelAtual ===
      'ADMINISTRADOR'
      ? papelAtual
      : null

  const [pagina, setPagina] =
    useState(1)

  const [
    buscaDigitada,
    setBuscaDigitada,
  ] = useState('')

  const [busca, setBusca] =
    useState('')

  const [papel, setPapel] =
    useState<PapelEquipe | ''>('')

  const [status, setStatus] =
    useState<StatusMembro | ''>('')

  const [
    membroSelecionadoId,
    setMembroSelecionadoId,
  ] = useState<string | null>(
    null,
  )

  const [
    conviteAberto,
    setConviteAberto,
  ] = useState(false)

  const consultaEquipe = useQuery({
    queryKey: [
      'equipe',
      academiaId,
      {
        pagina,
        busca,
        papel,
        status,
      },
    ],

    queryFn: () =>
      listarEquipe({
        pagina,
        limite:
          limitePorPagina,

        busca:
          busca || undefined,

        papel:
          papel || undefined,

        status:
          status || undefined,
      }),

    enabled:
      Boolean(academiaId),

    placeholderData:
      keepPreviousData,
  })

  const membros =
    consultaEquipe.data
      ?.membros ?? []

  const paginacao =
    consultaEquipe.data
      ?.paginacao

  function pesquisar(
    event:
      FormEvent<HTMLFormElement>,
  ): void {
    event.preventDefault()

    setPagina(1)
    setBusca(
      buscaDigitada.trim(),
    )
  }

  function alterarPapel(
    novoPapel: string,
  ): void {
    setPagina(1)

    setPapel(
      novoPapel as
        | PapelEquipe
        | '',
    )
  }

  function alterarStatus(
    novoStatus: string,
  ): void {
    setPagina(1)

    setStatus(
      novoStatus as
        | StatusMembro
        | '',
    )
  }

  function limparFiltros(): void {
    setPagina(1)
    setBuscaDigitada('')
    setBusca('')
    setPapel('')
    setStatus('')
  }

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>
            Gestão da equipe
          </span>

          <h1>
            Professores e funcionários
          </h1>

          <p>
            Consulte e administre os
            profissionais vinculados
            à academia.
          </p>
        </div>

        <button
          type="button"
          className={styles.primaryButton}
          onClick={() =>
            setConviteAberto(true)
          }
        >
          <UserPlus size={19} />
          Convidar profissional
        </button>
      </header>

      <section
        className={styles.summaryCard}
        aria-label="Resumo da equipe"
      >
        <div className={styles.summaryIcon}>
          <UserRoundCog size={24} />
        </div>

        <div>
          <span>Total encontrado</span>

          <strong>
            {paginacao?.total ?? 0}
          </strong>
        </div>

        <p>
          Membros correspondentes
          aos filtros selecionados.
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
              maxLength={160}
              placeholder="Nome, e-mail ou CREF"
              aria-label="Buscar membros da equipe"
              onChange={(event) =>
                setBuscaDigitada(
                  event.target.value,
                )
              }
            />

            <button type="submit">
              Buscar
            </button>
          </form>

          <select
            value={papel}
            aria-label="Filtrar por cargo"
            onChange={(event) =>
              alterarPapel(
                event.target.value,
              )
            }
          >
            <option value="">
              Todos os cargos
            </option>

            <option value="PROPRIETARIO">
              Proprietário
            </option>

            <option value="ADMINISTRADOR">
              Administrador
            </option>

            <option value="RECEPCIONISTA">
              Recepcionista
            </option>

            <option value="PROFESSOR">
              Professor
            </option>
          </select>

          <select
            value={status}
            aria-label="Filtrar por status"
            onChange={(event) =>
              alterarStatus(
                event.target.value,
              )
            }
          >
            <option value="">
              Todos os status
            </option>

            <option value="CONVIDADO">
              Convidados
            </option>

            <option value="ATIVO">
              Ativos
            </option>

            <option value="BLOQUEADO">
              Bloqueados
            </option>

            <option value="INATIVO">
              Inativos
            </option>
          </select>

          <button
            type="button"
            className={styles.refreshButton}
            aria-label="Atualizar listagem"
            title="Atualizar listagem"
            disabled={
              consultaEquipe.isFetching
            }
            onClick={() =>
              void consultaEquipe.refetch()
            }
          >
            <RefreshCw
              size={19}
              className={
                consultaEquipe.isFetching
                  ? styles.rotating
                  : undefined
              }
            />
          </button>

          {(busca ||
            papel ||
            status) && (
            <button
              type="button"
              className={styles.clearButton}
              onClick={limparFiltros}
            >
              Limpar filtros
            </button>
          )}
        </div>

        {consultaEquipe.isPending ? (
          <div className={styles.state}>
            <div className={styles.spinner} />

            <strong>
              Carregando equipe
            </strong>

            <span>
              Aguarde enquanto buscamos
              os profissionais da academia.
            </span>
          </div>
        ) : consultaEquipe.isError ? (
          <div className={styles.state}>
            <AlertCircle size={42} />

            <strong>
              Não foi possível carregar
              a equipe
            </strong>

            <span>
              {obterMensagemErro(
                consultaEquipe.error,
              )}
            </span>

            <button
              type="button"
              onClick={() =>
                void consultaEquipe.refetch()
              }
            >
              Tentar novamente
            </button>
          </div>
        ) : membros.length === 0 ? (
          <div className={styles.state}>
            <UserRoundCog size={42} />

            <strong>
              Nenhum membro encontrado
            </strong>

            <span>
              Ajuste os filtros ou
              convide profissionais para
              a academia.
            </span>

            <button
              type="button"
              onClick={() =>
                setConviteAberto(true)
              }
            >
              <UserPlus size={17} />
              Convidar profissional
            </button>
          </div>
        ) : (
          <>
            <div
              className={styles.tableContainer}
            >
              <table>
                <thead>
                  <tr>
                    <th>Profissional</th>
                    <th>Cargo</th>
                    <th>Status</th>
                    <th>CREF</th>
                    <th>Especialidades</th>
                    <th>Entrada</th>
                    <th>Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {membros.map(
                    (membro) => (
                      <LinhaMembro
                        key={membro.id}
                        membro={membro}
                        onVerDetalhes={
                          setMembroSelecionadoId
                        }
                      />
                    ),
                  )}
                </tbody>
              </table>
            </div>

            <footer className={styles.pagination}>
              <span>
                Página{' '}
                {paginacao?.pagina ??
                  1}{' '}
                de{' '}
                {Math.max(
                  paginacao
                    ?.totalPaginas ??
                    1,
                  1,
                )}
              </span>

              <div>
                <button
                  type="button"
                  disabled={
                    pagina <= 1
                  }
                  onClick={() =>
                    setPagina(
                      (atual) =>
                        atual - 1,
                    )
                  }
                >
                  <ChevronLeft
                    size={18}
                  />
                  Anterior
                </button>

                <button
                  type="button"
                  disabled={
                    !paginacao ||
                    pagina >=
                      paginacao
                        .totalPaginas
                  }
                  onClick={() =>
                    setPagina(
                      (atual) =>
                        atual + 1,
                    )
                  }
                >
                  Próxima
                  <ChevronRight
                    size={18}
                  />
                </button>
              </div>
            </footer>
          </>
        )}
      </section>

      {conviteAberto &&
        academiaId &&
        papelGerencia && (
          <ConviteEquipeModal
            academiaId={academiaId}
            papelSolicitante={
              papelGerencia
            }
            onFechar={() =>
              setConviteAberto(false)
            }
          />
        )}

      {membroSelecionadoId &&
        academiaId &&
        membroSolicitanteId &&
        papelGerencia && (
          <EquipeDetalhesModal
            key={
              membroSelecionadoId
            }
            academiaId={academiaId}
            membroId={
              membroSelecionadoId
            }
            membroSolicitanteId={
              membroSolicitanteId
            }
            papelSolicitante={
              papelGerencia
            }
            onFechar={() =>
              setMembroSelecionadoId(
                null,
              )
            }
          />
        )}
    </div>
  )
}