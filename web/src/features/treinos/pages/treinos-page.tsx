import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  ToggleLeft,
  ToggleRight,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import { ApiError } from '@/core/http/api-error'
import { listarAlunos } from '@/features/alunos/services/alunos.service'

import {
  atualizarStatusTreino,
  atualizarTreino,
  criarTreino,
  listarTreinos,
} from '../services/treinos.service'

import type {
  AtualizarTreinoDados,
  CriarTreinoDados,
  DiaSemana,
  ExercicioTreinoDados,
  StatusTreino,
  Treino,
} from '../types/treino.types'

import { criarChaveFormulario } from '@/core/ui/local-key'
import styles from './treinos-page.module.css'

const limite = 10

const dias: Array<{
  valor: DiaSemana
  rotulo: string
}> = [
  {
    valor: 'SEGUNDA',
    rotulo: 'Seg',
  },
  {
    valor: 'TERCA',
    rotulo: 'Ter',
  },
  {
    valor: 'QUARTA',
    rotulo: 'Qua',
  },
  {
    valor: 'QUINTA',
    rotulo: 'Qui',
  },
  {
    valor: 'SEXTA',
    rotulo: 'Sex',
  },
  {
    valor: 'SABADO',
    rotulo: 'Sáb',
  },
  {
    valor: 'DOMINGO',
    rotulo: 'Dom',
  },
]

type ExercicioFormulario =
  ExercicioTreinoDados & {
    chave: string
    carga: string
    descanso: string
  }

type FormularioTreino = {
  alunoId: string
  nome: string
  objetivo: string
  descricao: string
  diasSemana: DiaSemana[]
  inicioEm: string
  fimEm: string
  exercicios: ExercicioFormulario[]
}

function novoExercicio(): ExercicioFormulario {
  return {
    chave:
      criarChaveFormulario(),

    nome: '',
    grupoMuscular: '',
    series: 3,
    repeticoes: '10',
    carga: '',
    descanso: '60',
    observacoes: '',
  }
}

