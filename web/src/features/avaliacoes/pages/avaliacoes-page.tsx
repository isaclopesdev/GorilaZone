import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  Activity,
  AlertCircle,
  Edit3,
  Percent,
  Plus,
  RefreshCw,
  Ruler,
  Search,
  Weight,
  X,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import { ApiError } from '@/core/http/api-error'
import { listarAlunos } from '@/features/alunos/services/alunos.service'

import {
  atualizarAvaliacao,
  criarAvaliacao,
  listarAvaliacoes,
} from '../services/avaliacoes.service'

import type {
  AvaliacaoFisica,
  DadosAvaliacao,
} from '../types/avaliacao.types'

import styles from './avaliacoes-page.module.css'

const limite = 10

type Formulario = {
  alunoId: string
  avaliadoEm: string
  pesoKg: string
  alturaCm: string
  gorduraPercentual: string
  massaMuscularKg: string
  cinturaCm: string
  quadrilCm: string
  peitoralCm: string
  bracoDireitoCm: string
  bracoEsquerdoCm: string
  coxaDireitaCm: string
  coxaEsquerdaCm: string
  panturrilhaDireitaCm: string
  panturrilhaEsquerdaCm: string
  observacoes: string
}

function formularioInicial(): Formulario {
  return {
    alunoId: '',
    avaliadoEm: new Date()
      .toISOString()
      .slice(0, 10),
    pesoKg: '',
    alturaCm: '',
    gorduraPercentual: '',
    massaMuscularKg: '',
    cinturaCm: '',
    quadrilCm: '',
    peitoralCm: '',
    bracoDireitoCm: '',
    bracoEsquerdoCm: '',
    coxaDireitaCm: '',
    coxaEsquerdaCm: '',
    panturrilhaDireitaCm: '',
    panturrilhaEsquerdaCm: '',
    observacoes: '',
  }
}

function numeroOpcional(
  valor: string,
): number | undefined {
  if (!valor.trim()) {
    return undefined
  }

  const numero =
    Number(
      valor.replace(
        ',',
        '.',
      ),
    )

  return Number.isFinite(
    numero,
  )
    ? numero
    : undefined
}

function mensagemErro(
  erro: unknown,
): string {
  if (
    erro instanceof ApiError
  ) {
    return erro.message
  }

  return 'Não foi possível concluir a operação.'
}

function dataFormatada(
  valor: string,
): string {
  return new Intl.DateTimeFormat(
    'pt-BR',
    {
      timeZone: 'UTC',
    },
  ).format(
    new Date(valor),
  )
}

