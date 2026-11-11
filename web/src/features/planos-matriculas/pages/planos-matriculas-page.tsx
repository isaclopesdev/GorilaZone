import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  AlertCircle,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  ToggleLeft,
  ToggleRight,
  UsersRound,
  X,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import { ApiError } from '@/core/http/api-error'
import { useAuth } from '@/features/auth/context/auth.context'
import { listarAlunos } from '@/features/alunos/services/alunos.service'

import {
  atualizarPlano,
  atualizarStatusMatricula,
  atualizarStatusPlano,
  criarMatricula,
  criarPlano,
  listarMatriculas,
  listarPlanos,
} from '../services/planos-matriculas.service'

import type {
  CriarPlanoDados,
  Matricula,
  PeriodicidadePlano,
  Plano,
  StatusMatricula,
  StatusPlano,
} from '../types/planos-matriculas.types'

import styles from './planos-matriculas-page.module.css'

const limite = 10

const rotulosPeriodicidade: Record<
  PeriodicidadePlano,
  string
> = {
  MENSAL: 'Mensal',
  TRIMESTRAL: 'Trimestral',
  SEMESTRAL: 'Semestral',
  ANUAL: 'Anual',
}

const rotulosMatricula: Record<
  StatusMatricula,
  string
> = {
  ATIVA: 'Ativa',
  TRANCADA: 'Trancada',
  CANCELADA: 'Cancelada',
  ENCERRADA: 'Encerrada',
}

function formatarMoeda(
  centavos: number,
): string {
  return new Intl.NumberFormat(
    'pt-BR',
    {
      style: 'currency',
      currency: 'BRL',
    },
  ).format(
    centavos / 100,
  )
}

function formatarData(
  data: string,
): string {
  return new Intl.DateTimeFormat(
    'pt-BR',
    {
      timeZone: 'UTC',
    },
  ).format(
    new Date(data),
  )
}

function obterMensagemErro(
  erro: unknown,
): string {
  if (
    erro instanceof ApiError
  ) {
    return erro.message
  }

  return 'Não foi possível concluir a operação.'
}

type Aba =
  | 'PLANOS'
  | 'MATRICULAS'

type FormularioPlano = {
  nome: string
  descricao: string
  valor: string
  periodicidade: PeriodicidadePlano
}

type FormularioMatricula = {
  alunoId: string
  planoId: string
  inicioEm: string
  observacoes: string
}

const planoInicial: FormularioPlano = {
  nome: '',
  descricao: '',
  valor: '',
  periodicidade: 'MENSAL',
}

const matriculaInicial: FormularioMatricula = {
  alunoId: '',
  planoId: '',
  inicioEm: new Date()
    .toISOString()
    .slice(0, 10),
  observacoes: '',
}

