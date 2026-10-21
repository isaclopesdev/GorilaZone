import {
  AlertCircle,
  CalendarCheck,
  CircleDollarSign,
  ClipboardCheck,
  CreditCard,
  Dumbbell,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  UsersRound,
} from 'lucide-react'
import {
  useQuery,
} from '@tanstack/react-query'

import { ApiError } from '@/core/http/api-error'
import { useAuth } from '@/features/auth/context/auth.context'

import {
  buscarResumoDashboard,
} from '../services/dashboard.service'
import type {
  NivelRisco,
} from '../types/dashboard.types'

import styles from './dashboard-page.module.css'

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

function formatarDataHora(
  data: string | null,
): string {
  if (!data) {
    return 'Nunca frequentou'
  }

  return new Intl.DateTimeFormat(
    'pt-BR',
    {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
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

  return 'Não foi possível carregar o dashboard.'
}

const rotuloNivelRisco: Record<
  NivelRisco,
  string
> = {
  BAIXO: 'Baixo',
  MEDIO: 'Médio',
  ALTO: 'Alto',
}

export function DashboardPage() {
  const { sessao } =
    useAuth()

  const consultaDashboard =
    useQuery({
      queryKey: [
        'dashboard',
        'resumo',
      ],

      queryFn:
        buscarResumoDashboard,

      refetchInterval:
        60_000,
    })

  if (!sessao) {
    return null
  }

  const resumo =
    consultaDashboard.data
      ?.resumo

  const primeiroNome =
    sessao.usuario.nome
      .trim()
      .split(/\s+/)[0] ||
    'Usuário'

  const dataAtualFormatada =
    new Intl.DateTimeFormat(
      'pt-BR',
      {
        weekday:
          'long',

        day:
          '2-digit',

        month:
          'long',
      },
    ).format(
      new Date(),
    )

  const indicadores =
    [
      {
        titulo:
          'Alunos ativos',

        valor:
          resumo
            ?.indicadores
            .alunosAtivos ??
          0,

        descricao:
          'Alunos atualmente ativos na academia.',

        icone:
          UsersRound,
      },

      {
        titulo:
          'Presenças hoje',

        valor:
          resumo
            ?.indicadores
            .presencasHoje ??
          0,

        descricao:
          'Entradas registradas no dia de hoje.',

        icone:
          CalendarCheck,
      },

      {
        titulo:
          'Mensalidades pendentes',

        valor:
          resumo
            ?.indicadores
            .mensalidadesPendentes ??
          0,

        descricao:
          'Matrículas com cobrança pendente.',

        icone:
          CreditCard,
      },

      {
        titulo:
          'Alunos em atenção',

        valor:
          resumo
            ?.indicadores
            .alunosEmAtencao ??
          0,

        descricao:
          'Alunos classificados com risco médio ou alto.',

        icone:
          ShieldAlert,
      },
    ]

  if (
    consultaDashboard.isLoading
  ) {
    return (
      <div
        className={
          styles.statePage
        }
      >
        <div
          className={
            styles.stateCard
          }
        >
          <div
            className={
              styles.spinner
            }
          />

          <strong>
            Carregando dashboard
          </strong>

          <span>
            Buscando os indicadores
            da academia.
          </span>
        </div>
      </div>
    )
  }

  if (
    consultaDashboard.isError
  ) {
    return (
      <div
        className={
          styles.statePage
        }
      >
        <div
          className={
            styles.stateCard
          }
        >
          <AlertCircle
            size={30}
          />

          <strong>
            Não foi possível carregar
            o dashboard
          </strong>

          <span>
            {obterMensagemErro(
              consultaDashboard.error,
            )}
          </span>

          <button
            type="button"
            onClick={() =>
              void consultaDashboard.refetch()
            }
          >
            <RefreshCw
              size={17}
            />

            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  if (!resumo) {
    return null
  }

  return (
    <div
      className={
        styles.page
      }
    >
      <section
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
            Visão geral da operação
          </span>

          <h1>
            Olá, {primeiroNome}
          </h1>

          <p>
            Acompanhe os principais
            indicadores de{' '}
            {resumo.academia.nome}.
          </p>
        </div>

        <div
          className={
            styles.headingActions
          }
        >
          <div
            className={
              styles.currentDate
            }
          >
            <CalendarCheck
              size={18}
            />

            <span>
              {dataAtualFormatada}
            </span>
          </div>

          <button
            type="button"
            className={
              styles.refreshButton
            }
            disabled={
              consultaDashboard
                .isFetching
            }
            onClick={() =>
              void consultaDashboard.refetch()
            }
          >
            <RefreshCw
              size={17}
              className={
                consultaDashboard
                  .isFetching
                  ? styles.spinning
                  : undefined
              }
            />

            Atualizar
          </button>
        </div>
      </section>

      <section
        className={
          styles.metricsGrid
        }
        aria-label="Indicadores da academia"
      >
        {indicadores.map(
          (
            indicador,
          ) => {
            const Icone =
              indicador.icone

            return (
              <article
                key={
                  indicador.titulo
                }
                className={
                  styles.metricCard
                }
              >
                <div
                  className={
                    styles.metricHeader
                  }
                >
                  <div
                    className={
                      styles.metricIcon
                    }
                  >
                    <Icone
                      size={21}
                    />
                  </div>

                  <span>
                    Tempo real
                  </span>
                </div>

                <strong>
                  {indicador.valor}
                </strong>

                <h2>
                  {
                    indicador.titulo
                  }
                </h2>

                <p>
                  {
                    indicador.descricao
                  }
                </p>
              </article>
            )
          },
        )}
      </section>

      <section
        className={
          styles.mainGrid
        }
      >
        <article
          className={
            styles.revenueCard
          }
        >
          <div
            className={
              styles.revenueIcon
            }
          >
            <CircleDollarSign
              size={26}
            />
          </div>

          <div>
            <span>
              Receita confirmada
              neste mês
            </span>

            <strong>
              {formatarMoeda(
                resumo.financeiro
                  .receitaMesCentavos,
              )}
            </strong>

            <small>
              Pagamentos confirmados
              registrados no sistema.
            </small>
          </div>

          <TrendingUp
            className={
              styles.revenueDecoration
            }
            size={72}
          />
        </article>

        <article
          className={
            styles.riskSummaryCard
          }
        >
          <div>
            <span>
              Risco de abandono
            </span>

            <strong>
              {
                resumo
                  .riscoAbandono
                  .totalEmAtencao
              }
            </strong>

            <small>
              alunos precisam de
              atenção
            </small>
          </div>

          <div
            className={
              styles.riskCounters
            }
          >
            <div>
              <span>
                Alto
              </span>

              <strong>
                {
                  resumo
                    .riscoAbandono
                    .alto
                }
              </strong>
            </div>

            <div>
              <span>
                Médio
              </span>

              <strong>
                {
                  resumo
                    .riscoAbandono
                    .medio
                }
              </strong>
            </div>
          </div>
        </article>
      </section>

      <section
        className={
          styles.operationGrid
        }
        aria-label="Indicadores operacionais"
      >
        <article>
          <div>
            <ClipboardCheck
              size={19}
            />
          </div>

          <span>
            Matrículas ativas
          </span>

          <strong>
            {
              resumo.operacao
                .matriculasAtivas
            }
          </strong>
        </article>

        <article>
          <div>
            <CreditCard
              size={19}
            />
          </div>

          <span>
            Planos ativos
          </span>

          <strong>
            {
              resumo.operacao
                .planosAtivos
            }
          </strong>
        </article>

        <article>
          <div>
            <Dumbbell
              size={19}
            />
          </div>

          <span>
            Treinos concluídos
          </span>

          <strong>
            {
              resumo.operacao
                .treinosConcluidosMes
            }
          </strong>
        </article>

        <article>
          <div>
            <TrendingUp
              size={19}
            />
          </div>

          <span>
            Avaliações no mês
          </span>

          <strong>
            {
              resumo.operacao
                .avaliacoesMes
            }
          </strong>
        </article>
      </section>

      <section
        className={
          styles.dashboardGrid
        }
      >
        <article
          className={
            styles.panel
          }
        >
          <header
            className={
              styles.panelHeader
            }
          >
            <div>
              <span>
                RETENÇÃO
              </span>

              <h2>
                Alunos que precisam
                de atenção
              </h2>
            </div>

            <ShieldAlert
              size={23}
            />
          </header>

          {resumo
            .riscoAbandono
            .maioresRiscos
            .length === 0 ? (
            <div
              className={
                styles.emptyState
              }
            >
              <ShieldAlert
                size={28}
              />

              <strong>
                Nenhum aluno em
                atenção
              </strong>

              <span>
                Nenhum risco médio
                ou alto foi
                identificado agora.
              </span>
            </div>
          ) : (
            <div
              className={
                styles.riskList
              }
            >
              {resumo
                .riscoAbandono
                .maioresRiscos
                .map(
                  (item) => (
                    <div
                      key={
                        item.aluno.id
                      }
                      className={
                        styles.riskItem
                      }
                    >
                      <div
                        className={
                          styles.studentInfo
                        }
                      >
                        <div
                          className={
                            styles.studentAvatar
                          }
                        >
                          {item.aluno.nome
                            .trim()
                            .charAt(
                              0,
                            )
                            .toUpperCase()}
                        </div>

                        <div>
                          <strong>
                            {
                              item
                                .aluno
                                .nome
                            }
                          </strong>

                          <span>
                            Matrícula{' '}
                            {
                              item
                                .aluno
                                .matricula
                            }
                          </span>
                        </div>
                      </div>

                      <div
                        className={
                          styles.riskDetails
                        }
                      >
                        <span
                          className={`${styles.riskBadge} ${
                            styles[
                              `risk${item.nivel}`
                            ]
                          }`}
                        >
                          {
                            rotuloNivelRisco[
                              item
                                .nivel
                            ]
                          }
                        </span>

                        <strong>
                          {
                            item.score
                          }
                          /100
                        </strong>
                      </div>

                      <div
                        className={
                          styles.frequencyInfo
                        }
                      >
                        <span>
                          Último check-in
                        </span>

                        <strong>
                          {formatarDataHora(
                            item.ultimoCheckinEm,
                          )}
                        </strong>
                      </div>
                    </div>
                  ),
                )}
            </div>
          )}
        </article>

        <article
          className={
            styles.panel
          }
        >
          <header
            className={
              styles.panelHeader
            }
          >
            <div>
              <span>
                OPERAÇÃO
              </span>

              <h2>
                Saúde da academia
              </h2>
            </div>

            <TrendingUp
              size={23}
            />
          </header>

          <div
            className={
              styles.healthList
            }
          >
            <div
              className={
                styles.healthItem
              }
            >
              <span>
                Base ativa
              </span>

              <strong>
                {
                  resumo
                    .indicadores
                    .alunosAtivos
                }{' '}
                alunos
              </strong>
            </div>

            <div
              className={
                styles.healthItem
              }
            >
              <span>
                Entradas hoje
              </span>

              <strong>
                {
                  resumo
                    .indicadores
                    .presencasHoje
                }
              </strong>
            </div>

            <div
              className={
                styles.healthItem
              }
            >
              <span>
                Cobranças pendentes
              </span>

              <strong>
                {
                  resumo
                    .indicadores
                    .mensalidadesPendentes
                }
              </strong>
            </div>

            <div
              className={
                styles.healthItem
              }
            >
              <span>
                Atualizado em
              </span>

              <strong>
                {new Intl.DateTimeFormat(
                  'pt-BR',
                  {
                    hour:
                      '2-digit',

                    minute:
                      '2-digit',
                  },
                ).format(
                  new Date(
                    resumo.atualizadoEm,
                  ),
                )}
              </strong>
            </div>
          </div>
        </article>
      </section>
    </div>
  )
}