import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  AlertCircle,
  Bell,
  Plus,
  RefreshCw,
  Search,
  Send,
  X,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import { ApiError } from '@/core/http/api-error'
import { listarAlunos } from '@/features/alunos/services/alunos.service'

import {
  criarNotificacao,
  listarNotificacoes,
} from '../services/comunicacao.service'

import type {
  TipoNotificacao,
} from '../types/comunicacao.types'

import styles from './comunicacao-page.module.css'

const rotulosTipo: Record<
  TipoNotificacao,
  string
> = {
  GERAL: 'Geral',
  TREINO: 'Treino',
  PAGAMENTO: 'Pagamento',
  MATRICULA: 'Matrícula',
  FREQUENCIA: 'Frequência',
  AVALIACAO: 'Avaliação',
  SISTEMA: 'Sistema',
}

function mensagemErro(
  erro: unknown,
) {
  if (erro instanceof ApiError) {
    return erro.message
  }

  return 'Não foi possível concluir a operação.'
}

export function ComunicacaoPage() {
  const queryClient =
    useQueryClient()

  const [pagina, setPagina] =
    useState(1)

  const [
    buscaDigitada,
    setBuscaDigitada,
  ] = useState('')

  const [busca, setBusca] =
    useState('')

  const [
    tipoFiltro,
    setTipoFiltro,
  ] =
    useState<
      TipoNotificacao | ''
    >('')

  const [
    modalAberto,
    setModalAberto,
  ] = useState(false)

  const [
    tipo,
    setTipo,
  ] =
    useState<TipoNotificacao>(
      'GERAL',
    )

  const [titulo, setTitulo] =
    useState('')

  const [
    mensagem,
    setMensagem,
  ] = useState('')

  const [
    todosAlunos,
    setTodosAlunos,
  ] = useState(true)

  const [
    alunoIds,
    setAlunoIds,
  ] =
    useState<string[]>([])

  const consulta =
    useQuery({
      queryKey: [
        'notificacoes',
        pagina,
        busca,
        tipoFiltro,
      ],

      queryFn: () =>
        listarNotificacoes(
          pagina,
          busca || undefined,
          tipoFiltro || undefined,
        ),

      placeholderData:
        keepPreviousData,
    })

  const consultaAlunos =
    useQuery({
      queryKey: [
        'alunos',
        'comunicacao',
      ],

      queryFn: () =>
        listarAlunos({
          pagina: 1,
          limite: 100,
        }),
    })

  const criarMutation =
    useMutation({
      mutationFn:
        criarNotificacao,

      onSuccess:
        async () => {
          await queryClient.invalidateQueries({
            queryKey: [
              'notificacoes',
            ],
          })

          setModalAberto(false)
          setTipo('GERAL')
          setTitulo('')
          setMensagem('')
          setTodosAlunos(true)
          setAlunoIds([])
        },
    })

  function pesquisar(
    event: FormEvent,
  ) {
    event.preventDefault()

    setPagina(1)
    setBusca(
      buscaDigitada.trim(),
    )
  }

  function enviar(
    event: FormEvent,
  ) {
    event.preventDefault()

    criarMutation.mutate({
      tipo,
      titulo:
        titulo.trim(),
      mensagem:
        mensagem.trim(),
      todosAlunos,
      alunoIds:
        todosAlunos
          ? []
          : alunoIds,
    })
  }

  const notificacoes =
    consulta.data
      ?.notificacoes ??
    []

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>
            Central de comunicação
          </span>

          <h1>Comunicação</h1>

          <p>
            Envie avisos para alunos
            individuais ou para toda a academia.
          </p>
        </div>

        <button
          type="button"
          className={styles.primaryButton}
          onClick={() => {
            criarMutation.reset()
            setModalAberto(true)
          }}
        >
          <Plus size={18} />
          Nova mensagem
        </button>
      </header>

      <section className={styles.summary}>
        <Bell size={23} />

        <div>
          <span>
            Notificações enviadas
          </span>

          <strong>
            {consulta.data?.paginacao.total ?? 0}
          </strong>
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.filters}>
          <form
            className={styles.search}
            onSubmit={pesquisar}
          >
            <Search size={17} />

            <input
              value={buscaDigitada}
              placeholder="Buscar título, mensagem ou responsável"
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
            value={tipoFiltro}
            onChange={(event) => {
              setPagina(1)

              setTipoFiltro(
                event.target
                  .value as
                  | TipoNotificacao
                  | '',
              )
            }}
          >
            <option value="">
              Todos os tipos
            </option>

            {Object.entries(
              rotulosTipo,
            ).map(
              ([valor, rotulo]) => (
                <option
                  key={valor}
                  value={valor}
                >
                  {rotulo}
                </option>
              ),
            )}
          </select>
        </div>

        {consulta.isLoading ? (
          <div className={styles.state}>
            <RefreshCw
              size={25}
              className={styles.spinning}
            />

            <strong>
              Carregando mensagens
            </strong>
          </div>
        ) : consulta.isError ? (
          <div className={styles.state}>
            <AlertCircle size={28} />

            <strong>
              Erro ao carregar comunicação
            </strong>

            <span>
              {mensagemErro(
                consulta.error,
              )}
            </span>
          </div>
        ) : (
          <div className={styles.cards}>
            {notificacoes.map(
              (notificacao) => (
                <article
                  key={notificacao.id}
                  className={styles.card}
                >
                  <header>
                    <span className={styles.type}>
                      {
                        rotulosTipo[
                          notificacao.tipo
                        ]
                      }
                    </span>

                    <small>
                      {
                        notificacao
                          ._count
                          .destinatarios
                      }{' '}
                      destinatários
                    </small>
                  </header>

                  <h2>
                    {notificacao.titulo}
                  </h2>

                  <p>
                    {notificacao.mensagem}
                  </p>

                  <footer>
                    <span>
                      Enviado por
                    </span>

                    <strong>
                      {
                        notificacao
                          .criadaPorMembro
                          .usuario
                          .nome
                      }
                    </strong>

                    <small>
                      {new Intl.DateTimeFormat(
                        'pt-BR',
                        {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        },
                      ).format(
                        new Date(
                          notificacao.criadoEm,
                        ),
                      )}
                    </small>
                  </footer>
                </article>
              ),
            )}
          </div>
        )}

        <footer className={styles.pagination}>
          <button
            type="button"
            disabled={pagina <= 1}
            onClick={() =>
              setPagina(
                (atual) =>
                  atual - 1,
              )
            }
          >
            Anterior
          </button>

          <span>
            Página {pagina} de{' '}
            {consulta.data
              ?.paginacao
              .totalPaginas || 1}
          </span>

          <button
            type="button"
            disabled={
              pagina >=
              (consulta.data
                ?.paginacao
                .totalPaginas || 1)
            }
            onClick={() =>
              setPagina(
                (atual) =>
                  atual + 1,
              )
            }
          >
            Próxima
          </button>
        </footer>
      </section>

      {modalAberto && (
        <div className={styles.backdrop}>
          <section className={styles.modal}>
            <header>
              <div>
                <span>COMUNICAÇÃO</span>
                <h2>Nova mensagem</h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setModalAberto(false)
                }
              >
                <X size={20} />
              </button>
            </header>

            <form onSubmit={enviar}>
              <label>
                <span>Tipo</span>

                <select
                  value={tipo}
                  onChange={(event) =>
                    setTipo(
                      event.target
                        .value as TipoNotificacao,
                    )
                  }
                >
                  {Object.entries(
                    rotulosTipo,
                  ).map(
                    ([valor, rotulo]) => (
                      <option
                        key={valor}
                        value={valor}
                      >
                        {rotulo}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label>
                <span>Título</span>

                <input
                  required
                  minLength={3}
                  maxLength={120}
                  value={titulo}
                  onChange={(event) =>
                    setTitulo(
                      event.target.value,
                    )
                  }
                />
              </label>

              <label>
                <span>Mensagem</span>

                <textarea
                  required
                  minLength={3}
                  maxLength={3000}
                  rows={6}
                  value={mensagem}
                  onChange={(event) =>
                    setMensagem(
                      event.target.value,
                    )
                  }
                />
              </label>

              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={todosAlunos}
                  onChange={(event) => {
                    setTodosAlunos(
                      event.target.checked,
                    )

                    if (
                      event.target.checked
                    ) {
                      setAlunoIds([])
                    }
                  }}
                />

                <span>
                  Enviar para todos os alunos
                </span>
              </label>

              {!todosAlunos && (
                <label>
                  <span>
                    Alunos
                  </span>

                  <select
                    multiple
                    required
                    className={styles.multiple}
                    value={alunoIds}
                    onChange={(event) =>
                      setAlunoIds(
                        Array.from(
                          event.target
                            .selectedOptions,
                        ).map(
                          (opcao) =>
                            opcao.value,
                        ),
                      )
                    }
                  >
                    {consultaAlunos.data
                      ?.alunos.map(
                        (aluno) => (
                          <option
                            key={aluno.id}
                            value={aluno.id}
                          >
                            {
                              aluno.usuario
                                .nome
                            }{' '}
                            —{' '}
                            {aluno.matricula}
                          </option>
                        ),
                      )}
                  </select>
                </label>
              )}

              {criarMutation.isError && (
                <div className={styles.error}>
                  <AlertCircle size={17} />

                  {mensagemErro(
                    criarMutation.error,
                  )}
                </div>
              )}

              <footer>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() =>
                    setModalAberto(false)
                  }
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={
                    criarMutation.isPending
                  }
                >
                  <Send size={17} />

                  {criarMutation.isPending
                    ? 'Enviando...'
                    : 'Enviar'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}