function formularioInicial(): FormularioTreino {
  return {
    alunoId: '',
    nome: '',
    objetivo: '',
    descricao: '',
    diasSemana: [],
    inicioEm: '',
    fimEm: '',
    exercicios: [
      novoExercicio(),
    ],
  }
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

function formatarData(
  data: string | null,
): string {
  if (!data) {
    return 'Sem limite'
  }

  return new Intl.DateTimeFormat(
    'pt-BR',
    {
      timeZone: 'UTC',
    },
  ).format(
    new Date(data),
  )
}

export function TreinosPage() {
  const queryClient =
    useQueryClient()

  const [
    pagina,
    setPagina,
  ] =
    useState(1)

  const [
    buscaDigitada,
    setBuscaDigitada,
  ] =
    useState('')

  const [
    busca,
    setBusca,
  ] =
    useState('')

  const [
    status,
    setStatus,
  ] =
    useState<
      StatusTreino | ''
    >('')

  const [
    modalAberto,
    setModalAberto,
  ] =
    useState(false)

  const [
    treinoEmEdicao,
    setTreinoEmEdicao,
  ] =
    useState<Treino | null>(
      null,
    )

  const [
    formulario,
    setFormulario,
  ] =
    useState<FormularioTreino>(
      formularioInicial,
    )

  const [
    exerciciosAlterados,
    setExerciciosAlterados,
  ] =
    useState(false)

  const [
    erroFormulario,
    setErroFormulario,
  ] =
    useState<string | null>(
      null,
    )

  const consultaTreinos =
    useQuery({
      queryKey: [
        'treinos',
        {
          pagina,
          busca,
          status,
        },
      ],

      queryFn: () =>
        listarTreinos({
          pagina,
          limite,
          busca:
            busca ||
            undefined,
          status:
            status ||
            undefined,
        }),

      placeholderData:
        keepPreviousData,
    })

  const consultaAlunos =
    useQuery({
      queryKey: [
        'alunos',
        'opcoes-treino',
      ],

      queryFn: () =>
        listarAlunos({
          pagina: 1,
          limite: 100,
          status: 'ATIVO',
        }),
    })

  const salvarMutation =
    useMutation({
      mutationFn:
        async ({
          treinoId,
          dados,
        }: {
          treinoId?: string
          dados:
            | CriarTreinoDados
            | AtualizarTreinoDados
        }) => {
          if (
            treinoId
          ) {
            return atualizarTreino(
              treinoId,
              dados as AtualizarTreinoDados,
            )
          }

          return criarTreino(
            dados as CriarTreinoDados,
          )
        },

      onSuccess:
        async () => {
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: [
                'treinos',
              ],
            }),

            queryClient.invalidateQueries({
              queryKey: [
                'dashboard',
              ],
            }),
          ])

          fecharModal()
        },
    })

  const statusMutation =
    useMutation({
      mutationFn:
        ({
          treinoId,
          status,
        }: {
          treinoId: string
          status: StatusTreino
        }) =>
          atualizarStatusTreino(
            treinoId,
            status,
          ),

      onSuccess:
        async () => {
          await queryClient.invalidateQueries({
            queryKey: [
              'treinos',
            ],
          })
        },
    })

  const treinos =
    consultaTreinos.data
      ?.treinos ??
    []

  function pesquisar(
    event: FormEvent,
  ) {
    event.preventDefault()

    setPagina(
      1,
    )

    setBusca(
      buscaDigitada.trim(),
    )
  }

  function abrirNovoTreino() {
    salvarMutation.reset()

    setTreinoEmEdicao(
      null,
    )

    setFormulario(
      formularioInicial(),
    )

    setExerciciosAlterados(
      true,
    )

    setErroFormulario(
      null,
    )

    setModalAberto(
      true,
    )
  }

  function abrirEdicao(
    treino: Treino,
  ) {
    salvarMutation.reset()

    setTreinoEmEdicao(
      treino,
    )

    setFormulario({
      alunoId:
        treino.aluno.id,

      nome:
        treino.nome,

      objetivo:
        treino.objetivo ??
        '',

      descricao:
        treino.descricao ??
        '',

      diasSemana:
        treino.diasSemana,

      inicioEm:
        treino.inicioEm
          ?.slice(
            0,
            10,
          ) ??
        '',

      fimEm:
        treino.fimEm
          ?.slice(
            0,
            10,
          ) ??
        '',

      exercicios:
        treino.exercicios.map(
          (
            exercicio,
          ) => ({
            chave:
              criarChaveFormulario(),

            nome:
              exercicio.nome,

            grupoMuscular:
              exercicio.grupoMuscular ??
              '',

            series:
              exercicio.series,

            repeticoes:
              exercicio.repeticoes,

            carga:
              exercicio.cargaKg !==
              null
                ? String(
                    exercicio.cargaKg,
                  )
                : '',

            descanso:
              exercicio.descansoSegundos !==
              null
                ? String(
                    exercicio.descansoSegundos,
                  )
                : '',

            observacoes:
              exercicio.observacoes ??
              '',
          }),
        ),
    })

    setExerciciosAlterados(
      false,
    )

    setErroFormulario(
      null,
    )

    setModalAberto(
      true,
    )
  }

  function fecharModal() {
    if (
      salvarMutation.isPending
    ) {
      return
    }

    salvarMutation.reset()

    setModalAberto(
      false,
    )

    setTreinoEmEdicao(
      null,
    )

    setFormulario(
      formularioInicial(),
    )

    setErroFormulario(
      null,
    )
  }

  function alternarDia(
    dia: DiaSemana,
  ) {
    setFormulario(
      (
        atual,
      ) => ({
        ...atual,

        diasSemana:
          atual.diasSemana.includes(
            dia,
          )
            ? atual.diasSemana.filter(
                (
                  item,
                ) =>
                  item !==
                  dia,
              )
            : [
                ...atual.diasSemana,
                dia,
              ],
      }),
    )
  }

  function adicionarExercicio() {
    setFormulario(
      (
        atual,
      ) => ({
        ...atual,

        exercicios: [
          ...atual.exercicios,
          novoExercicio(),
        ],
      }),
    )

    setExerciciosAlterados(
      true,
    )
  }

  function removerExercicio(
    chave: string,
  ) {
    setFormulario(
      (
        atual,
      ) => ({
        ...atual,

        exercicios:
          atual.exercicios.filter(
            (
              exercicio,
            ) =>
              exercicio.chave !==
              chave,
          ),
      }),
    )

    setExerciciosAlterados(
      true,
    )
  }

  function atualizarExercicio(
    chave: string,
    campo:
      | 'nome'
      | 'grupoMuscular'
      | 'series'
      | 'repeticoes'
      | 'carga'
      | 'descanso'
      | 'observacoes',
    valor:
      | string
      | number,
  ) {
    setFormulario(
      (
        atual,
      ) => ({
        ...atual,

        exercicios:
          atual.exercicios.map(
            (
              exercicio,
            ) =>
              exercicio.chave ===
              chave
                ? {
                    ...exercicio,
                    [campo]:
                      valor,
                  }
                : exercicio,
          ),
      }),
    )

    setExerciciosAlterados(
      true,
    )
  }

  function prepararExercicios():
    ExercicioTreinoDados[] {
    return formulario.exercicios.map(
      (
        exercicio,
      ) => {
        const carga =
          exercicio.carga.trim()
            ? Number(
                exercicio.carga,
              )
            : undefined

        const descanso =
          exercicio.descanso.trim()
            ? Number(
                exercicio.descanso,
              )
            : undefined

        return {
          nome:
            exercicio.nome.trim(),

          ...(exercicio.grupoMuscular?.trim()
            ? {
                grupoMuscular:
                  exercicio.grupoMuscular.trim(),
              }
            : {}),

          series:
            Number(
              exercicio.series,
            ),

          repeticoes:
            exercicio.repeticoes.trim(),

          ...(carga !==
          undefined
            ? {
                cargaKg:
                  carga,
              }
            : {}),

          ...(descanso !==
          undefined
            ? {
                descansoSegundos:
                  descanso,
              }
            : {}),

          ...(exercicio.observacoes?.trim()
            ? {
                observacoes:
                  exercicio.observacoes.trim(),
              }
            : {}),
        }
      },
    )
  }

  function salvar(
    event: FormEvent,
  ) {
    event.preventDefault()

    setErroFormulario(
      null,
    )

    if (
      formulario.diasSemana.length ===
      0
    ) {
      setErroFormulario(
        'Selecione pelo menos um dia da semana.',
      )

      return
    }

    if (
      formulario.exercicios.length ===
      0
    ) {
      setErroFormulario(
        'Adicione pelo menos um exercício.',
      )

      return
    }

    if (
      formulario.exercicios.some(
        (
          exercicio,
        ) =>
          !exercicio.nome.trim() ||
          !exercicio.repeticoes.trim() ||
          Number(
            exercicio.series,
          ) <
            1,
      )
    ) {
      setErroFormulario(
        'Preencha nome, séries e repetições de todos os exercícios.',
      )

      return
    }

    if (
      formulario.inicioEm &&
      formulario.fimEm &&
      formulario.fimEm <
        formulario.inicioEm
    ) {
      setErroFormulario(
        'A data final não pode ser anterior à inicial.',
      )

      return
    }

    const dadosBase = {
      nome:
        formulario.nome.trim(),

      ...(formulario.objetivo.trim()
        ? {
            objetivo:
              formulario.objetivo.trim(),
          }
        : {}),

      ...(formulario.descricao.trim()
        ? {
            descricao:
              formulario.descricao.trim(),
          }
        : {}),

      diasSemana:
        formulario.diasSemana,

      ...(formulario.inicioEm
        ? {
            inicioEm:
              formulario.inicioEm,
          }
        : {}),

      ...(formulario.fimEm
        ? {
            fimEm:
              formulario.fimEm,
          }
        : {}),
    }

    if (
      treinoEmEdicao
    ) {
      const dados:
        AtualizarTreinoDados = {
        ...dadosBase,

        ...(exerciciosAlterados
          ? {
              exercicios:
                prepararExercicios(),
            }
          : {}),
      }

      salvarMutation.mutate({
        treinoId:
          treinoEmEdicao.id,

        dados,
      })

      return
    }

    const dados:
      CriarTreinoDados = {
      alunoId:
        formulario.alunoId,

      ...dadosBase,

      exercicios:
        prepararExercicios(),
    }

    salvarMutation.mutate({
      dados,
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
            Gestão de treinos
          </span>

          <h1>
            Fichas de treino
          </h1>

          <p>
            Monte, organize e
            acompanhe as fichas dos
            alunos.
          </p>
        </div>

        <button
          type="button"
          className={
            styles.primaryButton
          }
          onClick={
            abrirNovoTreino
          }
        >
          <Plus
            size={18}
          />

          Novo treino
        </button>
      </header>

      <section
        className={
          styles.summaryGrid
        }
      >
        <article>
          <Dumbbell
            size={22}
          />

          <div>
            <span>
              Treinos encontrados
            </span>

            <strong>
              {consultaTreinos.data
                ?.paginacao
                .total ??
                0}
            </strong>
          </div>
        </article>

        <article>
          <UserRound
            size={22}
          />

          <div>
            <span>
              Ativos nesta página
            </span>

            <strong>
              {
                treinos.filter(
                  (
                    treino,
                  ) =>
                    treino.status ===
                    'ATIVO',
                ).length
              }
            </strong>
          </div>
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
              pesquisar
            }
          >
            <Search
              size={17}
            />

            <input
              value={
                buscaDigitada
              }
              placeholder="Buscar por treino, objetivo ou aluno"
              onChange={(
                event,
              ) =>
                setBuscaDigitada(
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
              status
            }
            onChange={(
              event,
            ) => {
              setPagina(
                1,
              )

              setStatus(
                event.target
                  .value as
                  | StatusTreino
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
        </div>

        {consultaTreinos.isError ? (
          <div
            className={
              styles.state
            }
          >
            <AlertCircle
              size={28}
            />

            <strong>
              Não foi possível
              carregar os treinos
            </strong>

            <span>
              {obterMensagemErro(
                consultaTreinos.error,
              )}
            </span>
          </div>
        ) : consultaTreinos.isLoading ? (
          <div
            className={
              styles.state
            }
          >
            <RefreshCw
              size={25}
              className={
                styles.spinning
              }
            />

            <strong>
              Carregando treinos
            </strong>
          </div>
        ) : treinos.length ===
          0 ? (
          <div
            className={
              styles.state
            }
          >
            <Dumbbell
              size={30}
            />

            <strong>
              Nenhum treino
              encontrado
            </strong>

            <span>
              Crie uma ficha para
              começar.
            </span>
          </div>
        ) : (
          <div
            className={
              styles.cards
            }
          >
            {treinos.map(
              (
                treino,
              ) => (
                <article
                  key={
                    treino.id
                  }
                  className={
                    styles.card
                  }
                >
                  <header
                    className={
                      styles.cardHeader
                    }
                  >
                    <span
                      className={`${styles.statusBadge} ${
                        treino.status ===
                        'ATIVO'
                          ? styles.active
                          : styles.inactive
                      }`}
                    >
                      {treino.status ===
                      'ATIVO'
                        ? 'Ativo'
                        : 'Inativo'}
                    </span>

                    <div
                      className={
                        styles.cardActions
                      }
                    >
                      <button
                        type="button"
                        onClick={() =>
                          abrirEdicao(
                            treino,
                          )
                        }
                      >
                        <Edit3
                          size={16}
                        />
                      </button>

                      <button
                        type="button"
                        disabled={
                          statusMutation.isPending
                        }
                        onClick={() =>
                          statusMutation.mutate({
                            treinoId:
                              treino.id,

                            status:
                              treino.status ===
                              'ATIVO'
                                ? 'INATIVO'
                                : 'ATIVO',
                          })
                        }
                      >
                        {treino.status ===
                        'ATIVO' ? (
                          <ToggleRight
                            size={20}
                          />
                        ) : (
                          <ToggleLeft
                            size={20}
                          />
                        )}
                      </button>
                    </div>
                  </header>

                  <div
                    className={
                      styles.student
                    }
                  >
                    <div
                      className={
                        styles.avatar
                      }
                    >
                      {treino.aluno.membro.usuario.nome
                        .charAt(
                          0,
                        )
                        .toUpperCase()}
                    </div>

                    <div>
                      <strong>
                        {
                          treino
                            .aluno
                            .membro
                            .usuario
                            .nome
                        }
                      </strong>

                      <span>
                        Matrícula{' '}
                        {
                          treino
                            .aluno
                            .matricula
                        }
                      </span>
                    </div>
                  </div>

                  <h2>
                    {
                      treino.nome
                    }
                  </h2>

                  <p>
                    {treino.objetivo ||
                      'Sem objetivo informado.'}
                  </p>

                  <div
                    className={
                      styles.days
                    }
                  >
                    {treino.diasSemana.map(
                      (
                        dia,
                      ) => (
                        <span
                          key={
                            dia
                          }
                        >
                          {
                            dias.find(
                              (
                                item,
                              ) =>
                                item.valor ===
                                dia,
                            )?.rotulo
                          }
                        </span>
                      ),
                    )}
                  </div>

                  <div
                    className={
                      styles.cardStats
                    }
                  >
                    <div>
                      <span>
                        Exercícios
                      </span>

                      <strong>
                        {
                          treino
                            .exercicios
                            .length
                        }
                      </strong>
                    </div>

                    <div>
                      <span>
                        Início
                      </span>

                      <strong>
                        {formatarData(
                          treino.inicioEm,
                        )}
                      </strong>
                    </div>
                  </div>
                </article>
              ),
            )}
          </div>
        )}

        <footer
          className={
            styles.pagination
          }
        >
          <span>
            Página {pagina} de{' '}
            {consultaTreinos.data
              ?.paginacao
              .totalPaginas ||
              1}
          </span>

          <div>
            <button
              type="button"
              disabled={
                pagina <=
                1
              }
              onClick={() =>
                setPagina(
                  (
                    atual,
                  ) =>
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
                pagina >=
                (consultaTreinos.data
                  ?.paginacao
                  .totalPaginas ||
                  1)
              }
              onClick={() =>
                setPagina(
                  (
                    atual,
                  ) =>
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
        </footer>
      </section>

      {modalAberto && (
        <div
          className={
            styles.backdrop
          }
        >
          <section
            className={
              styles.modal
            }
          >
            <header
              className={
                styles.modalHeader
              }
            >
              <div>
                <span>
                  TREINO
                </span>

                <h2>
                  {treinoEmEdicao
                    ? 'Editar ficha'
                    : 'Nova ficha'}
                </h2>
              </div>

              <button
                type="button"
                onClick={
                  fecharModal
                }
              >
                <X
                  size={20}
                />
              </button>
            </header>

            <form
              onSubmit={
                salvar
              }
            >
              {!treinoEmEdicao && (
                <label>
                  <span>
                    Aluno
                  </span>

                  <select
                    required
                    value={
                      formulario.alunoId
                    }
                    onChange={(
                      event,
                    ) =>
                      setFormulario(
                        (
                          atual,
                        ) => ({
                          ...atual,

                          alunoId:
                            event
                              .target
                              .value,
                        }),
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
              )}

              <div
                className={
                  styles.formGrid
                }
              >
                <label>
                  <span>
                    Nome do treino
                  </span>

                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={
                      formulario.nome
                    }
                    placeholder="Ex.: Treino A — Peito"
                    onChange={(
                      event,
                    ) =>
                      setFormulario(
                        (
                          atual,
                        ) => ({
                          ...atual,

                          nome:
                            event
                              .target
                              .value,
                        }),
                      )
                    }
                  />
                </label>

                <label>
                  <span>
                    Objetivo
                  </span>

                  <input
                    maxLength={200}
                    value={
                      formulario.objetivo
                    }
                    placeholder="Ex.: Hipertrofia"
                    onChange={(
                      event,
                    ) =>
                      setFormulario(
                        (
                          atual,
                        ) => ({
                          ...atual,

                          objetivo:
                            event
                              .target
                              .value,
                        }),
                      )
                    }
                  />
                </label>
              </div>

              <label>
                <span>
                  Descrição
                </span>

                <textarea
                  rows={3}
                  maxLength={2000}
                  value={
                    formulario.descricao
                  }
                  onChange={(
                    event,
                  ) =>
                    setFormulario(
                      (
                        atual,
                      ) => ({
                        ...atual,

                        descricao:
                          event
                            .target
                            .value,
                      }),
                    )
                  }
                />
              </label>

              <div
                className={
                  styles.daySection
                }
              >
                <span>
                  Dias da semana
                </span>

                <div
                  className={
                    styles.daySelector
                  }
                >
                  {dias.map(
                    (
                      dia,
                    ) => (
                      <button
                        key={
                          dia.valor
                        }
                        type="button"
                        className={
                          formulario.diasSemana.includes(
                            dia.valor,
                          )
                            ? styles.daySelected
                            : ''
                        }
                        onClick={() =>
                          alternarDia(
                            dia.valor,
                          )
                        }
                      >
                        {
                          dia.rotulo
                        }
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div
                className={
                  styles.formGrid
                }
              >
                <label>
                  <span>
                    Início
                  </span>

                  <input
                    type="date"
                    value={
                      formulario.inicioEm
                    }
                    onChange={(
                      event,
                    ) =>
                      setFormulario(
                        (
                          atual,
                        ) => ({
                          ...atual,

                          inicioEm:
                            event
                              .target
                              .value,
                        }),
                      )
                    }
                  />
                </label>

                <label>
                  <span>
                    Fim
                  </span>

                  <input
                    type="date"
                    value={
                      formulario.fimEm
                    }
                    onChange={(
                      event,
                    ) =>
                      setFormulario(
                        (
                          atual,
                        ) => ({
                          ...atual,

                          fimEm:
                            event
                              .target
                              .value,
                        }),
                      )
                    }
                  />
                </label>
              </div>

              <section
                className={
                  styles.exercises
                }
              >
                <header>
                  <div>
                    <span>
                      EXERCÍCIOS
                    </span>

                    <strong>
                      {
                        formulario
                          .exercicios
                          .length
                      }{' '}
                      cadastrados
                    </strong>
                  </div>

                  <button
                    type="button"
                    onClick={
                      adicionarExercicio
                    }
                  >
                    <Plus
                      size={16}
                    />

                    Adicionar
                  </button>
                </header>

                <div
                  className={
                    styles.exerciseList
                  }
                >
                  {formulario.exercicios.map(
                    (
                      exercicio,
                      indice,
                    ) => (
                      <article
                        key={
                          exercicio.chave
                        }
                        className={
                          styles.exercise
                        }
                      >
                        <header>
                          <strong>
                            Exercício{' '}
                            {indice +
                              1}
                          </strong>

                          {formulario
                            .exercicios
                            .length >
                            1 && (
                            <button
                              type="button"
                              onClick={() =>
                                removerExercicio(
                                  exercicio.chave,
                                )
                              }
                            >
                              <Trash2
                                size={15}
                              />
                            </button>
                          )}
                        </header>

                        <div
                          className={
                            styles.exerciseGrid
                          }
                        >
                          <label
                            className={
                              styles.exerciseName
                            }
                          >
                            <span>
                              Nome
                            </span>

                            <input
                              required
                              value={
                                exercicio.nome
                              }
                              placeholder="Supino reto"
                              onChange={(
                                event,
                              ) =>
                                atualizarExercicio(
                                  exercicio.chave,
                                  'nome',
                                  event
                                    .target
                                    .value,
                                )
                              }
                            />
                          </label>

                          <label>
                            <span>
                              Grupo muscular
                            </span>

                            <input
                              value={
                                exercicio.grupoMuscular
                              }
                              placeholder="Peitoral"
                              onChange={(
                                event,
                              ) =>
                                atualizarExercicio(
                                  exercicio.chave,
                                  'grupoMuscular',
                                  event
                                    .target
                                    .value,
                                )
                              }
                            />
                          </label>

                          <label>
                            <span>
                              Séries
                            </span>

                            <input
                              required
                              type="number"
                              min="1"
                              max="20"
                              value={
                                exercicio.series
                              }
                              onChange={(
                                event,
                              ) =>
                                atualizarExercicio(
                                  exercicio.chave,
                                  'series',
                                  Number(
                                    event
                                      .target
                                      .value,
                                  ),
                                )
                              }
                            />
                          </label>

                          <label>
                            <span>
                              Repetições
                            </span>

                            <input
                              required
                              value={
                                exercicio.repeticoes
                              }
                              placeholder="8-12"
                              onChange={(
                                event,
                              ) =>
                                atualizarExercicio(
                                  exercicio.chave,
                                  'repeticoes',
                                  event
                                    .target
                                    .value,
                                )
                              }
                            />
                          </label>

                          <label>
                            <span>
                              Carga (kg)
                            </span>

                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={
                                exercicio.carga
                              }
                              onChange={(
                                event,
                              ) =>
                                atualizarExercicio(
                                  exercicio.chave,
                                  'carga',
                                  event
                                    .target
                                    .value,
                                )
                              }
                            />
                          </label>

                          <label>
                            <span>
                              Descanso (s)
                            </span>

                            <input
                              type="number"
                              min="0"
                              max="3600"
                              value={
                                exercicio.descanso
                              }
                              onChange={(
                                event,
                              ) =>
                                atualizarExercicio(
                                  exercicio.chave,
                                  'descanso',
                                  event
                                    .target
                                    .value,
                                )
                              }
                            />
                          </label>
                        </div>

                        <label>
                          <span>
                            Observações
                          </span>

                          <input
                            value={
                              exercicio.observacoes
                            }
                            placeholder="Opcional"
                            onChange={(
                              event,
                            ) =>
                              atualizarExercicio(
                                exercicio.chave,
                                'observacoes',
                                event
                                  .target
                                  .value,
                              )
                            }
                          />
                        </label>
                      </article>
                    ),
                  )}
                </div>
              </section>

              {(erroFormulario ||
                salvarMutation.isError) && (
                <div
                  className={
                    styles.formError
                  }
                >
                  <AlertCircle
                    size={17}
                  />

                  <span>
                    {erroFormulario ??
                      obterMensagemErro(
                        salvarMutation.error,
                      )}
                  </span>
                </div>
              )}

              <footer
                className={
                  styles.modalFooter
                }
              >
                <button
                  type="button"
                  className={
                    styles.secondaryButton
                  }
                  onClick={
                    fecharModal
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
                    salvarMutation.isPending
                  }
                >
                  {salvarMutation.isPending
                    ? 'Salvando...'
                    : treinoEmEdicao
                      ? 'Salvar alterações'
                      : 'Criar treino'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