export function AvaliacoesPage() {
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
    modalAberto,
    setModalAberto,
  ] =
    useState(false)

  const [
    avaliacaoEdicao,
    setAvaliacaoEdicao,
  ] =
    useState<AvaliacaoFisica | null>(
      null,
    )

  const [
    formulario,
    setFormulario,
  ] =
    useState<Formulario>(
      formularioInicial,
    )

  const consulta =
    useQuery({
      queryKey: [
        'avaliacoes',
        {
          pagina,
          busca,
        },
      ],

      queryFn: () =>
        listarAvaliacoes({
          pagina,
          limite,
          busca:
            busca ||
            undefined,
        }),

      placeholderData:
        keepPreviousData,
    })

  const consultaAlunos =
    useQuery({
      queryKey: [
        'alunos',
        'opcoes-avaliacao',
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
          avaliacaoId,
          dados,
        }: {
          avaliacaoId?: string
          dados: DadosAvaliacao
        }) => {
          if (
            avaliacaoId
          ) {
            return atualizarAvaliacao(
              avaliacaoId,
              dados,
            )
          }

          return criarAvaliacao({
            ...dados,
            alunoId:
              formulario.alunoId,
          })
        },

      onSuccess:
        async () => {
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: [
                'avaliacoes',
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

  const avaliacoes =
    consulta.data
      ?.avaliacoes ??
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

  function novaAvaliacao() {
    salvarMutation.reset()

    setAvaliacaoEdicao(
      null,
    )

    setFormulario(
      formularioInicial(),
    )

    setModalAberto(
      true,
    )
  }

  function editar(
    avaliacao: AvaliacaoFisica,
  ) {
    salvarMutation.reset()

    setAvaliacaoEdicao(
      avaliacao,
    )

    setFormulario({
      alunoId:
        avaliacao.aluno.id,

      avaliadoEm:
        avaliacao.avaliadoEm.slice(
          0,
          10,
        ),

      pesoKg:
        avaliacao.pesoKg !==
        null
          ? String(
              avaliacao.pesoKg,
            )
          : '',

      alturaCm:
        avaliacao.alturaCm !==
        null
          ? String(
              avaliacao.alturaCm,
            )
          : '',

      gorduraPercentual:
        avaliacao.gorduraPercentual !==
        null
          ? String(
              avaliacao.gorduraPercentual,
            )
          : '',

      massaMuscularKg:
        avaliacao.massaMuscularKg !==
        null
          ? String(
              avaliacao.massaMuscularKg,
            )
          : '',

      cinturaCm:
        avaliacao.cinturaCm !==
        null
          ? String(
              avaliacao.cinturaCm,
            )
          : '',

      quadrilCm:
        avaliacao.quadrilCm !==
        null
          ? String(
              avaliacao.quadrilCm,
            )
          : '',

      peitoralCm:
        avaliacao.peitoralCm !==
        null
          ? String(
              avaliacao.peitoralCm,
            )
          : '',

      bracoDireitoCm:
        avaliacao.bracoDireitoCm !==
        null
          ? String(
              avaliacao.bracoDireitoCm,
            )
          : '',

      bracoEsquerdoCm:
        avaliacao.bracoEsquerdoCm !==
        null
          ? String(
              avaliacao.bracoEsquerdoCm,
            )
          : '',

      coxaDireitaCm:
        avaliacao.coxaDireitaCm !==
        null
          ? String(
              avaliacao.coxaDireitaCm,
            )
          : '',

      coxaEsquerdaCm:
        avaliacao.coxaEsquerdaCm !==
        null
          ? String(
              avaliacao.coxaEsquerdaCm,
            )
          : '',

      panturrilhaDireitaCm:
        avaliacao.panturrilhaDireitaCm !==
        null
          ? String(
              avaliacao.panturrilhaDireitaCm,
            )
          : '',

      panturrilhaEsquerdaCm:
        avaliacao.panturrilhaEsquerdaCm !==
        null
          ? String(
              avaliacao.panturrilhaEsquerdaCm,
            )
          : '',

      observacoes:
        avaliacao.observacoes ??
        '',
    })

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

    setAvaliacaoEdicao(
      null,
    )
  }

  function salvar(
    event: FormEvent,
  ) {
    event.preventDefault()

    const dados: DadosAvaliacao = {
      avaliadoEm:
        formulario.avaliadoEm,

      pesoKg:
        numeroOpcional(
          formulario.pesoKg,
        ),

      alturaCm:
        numeroOpcional(
          formulario.alturaCm,
        ),

      gorduraPercentual:
        numeroOpcional(
          formulario.gorduraPercentual,
        ),

      massaMuscularKg:
        numeroOpcional(
          formulario.massaMuscularKg,
        ),

      cinturaCm:
        numeroOpcional(
          formulario.cinturaCm,
        ),

      quadrilCm:
        numeroOpcional(
          formulario.quadrilCm,
        ),

      peitoralCm:
        numeroOpcional(
          formulario.peitoralCm,
        ),

      bracoDireitoCm:
        numeroOpcional(
          formulario.bracoDireitoCm,
        ),

      bracoEsquerdoCm:
        numeroOpcional(
          formulario.bracoEsquerdoCm,
        ),

      coxaDireitaCm:
        numeroOpcional(
          formulario.coxaDireitaCm,
        ),

      coxaEsquerdaCm:
        numeroOpcional(
          formulario.coxaEsquerdaCm,
        ),

      panturrilhaDireitaCm:
        numeroOpcional(
          formulario.panturrilhaDireitaCm,
        ),

      panturrilhaEsquerdaCm:
        numeroOpcional(
          formulario.panturrilhaEsquerdaCm,
        ),

      ...(formulario.observacoes.trim()
        ? {
            observacoes:
              formulario.observacoes.trim(),
          }
        : {}),
    }

    salvarMutation.mutate({
      avaliacaoId:
        avaliacaoEdicao?.id,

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
            Evolução corporal
          </span>

          <h1>
            Avaliações físicas
          </h1>

          <p>
            Registre medidas,
            composição corporal e
            acompanhe a evolução dos
            alunos.
          </p>
        </div>

        <button
          type="button"
          className={
            styles.primaryButton
          }
          onClick={
            novaAvaliacao
          }
        >
          <Plus
            size={18}
          />

          Nova avaliação
        </button>
      </header>

      <section
        className={
          styles.summary
        }
      >
        <article>
          <Activity
            size={21}
          />

          <div>
            <span>
              Avaliações encontradas
            </span>

            <strong>
              {consulta.data
                ?.paginacao
                .total ??
                0}
            </strong>
          </div>
        </article>
      </section>

      <section
        className={
          styles.panel
        }
      >
        <form
          className={
            styles.search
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
            placeholder="Buscar aluno, e-mail ou matrícula"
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

        {consulta.isError ? (
          <div
            className={
              styles.state
            }
          >
            <AlertCircle
              size={28}
            />

            <strong>
              Erro ao carregar
              avaliações
            </strong>

            <span>
              {mensagemErro(
                consulta.error,
              )}
            </span>
          </div>
        ) : consulta.isLoading ? (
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
              Carregando avaliações
            </strong>
          </div>
        ) : avaliacoes.length ===
          0 ? (
          <div
            className={
              styles.state
            }
          >
            <Activity
              size={30}
            />

            <strong>
              Nenhuma avaliação
              cadastrada
            </strong>
          </div>
        ) : (
          <div
            className={
              styles.cards
            }
          >
            {avaliacoes.map(
              (
                avaliacao,
              ) => (
                <article
                  key={
                    avaliacao.id
                  }
                  className={
                    styles.card
                  }
                >
                  <header>
                    <div>
                      <strong>
                        {
                          avaliacao
                            .aluno
                            .membro
                            .usuario
                            .nome
                        }
                      </strong>

                      <span>
                        {
                          avaliacao
                            .aluno
                            .matricula
                        }
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        editar(
                          avaliacao,
                        )
                      }
                    >
                      <Edit3
                        size={16}
                      />
                    </button>
                  </header>

                  <div
                    className={
                      styles.metrics
                    }
                  >
                    <div>
                      <Weight
                        size={17}
                      />

                      <span>
                        Peso
                      </span>

                      <strong>
                        {avaliacao.pesoKg ??
                          '—'}
                        {avaliacao.pesoKg !==
                          null &&
                          ' kg'}
                      </strong>
                    </div>

                    <div>
                      <Ruler
                        size={17}
                      />

                      <span>
                        Altura
                      </span>

                      <strong>
                        {avaliacao.alturaCm ??
                          '—'}
                        {avaliacao.alturaCm !==
                          null &&
                          ' cm'}
                      </strong>
                    </div>

                    <div>
                      <Activity
                        size={17}
                      />

                      <span>
                        IMC
                      </span>

                      <strong>
                        {avaliacao.imc ??
                          '—'}
                      </strong>
                    </div>

                    <div>
                      <Percent
                        size={17}
                      />

                      <span>
                        Gordura
                      </span>

                      <strong>
                        {avaliacao.gorduraPercentual ??
                          '—'}
                        {avaliacao.gorduraPercentual !==
                          null &&
                          '%'}
                      </strong>
                    </div>
                  </div>

                  <footer>
                    <span>
                      Avaliada em
                    </span>

                    <strong>
                      {dataFormatada(
                        avaliacao.avaliadoEm,
                      )}
                    </strong>
                  </footer>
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
            Anterior
          </button>

          <span>
            Página {pagina} de{' '}
            {consulta.data
              ?.paginacao
              .totalPaginas ||
              1}
          </span>

          <button
            type="button"
            disabled={
              pagina >=
              (consulta.data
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
            Próxima
          </button>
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
            <header>
              <div>
                <span>
                  AVALIAÇÃO FÍSICA
                </span>

                <h2>
                  {avaliacaoEdicao
                    ? 'Editar avaliação'
                    : 'Nova avaliação'}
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
              {!avaliacaoEdicao && (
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

              <label>
                <span>
                  Data da avaliação
                </span>

                <input
                  type="date"
                  required
                  value={
                    formulario.avaliadoEm
                  }
                  onChange={(
                    event,
                  ) =>
                    setFormulario(
                      (
                        atual,
                      ) => ({
                        ...atual,
                        avaliadoEm:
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
                  styles.formGrid
                }
              >
                {[
                  [
                    'pesoKg',
                    'Peso (kg)',
                  ],
                  [
                    'alturaCm',
                    'Altura (cm)',
                  ],
                  [
                    'gorduraPercentual',
                    'Gordura (%)',
                  ],
                  [
                    'massaMuscularKg',
                    'Massa muscular (kg)',
                  ],
                  [
                    'cinturaCm',
                    'Cintura (cm)',
                  ],
                  [
                    'quadrilCm',
                    'Quadril (cm)',
                  ],
                  [
                    'peitoralCm',
                    'Peitoral (cm)',
                  ],
                  [
                    'bracoDireitoCm',
                    'Braço direito (cm)',
                  ],
                  [
                    'bracoEsquerdoCm',
                    'Braço esquerdo (cm)',
                  ],
                  [
                    'coxaDireitaCm',
                    'Coxa direita (cm)',
                  ],
                  [
                    'coxaEsquerdaCm',
                    'Coxa esquerda (cm)',
                  ],
                  [
                    'panturrilhaDireitaCm',
                    'Panturrilha direita (cm)',
                  ],
                  [
                    'panturrilhaEsquerdaCm',
                    'Panturrilha esquerda (cm)',
                  ],
                ].map(
                  ([
                    campo,
                    rotulo,
                  ]) => (
                    <label
                      key={
                        campo
                      }
                    >
                      <span>
                        {rotulo}
                      </span>

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={
                          formulario[
                            campo as keyof Formulario
                          ]
                        }
                        onChange={(
                          event,
                        ) =>
                          setFormulario(
                            (
                              atual,
                            ) => ({
                              ...atual,

                              [campo]:
                                event
                                  .target
                                  .value,
                            }),
                          )
                        }
                      />
                    </label>
                  ),
                )}
              </div>

              <label>
                <span>
                  Observações
                </span>

                <textarea
                  rows={4}
                  maxLength={3000}
                  value={
                    formulario.observacoes
                  }
                  onChange={(
                    event,
                  ) =>
                    setFormulario(
                      (
                        atual,
                      ) => ({
                        ...atual,

                        observacoes:
                          event
                            .target
                            .value,
                      }),
                    )
                  }
                />
              </label>

              {salvarMutation.isError && (
                <div
                  className={
                    styles.error
                  }
                >
                  <AlertCircle
                    size={17}
                  />

                  {mensagemErro(
                    salvarMutation.error,
                  )}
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
                    : 'Salvar avaliação'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}