export function PlanosMatriculasPage() {
  const queryClient =
    useQueryClient()

  const { sessao } =
    useAuth()

  const [
    aba,
    setAba,
  ] =
    useState<Aba>(
      'PLANOS',
    )

  const [
    paginaPlanos,
    setPaginaPlanos,
  ] =
    useState(1)

  const [
    paginaMatriculas,
    setPaginaMatriculas,
  ] =
    useState(1)

  const [
    buscaPlanoDigitada,
    setBuscaPlanoDigitada,
  ] =
    useState('')

  const [
    buscaPlano,
    setBuscaPlano,
  ] =
    useState('')

  const [
    statusPlano,
    setStatusPlano,
  ] =
    useState<
      StatusPlano | ''
    >('')

  const [
    periodicidade,
    setPeriodicidade,
  ] =
    useState<
      PeriodicidadePlano | ''
    >('')

  const [
    buscaMatriculaDigitada,
    setBuscaMatriculaDigitada,
  ] =
    useState('')

  const [
    buscaMatricula,
    setBuscaMatricula,
  ] =
    useState('')

  const [
    statusMatricula,
    setStatusMatricula,
  ] =
    useState<
      StatusMatricula | ''
    >('')

  const [
    modalPlanoAberto,
    setModalPlanoAberto,
  ] =
    useState(false)

  const [
    planoEmEdicao,
    setPlanoEmEdicao,
  ] =
    useState<Plano | null>(
      null,
    )

  const [
    formularioPlano,
    setFormularioPlano,
  ] =
    useState<FormularioPlano>(
      planoInicial,
    )

  const [
    modalMatriculaAberto,
    setModalMatriculaAberto,
  ] =
    useState(false)

  const [
    formularioMatricula,
    setFormularioMatricula,
  ] =
    useState<FormularioMatricula>(
      matriculaInicial,
    )

  const papel =
    sessao
      ?.academiaAtual.papel

  const podeGerenciarPlanos =
    papel ===
      'PROPRIETARIO' ||
    papel ===
      'ADMINISTRADOR'

  const consultaPlanos =
    useQuery({
      queryKey: [
        'planos',
        {
          pagina:
            paginaPlanos,

          busca:
            buscaPlano,

          status:
            statusPlano,

          periodicidade,
        },
      ],

      queryFn: () =>
        listarPlanos({
          pagina:
            paginaPlanos,

          limite,

          busca:
            buscaPlano ||
            undefined,

          status:
            statusPlano ||
            undefined,

          periodicidade:
            periodicidade ||
            undefined,
        }),

      placeholderData:
        keepPreviousData,
    })

  const consultaMatriculas =
    useQuery({
      queryKey: [
        'matriculas',
        {
          pagina:
            paginaMatriculas,

          busca:
            buscaMatricula,

          status:
            statusMatricula,
        },
      ],

      queryFn: () =>
        listarMatriculas({
          pagina:
            paginaMatriculas,

          limite,

          busca:
            buscaMatricula ||
            undefined,

          status:
            statusMatricula ||
            undefined,
        }),

      placeholderData:
        keepPreviousData,
    })

  const consultaPlanosAtivos =
    useQuery({
      queryKey: [
        'planos',
        'ativos',
      ],

      queryFn: () =>
        listarPlanos({
          pagina: 1,
          limite: 100,
          status: 'ATIVO',
        }),
    })

  const consultaAlunos =
    useQuery({
      queryKey: [
        'alunos',
        'opcoes-matricula',
      ],

      queryFn: () =>
        listarAlunos({
          pagina: 1,
          limite: 100,
        }),
    })

  const salvarPlanoMutation =
    useMutation({
      mutationFn:
        async ({
          planoId,
          dados,
        }: {
          planoId?: string
          dados: CriarPlanoDados
        }) => {
          if (
            planoId
          ) {
            return atualizarPlano(
              planoId,
              dados,
            )
          }

          return criarPlano(
            dados,
          )
        },

      onSuccess:
        async () => {
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: [
                'planos',
              ],
            }),

            queryClient.invalidateQueries({
              queryKey: [
                'dashboard',
              ],
            }),
          ])

          fecharModalPlano()
        },
    })

  const statusPlanoMutation =
    useMutation({
      mutationFn:
        ({
          planoId,
          status,
        }: {
          planoId: string
          status: StatusPlano
        }) =>
          atualizarStatusPlano(
            planoId,
            status,
          ),

      onSuccess:
        async () => {
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: [
                'planos',
              ],
            }),

            queryClient.invalidateQueries({
              queryKey: [
                'dashboard',
              ],
            }),
          ])
        },
    })

  const criarMatriculaMutation =
    useMutation({
      mutationFn:
        criarMatricula,

      onSuccess:
        async () => {
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: [
                'matriculas',
              ],
            }),

            queryClient.invalidateQueries({
              queryKey: [
                'alunos',
              ],
            }),

            queryClient.invalidateQueries({
              queryKey: [
                'dashboard',
              ],
            }),
          ])

          fecharModalMatricula()
        },
    })

  const statusMatriculaMutation =
    useMutation({
      mutationFn:
        ({
          matriculaId,
          status,
        }: {
          matriculaId: string
          status: StatusMatricula
        }) =>
          atualizarStatusMatricula(
            matriculaId,
            status,
          ),

      onSuccess:
        async () => {
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: [
                'matriculas',
              ],
            }),

            queryClient.invalidateQueries({
              queryKey: [
                'alunos',
              ],
            }),

            queryClient.invalidateQueries({
              queryKey: [
                'dashboard',
              ],
            }),
          ])
        },
    })

  const planos =
    consultaPlanos.data
      ?.planos ??
    []

  const matriculas =
    consultaMatriculas.data
      ?.matriculas ??
    []

  function pesquisarPlano(
    event: FormEvent,
  ) {
    event.preventDefault()

    setPaginaPlanos(
      1,
    )

    setBuscaPlano(
      buscaPlanoDigitada.trim(),
    )
  }

  function pesquisarMatricula(
    event: FormEvent,
  ) {
    event.preventDefault()

    setPaginaMatriculas(
      1,
    )

    setBuscaMatricula(
      buscaMatriculaDigitada.trim(),
    )
  }

  function abrirNovoPlano() {
    salvarPlanoMutation.reset()

    setPlanoEmEdicao(
      null,
    )

    setFormularioPlano(
      planoInicial,
    )

    setModalPlanoAberto(
      true,
    )
  }

  function abrirEdicaoPlano(
    plano: Plano,
  ) {
    salvarPlanoMutation.reset()

    setPlanoEmEdicao(
      plano,
    )

    setFormularioPlano({
      nome:
        plano.nome,

      descricao:
        plano.descricao ??
        '',

      valor:
        (
          plano.valorCentavos /
          100
        ).toFixed(
          2,
        ),

      periodicidade:
        plano.periodicidade,
    })

    setModalPlanoAberto(
      true,
    )
  }

  function fecharModalPlano() {
    if (
      salvarPlanoMutation.isPending
    ) {
      return
    }

    salvarPlanoMutation.reset()

    setModalPlanoAberto(
      false,
    )

    setPlanoEmEdicao(
      null,
    )

    setFormularioPlano(
      planoInicial,
    )
  }

  function salvarPlano(
    event: FormEvent,
  ) {
    event.preventDefault()

    const valor =
      Number(
        formularioPlano.valor.replace(
          ',',
          '.',
        ),
      )

    if (
      !Number.isFinite(
        valor,
      ) ||
      valor < 0
    ) {
      return
    }

    salvarPlanoMutation.mutate({
      planoId:
        planoEmEdicao
          ?.id,

      dados: {
        nome:
          formularioPlano.nome.trim(),

        descricao:
          formularioPlano.descricao.trim() ||
          undefined,

        valorCentavos:
          Math.round(
            valor *
              100,
          ),

        periodicidade:
          formularioPlano.periodicidade,
      },
    })
  }

  function alterarStatusPlano(
    plano: Plano,
  ) {
    statusPlanoMutation.mutate({
      planoId:
        plano.id,

      status:
        plano.status ===
        'ATIVO'
          ? 'INATIVO'
          : 'ATIVO',
    })
  }

  function abrirNovaMatricula() {
    criarMatriculaMutation.reset()

    setFormularioMatricula({
      ...matriculaInicial,

      inicioEm:
        new Date()
          .toISOString()
          .slice(
            0,
            10,
          ),
    })

    setModalMatriculaAberto(
      true,
    )
  }

  function fecharModalMatricula() {
    if (
      criarMatriculaMutation.isPending
    ) {
      return
    }

    criarMatriculaMutation.reset()

    setModalMatriculaAberto(
      false,
    )

    setFormularioMatricula(
      matriculaInicial,
    )
  }

  function salvarMatricula(
    event: FormEvent,
  ) {
    event.preventDefault()

    criarMatriculaMutation.mutate({
      alunoId:
        formularioMatricula.alunoId,

      planoId:
        formularioMatricula.planoId,

      inicioEm:
        formularioMatricula.inicioEm ||
        undefined,

      observacoes:
        formularioMatricula.observacoes ||
        undefined,
    })
  }

  function mudarStatusMatricula(
    matricula: Matricula,
    status: StatusMatricula,
  ) {
    if (
      status ===
      matricula.status
    ) {
      return
    }

    statusMatriculaMutation.mutate({
      matriculaId:
        matricula.id,

      status,
    })
  }

  return (
    <div
      className={
        styles.page
      }
    >
      <header
        className={
          styles.heading
        }
      >
        <div>
          <span
            className={
              styles.eyebrow
            }
          >
            Comercial e alunos
          </span>

          <h1>
            Planos e matrículas
          </h1>

          <p>
            Gerencie os planos
            comerciais e os vínculos
            dos alunos da academia.
          </p>
        </div>

        {aba ===
        'PLANOS' ? (
          podeGerenciarPlanos && (
            <button
              type="button"
              className={
                styles.primaryButton
              }
              onClick={
                abrirNovoPlano
              }
            >
              <Plus
                size={18}
              />

              Novo plano
            </button>
          )
        ) : (
          <button
            type="button"
            className={
              styles.primaryButton
            }
            onClick={
              abrirNovaMatricula
            }
          >
            <Plus
              size={18}
            />

            Nova matrícula
          </button>
        )}
      </header>

      <div
        className={
          styles.tabs
        }
      >
        <button
          type="button"
          className={
            aba ===
            'PLANOS'
              ? styles.tabActive
              : ''
          }
          onClick={() =>
            setAba(
              'PLANOS',
            )
          }
        >
          <ClipboardList
            size={18}
          />

          Planos
        </button>

        <button
          type="button"
          className={
            aba ===
            'MATRICULAS'
              ? styles.tabActive
              : ''
          }
          onClick={() =>
            setAba(
              'MATRICULAS',
            )
          }
        >
          <UsersRound
            size={18}
          />

          Matrículas
        </button>
      </div>

      {aba ===
        'PLANOS' && (
        <>
          <section
            className={
              styles.summaryGrid
            }
          >
            <article>
              <span>
                Total encontrado
              </span>

              <strong>
                {consultaPlanos.data
                  ?.paginacao
                  .total ??
                  0}
              </strong>
            </article>

            <article>
              <span>
                Planos ativos nesta
                página
              </span>

              <strong>
                {
                  planos.filter(
                    (plano) =>
                      plano.status ===
                      'ATIVO',
                  ).length
                }
              </strong>
            </article>
          </section>

          <section
            className={
              styles.panel
            }
          >
            <div
              className={
                styles.filters
              }
            >
              <form
                className={
                  styles.searchBox
                }
                onSubmit={
                  pesquisarPlano
                }
              >
                <Search
                  size={17}
                />

                <input
                  value={
                    buscaPlanoDigitada
                  }
                  placeholder="Buscar plano"
                  onChange={(
                    event,
                  ) =>
                    setBuscaPlanoDigitada(
                      event
                        .target
                        .value,
                    )
                  }
                />

                <button
                  type="submit"
                >
                  Buscar
                </button>
              </form>

              <select
                value={
                  statusPlano
                }
                onChange={(
                  event,
                ) => {
                  setPaginaPlanos(
                    1,
                  )

                  setStatusPlano(
                    event.target
                      .value as
                      | StatusPlano
                      | '',
                  )
                }}
              >
                <option value="">
                  Todos os status
                </option>

                <option value="ATIVO">
                  Ativos
                </option>

                <option value="INATIVO">
                  Inativos
                </option>
              </select>

              <select
                value={
                  periodicidade
                }
                onChange={(
                  event,
                ) => {
                  setPaginaPlanos(
                    1,
                  )

                  setPeriodicidade(
                    event.target
                      .value as
                      | PeriodicidadePlano
                      | '',
                  )
                }}
              >
                <option value="">
                  Todas as
                  periodicidades
                </option>

                {Object.entries(
                  rotulosPeriodicidade,
                ).map(
                  ([
                    valor,
                    rotulo,
                  ]) => (
                    <option
                      key={
                        valor
                      }
                      value={
                        valor
                      }
                    >
                      {rotulo}
                    </option>
                  ),
                )}
              </select>
            </div>

            {consultaPlanos.isError ? (
              <div
                className={
                  styles.errorState
                }
              >
                <AlertCircle
                  size={25}
                />

                <strong>
                  Não foi possível
                  carregar os planos
                </strong>

                <span>
                  {obterMensagemErro(
                    consultaPlanos.error,
                  )}
                </span>
              </div>
            ) : consultaPlanos.isLoading ? (
              <div
                className={
                  styles.loadingState
                }
              >
                <RefreshCw
                  size={24}
                />

                Carregando planos...
              </div>
            ) : planos.length ===
              0 ? (
              <div
                className={
                  styles.emptyState
                }
              >
                <ClipboardList
                  size={28}
                />

                <strong>
                  Nenhum plano
                  encontrado
                </strong>

                <span>
                  Cadastre ou altere
                  os filtros da
                  consulta.
                </span>
              </div>
            ) : (
              <div
                className={
                  styles.planGrid
                }
              >
                {planos.map(
                  (
                    plano,
                  ) => (
                    <article
                      key={
                        plano.id
                      }
                      className={
                        styles.planCard
                      }
                    >
                      <div
                        className={
                          styles.planHeader
                        }
                      >
                        <span
                          className={`${styles.statusBadge} ${
                            plano.status ===
                            'ATIVO'
                              ? styles.statusActive
                              : styles.statusInactive
                          }`}
                        >
                          {
                            plano.status ===
                            'ATIVO'
                              ? 'Ativo'
                              : 'Inativo'
                          }
                        </span>

                        {podeGerenciarPlanos && (
                          <div
                            className={
                              styles.planActions
                            }
                          >
                            <button
                              type="button"
                              title="Editar plano"
                              onClick={() =>
                                abrirEdicaoPlano(
                                  plano,
                                )
                              }
                            >
                              <Edit3
                                size={16}
                              />
                            </button>

                            <button
                              type="button"
                              title={
                                plano.status ===
                                'ATIVO'
                                  ? 'Desativar plano'
                                  : 'Ativar plano'
                              }
                              disabled={
                                statusPlanoMutation.isPending
                              }
                              onClick={() =>
                                alterarStatusPlano(
                                  plano,
                                )
                              }
                            >
                              {plano.status ===
                              'ATIVO' ? (
                                <ToggleRight
                                  size={19}
                                />
                              ) : (
                                <ToggleLeft
                                  size={19}
                                />
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      <h2>
                        {
                          plano.nome
                        }
                      </h2>

                      <p>
                        {plano.descricao ||
                          'Sem descrição cadastrada.'}
                      </p>

                      <strong
                        className={
                          styles.planPrice
                        }
                      >
                        {formatarMoeda(
                          plano.valorCentavos,
                        )}
                      </strong>

                      <span
                        className={
                          styles.planPeriod
                        }
                      >
                        {
                          rotulosPeriodicidade[
                            plano
                              .periodicidade
                          ]
                        }
                      </span>
                    </article>
                  ),
                )}
              </div>
            )}

            <div
              className={
                styles.pagination
              }
            >
              <span>
                Página{' '}
                {paginaPlanos} de{' '}
                {consultaPlanos.data
                  ?.paginacao
                  .totalPaginas ||
                  1}
              </span>

              <div>
                <button
                  type="button"
                  disabled={
                    paginaPlanos <=
                    1
                  }
                  onClick={() =>
                    setPaginaPlanos(
                      (atual) =>
                        atual -
                        1,
                    )
                  }
                >
                  <ChevronLeft
                    size={17}
                  />
                </button>

                <button
                  type="button"
                  disabled={
                    paginaPlanos >=
                    (consultaPlanos.data
                      ?.paginacao
                      .totalPaginas ||
                      1)
                  }
                  onClick={() =>
                    setPaginaPlanos(
                      (atual) =>
                        atual +
                        1,
                    )
                  }
                >
                  <ChevronRight
                    size={17}
                  />
                </button>
              </div>
            </div>
          </section>
        </>
      )}

      {aba ===
        'MATRICULAS' && (
        <>
          <section
            className={
              styles.summaryGrid
            }
          >
            <article>
              <span>
                Matrículas
                encontradas
              </span>

              <strong>
                {consultaMatriculas.data
                  ?.paginacao
                  .total ??
                  0}
              </strong>
            </article>

            <article>
              <span>
                Ativas nesta página
              </span>

              <strong>
                {
                  matriculas.filter(
                    (
                      matricula,
                    ) =>
                      matricula.status ===
                      'ATIVA',
                  ).length
                }
              </strong>
            </article>
          </section>

          <section
            className={
              styles.panel
            }
          >
            <div
              className={
                styles.filters
              }
            >
              <form
                className={
                  styles.searchBox
                }
                onSubmit={
                  pesquisarMatricula
                }
              >
                <Search
                  size={17}
                />

                <input
                  value={
                    buscaMatriculaDigitada
                  }
                  placeholder="Aluno, matrícula, e-mail ou plano"
                  onChange={(
                    event,
                  ) =>
                    setBuscaMatriculaDigitada(
                      event
                        .target
                        .value,
                    )
                  }
                />

                <button
                  type="submit"
                >
                  Buscar
                </button>
              </form>

              <select
                value={
                  statusMatricula
                }
                onChange={(
                  event,
                ) => {
                  setPaginaMatriculas(
                    1,
                  )

                  setStatusMatricula(
                    event.target
                      .value as
                      | StatusMatricula
                      | '',
                  )
                }}
              >
                <option value="">
                  Todos os status
                </option>

                {Object.entries(
                  rotulosMatricula,
                ).map(
                  ([
                    valor,
                    rotulo,
                  ]) => (
                    <option
                      key={
                        valor
                      }
                      value={
                        valor
                      }
                    >
                      {rotulo}
                    </option>
                  ),
                )}
              </select>
            </div>

            {consultaMatriculas.isError ? (
              <div
                className={
                  styles.errorState
                }
              >
                <AlertCircle
                  size={25}
                />

                <strong>
                  Não foi possível
                  carregar as
                  matrículas
                </strong>

                <span>
                  {obterMensagemErro(
                    consultaMatriculas.error,
                  )}
                </span>
              </div>
            ) : consultaMatriculas.isLoading ? (
              <div
                className={
                  styles.loadingState
                }
              >
                <RefreshCw
                  size={24}
                />

                Carregando
                matrículas...
              </div>
            ) : matriculas.length ===
              0 ? (
              <div
                className={
                  styles.emptyState
                }
              >
                <UsersRound
                  size={28}
                />

                <strong>
                  Nenhuma matrícula
                  encontrada
                </strong>

                <span>
                  Crie uma nova
                  matrícula ou altere
                  os filtros.
                </span>
              </div>
            ) : (
              <div
                className={
                  styles.tableWrapper
                }
              >
                <table
                  className={
                    styles.table
                  }
                >
                  <thead>
                    <tr>
                      <th>
                        Aluno
                      </th>

                      <th>
                        Plano
                      </th>

                      <th>
                        Valor
                      </th>

                      <th>
                        Início
                      </th>

                      <th>
                        Próxima cobrança
                      </th>

                      <th>
                        Status
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {matriculas.map(
                      (
                        matricula,
                      ) => (
                        <tr
                          key={
                            matricula.id
                          }
                        >
                          <td>
                            <div
                              className={
                                styles.studentCell
                              }
                            >
                              <strong>
                                {
                                  matricula
                                    .aluno
                                    .membro
                                    .usuario
                                    .nome
                                }
                              </strong>

                              <span>
                                {
                                  matricula
                                    .aluno
                                    .matricula
                                }
                              </span>
                            </div>
                          </td>

                          <td>
                            {
                              matricula
                                .plano
                                .nome
                            }
                          </td>

                          <td>
                            {formatarMoeda(
                              matricula.valorCentavos,
                            )}
                          </td>

                          <td>
                            {formatarData(
                              matricula.inicioEm,
                            )}
                          </td>

                          <td>
                            {formatarData(
                              matricula.proximaCobrancaEm,
                            )}
                          </td>

                          <td>
                            <select
                              className={`${styles.statusSelect} ${
                                styles[
                                  `matricula${matricula.status}`
                                ]
                              }`}
                              value={
                                matricula.status
                              }
                              disabled={
                                statusMatriculaMutation.isPending ||
                                matricula.status ===
                                  'CANCELADA' ||
                                matricula.status ===
                                  'ENCERRADA'
                              }
                              onChange={(
                                event,
                              ) =>
                                mudarStatusMatricula(
                                  matricula,
                                  event
                                    .target
                                    .value as StatusMatricula,
                                )
                              }
                            >
                              <option value="ATIVA">
                                Ativa
                              </option>

                              <option value="TRANCADA">
                                Trancada
                              </option>

                              <option value="CANCELADA">
                                Cancelada
                              </option>

                              <option value="ENCERRADA">
                                Encerrada
                              </option>
                            </select>
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            )}

            <div
              className={
                styles.pagination
              }
            >
              <span>
                Página{' '}
                {paginaMatriculas}{' '}
                de{' '}
                {consultaMatriculas.data
                  ?.paginacao
                  .totalPaginas ||
                  1}
              </span>

              <div>
                <button
                  type="button"
                  disabled={
                    paginaMatriculas <=
                    1
                  }
                  onClick={() =>
                    setPaginaMatriculas(
                      (atual) =>
                        atual -
                        1,
                    )
                  }
                >
                  <ChevronLeft
                    size={17}
                  />
                </button>

                <button
                  type="button"
                  disabled={
                    paginaMatriculas >=
                    (consultaMatriculas.data
                      ?.paginacao
                      .totalPaginas ||
                      1)
                  }
                  onClick={() =>
                    setPaginaMatriculas(
                      (atual) =>
                        atual +
                        1,
                    )
                  }
                >
                  <ChevronRight
                    size={17}
                  />
                </button>
              </div>
            </div>
          </section>
        </>
      )}

      {modalPlanoAberto && (
        <div
          className={
            styles.modalBackdrop
          }
        >
          <section
            className={
              styles.modal
            }
          >
            <header>
              <div>
                <span>
                  PLANO
                </span>

                <h2>
                  {planoEmEdicao
                    ? 'Editar plano'
                    : 'Novo plano'}
                </h2>
              </div>

              <button
                type="button"
                onClick={
                  fecharModalPlano
                }
              >
                <X
                  size={19}
                />
              </button>
            </header>

            <form
              onSubmit={
                salvarPlano
              }
            >
              <label>
                <span>
                  Nome
                </span>

                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={
                    formularioPlano.nome
                  }
                  placeholder="Ex.: Plano Premium"
                  onChange={(
                    event,
                  ) =>
                    setFormularioPlano(
                      {
                        ...formularioPlano,
                        nome:
                          event
                            .target
                            .value,
                      },
                    )
                  }
                />
              </label>

              <div
                className={
                  styles.formGrid
                }
              >
                <label>
                  <span>
                    Valor
                  </span>

                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={
                      formularioPlano.valor
                    }
                    placeholder="99.90"
                    onChange={(
                      event,
                    ) =>
                      setFormularioPlano(
                        {
                          ...formularioPlano,
                          valor:
                            event
                              .target
                              .value,
                        },
                      )
                    }
                  />
                </label>

                <label>
                  <span>
                    Periodicidade
                  </span>

                  <select
                    value={
                      formularioPlano.periodicidade
                    }
                    onChange={(
                      event,
                    ) =>
                      setFormularioPlano(
                        {
                          ...formularioPlano,
                          periodicidade:
                            event
                              .target
                              .value as PeriodicidadePlano,
                        },
                      )
                    }
                  >
                    {Object.entries(
                      rotulosPeriodicidade,
                    ).map(
                      ([
                        valor,
                        rotulo,
                      ]) => (
                        <option
                          key={
                            valor
                          }
                          value={
                            valor
                          }
                        >
                          {rotulo}
                        </option>
                      ),
                    )}
                  </select>
                </label>
              </div>

              <label>
                <span>
                  Descrição
                </span>

                <textarea
                  maxLength={1000}
                  rows={4}
                  value={
                    formularioPlano.descricao
                  }
                  placeholder="Descrição opcional do plano"
                  onChange={(
                    event,
                  ) =>
                    setFormularioPlano(
                      {
                        ...formularioPlano,
                        descricao:
                          event
                            .target
                            .value,
                      },
                    )
                  }
                />
              </label>

              {salvarPlanoMutation.isError && (
                <div
                  className={
                    styles.formError
                  }
                >
                  <AlertCircle
                    size={17}
                  />

                  {obterMensagemErro(
                    salvarPlanoMutation.error,
                  )}
                </div>
              )}

              <footer>
                <button
                  type="button"
                  className={
                    styles.secondaryButton
                  }
                  onClick={
                    fecharModalPlano
                  }
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={
                    styles.primaryButton
                  }
                  disabled={
                    salvarPlanoMutation.isPending
                  }
                >
                  {salvarPlanoMutation.isPending
                    ? 'Salvando...'
                    : planoEmEdicao
                      ? 'Salvar alterações'
                      : 'Criar plano'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {modalMatriculaAberto && (
        <div
          className={
            styles.modalBackdrop
          }
        >
          <section
            className={
              styles.modal
            }
          >
            <header>
              <div>
                <span>
                  MATRÍCULA
                </span>

                <h2>
                  Nova matrícula
                </h2>
              </div>

              <button
                type="button"
                onClick={
                  fecharModalMatricula
                }
              >
                <X
                  size={19}
                />
              </button>
            </header>

            <form
              onSubmit={
                salvarMatricula
              }
            >
              <label>
                <span>
                  Aluno
                </span>

                <select
                  required
                  value={
                    formularioMatricula.alunoId
                  }
                  onChange={(
                    event,
                  ) =>
                    setFormularioMatricula(
                      {
                        ...formularioMatricula,
                        alunoId:
                          event
                            .target
                            .value,
                      },
                    )
                  }
                >
                  <option value="">
                    Selecione o aluno
                  </option>

                  {consultaAlunos.data
                    ?.alunos.map(
                      (
                        aluno,
                      ) => (
                        <option
                          key={
                            aluno.id
                          }
                          value={
                            aluno.id
                          }
                        >
                          {
                            aluno
                              .usuario
                              .nome
                          }{' '}
                          —{' '}
                          {
                            aluno.matricula
                          }
                        </option>
                      ),
                    )}
                </select>
              </label>

              <label>
                <span>
                  Plano
                </span>

                <select
                  required
                  value={
                    formularioMatricula.planoId
                  }
                  onChange={(
                    event,
                  ) =>
                    setFormularioMatricula(
                      {
                        ...formularioMatricula,
                        planoId:
                          event
                            .target
                            .value,
                      },
                    )
                  }
                >
                  <option value="">
                    Selecione o plano
                  </option>

                  {consultaPlanosAtivos.data
                    ?.planos.map(
                      (
                        plano,
                      ) => (
                        <option
                          key={
                            plano.id
                          }
                          value={
                            plano.id
                          }
                        >
                          {
                            plano.nome
                          }{' '}
                          —{' '}
                          {formatarMoeda(
                            plano.valorCentavos,
                          )}
                        </option>
                      ),
                    )}
                </select>
              </label>

              <label>
                <span>
                  Data de início
                </span>

                <div
                  className={
                    styles.inputWithIcon
                  }
                >
                  <CalendarRange
                    size={17}
                  />

                  <input
                    type="date"
                    value={
                      formularioMatricula.inicioEm
                    }
                    onChange={(
                      event,
                    ) =>
                      setFormularioMatricula(
                        {
                          ...formularioMatricula,
                          inicioEm:
                            event
                              .target
                              .value,
                        },
                      )
                    }
                  />
                </div>
              </label>

              <label>
                <span>
                  Observações
                </span>

                <textarea
                  maxLength={1000}
                  rows={4}
                  value={
                    formularioMatricula.observacoes
                  }
                  placeholder="Observações opcionais"
                  onChange={(
                    event,
                  ) =>
                    setFormularioMatricula(
                      {
                        ...formularioMatricula,
                        observacoes:
                          event
                            .target
                            .value,
                      },
                    )
                  }
                />
              </label>

              {criarMatriculaMutation.isError && (
                <div
                  className={
                    styles.formError
                  }
                >
                  <AlertCircle
                    size={17}
                  />

                  {obterMensagemErro(
                    criarMatriculaMutation.error,
                  )}
                </div>
              )}

              <footer>
                <button
                  type="button"
                  className={
                    styles.secondaryButton
                  }
                  onClick={
                    fecharModalMatricula
                  }
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={
                    styles.primaryButton
                  }
                  disabled={
                    criarMatriculaMutation.isPending
                  }
                >
                  {criarMatriculaMutation.isPending
                    ? 'Criando...'
                    : 'Criar matrícula'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}