import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  AlertCircle,
  Banknote,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  WalletCards,
  X,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import { ApiError } from '@/core/http/api-error'
import { useAuth } from '@/features/auth/context/auth.context'
import { listarMatriculas } from '@/features/planos-matriculas/services/planos-matriculas.service'

import {
  criarPagamento,
  estornarPagamento,
  listarPagamentos,
} from '../services/pagamentos.service'

import type {
  FormaPagamento,
  Pagamento,
  StatusPagamento,
} from '../types/pagamento.types'

import styles from './pagamentos-page.module.css'

const limite = 10

const rotulosForma: Record<
  FormaPagamento,
  string
> = {
  DINHEIRO: 'Dinheiro',
  PIX: 'Pix',
  CARTAO_DEBITO: 'Cartão de débito',
  CARTAO_CREDITO: 'Cartão de crédito',
  TRANSFERENCIA: 'Transferência',
  BOLETO: 'Boleto',
  OUTRO: 'Outro',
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
  data: string | null,
): string {
  if (!data) {
    return '—'
  }

  return new Intl.DateTimeFormat(
    'pt-BR',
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

export function PagamentosPage() {
  const queryClient =
    useQueryClient()

  const { sessao } =
    useAuth()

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
      StatusPagamento | ''
    >('')

  const [
    forma,
    setForma,
  ] =
    useState<
      FormaPagamento | ''
    >('')

  const [
    modalPagamento,
    setModalPagamento,
  ] =
    useState(false)

  const [
    pagamentoEstorno,
    setPagamentoEstorno,
  ] =
    useState<Pagamento | null>(
      null,
    )

  const [
    matriculaId,
    setMatriculaId,
  ] =
    useState('')

  const [
    formaPagamento,
    setFormaPagamento,
  ] =
    useState<FormaPagamento>(
      'PIX',
    )

  const [
    valor,
    setValor,
  ] =
    useState('')

  const [
    pagoEm,
    setPagoEm,
  ] =
    useState(
      new Date()
        .toISOString()
        .slice(0, 10),
    )

  const [
    competencia,
    setCompetencia,
  ] =
    useState(
      new Date()
        .toISOString()
        .slice(0, 7),
    )

  const [
    referencia,
    setReferencia,
  ] =
    useState('')

  const [
    observacoes,
    setObservacoes,
  ] =
    useState('')

  const [
    motivoEstorno,
    setMotivoEstorno,
  ] =
    useState('')

  const podeEstornar =
    sessao?.academiaAtual.papel ===
      'PROPRIETARIO' ||
    sessao?.academiaAtual.papel ===
      'ADMINISTRADOR'

  const consulta =
    useQuery({
      queryKey: [
        'pagamentos',
        {
          pagina,
          busca,
          status,
          forma,
        },
      ],

      queryFn: () =>
        listarPagamentos({
          pagina,
          limite,
          busca:
            busca ||
            undefined,
          status:
            status ||
            undefined,
          formaPagamento:
            forma ||
            undefined,
        }),

      placeholderData:
        keepPreviousData,
    })

  const consultaMatriculas =
    useQuery({
      queryKey: [
        'matriculas',
        'pagamento',
      ],

      queryFn: () =>
        listarMatriculas({
          pagina: 1,
          limite: 100,
          status: 'ATIVA',
        }),
    })

  const cadastro =
    useMutation({
      mutationFn:
        criarPagamento,

      onSuccess:
        async () => {
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: [
                'pagamentos',
              ],
            }),

            queryClient.invalidateQueries({
              queryKey: [
                'dashboard',
              ],
            }),
          ])

          fecharPagamento()
        },
    })

  const estorno =
    useMutation({
      mutationFn:
        ({
          pagamentoId,
          motivo,
        }: {
          pagamentoId: string
          motivo: string
        }) =>
          estornarPagamento(
            pagamentoId,
            motivo,
          ),

      onSuccess:
        async () => {
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: [
                'pagamentos',
              ],
            }),

            queryClient.invalidateQueries({
              queryKey: [
                'dashboard',
              ],
            }),
          ])

          setPagamentoEstorno(
            null,
          )

          setMotivoEstorno(
            '',
          )
        },
    })

  const pagamentos =
    consulta.data
      ?.pagamentos ??
    []

  const totalConfirmado =
  pagamentos
    .filter(
      (pagamento) =>
        pagamento.status ===
        'CONFIRMADO',
    )
    .reduce(
      (
        total,
        pagamento,
      ) =>
        total +
        pagamento.valorCentavos,
      0,
    )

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

  function abrirPagamento() {
    cadastro.reset()

    setMatriculaId(
      '',
    )

    setFormaPagamento(
      'PIX',
    )

    setValor(
      '',
    )

    setPagoEm(
      new Date()
        .toISOString()
        .slice(
          0,
          10,
        ),
    )

    setCompetencia(
      new Date()
        .toISOString()
        .slice(
          0,
          7,
        ),
    )

    setReferencia(
      '',
    )

    setObservacoes(
      '',
    )

    setModalPagamento(
      true,
    )
  }

  function fecharPagamento() {
    if (
      cadastro.isPending
    ) {
      return
    }

    cadastro.reset()

    setModalPagamento(
      false,
    )
  }

  function selecionarMatricula(
    id: string,
  ) {
    setMatriculaId(
      id,
    )

    const matricula =
      consultaMatriculas.data
        ?.matriculas.find(
          (
            item,
          ) =>
            item.id ===
            id,
        )

    if (
      matricula
    ) {
      setValor(
        (
          matricula.valorCentavos /
          100
        ).toFixed(
          2,
        ),
      )
    }
  }

  function registrar(
    event: FormEvent,
  ) {
    event.preventDefault()

    const numero =
      Number(
        valor.replace(
          ',',
          '.',
        ),
      )

    cadastro.mutate({
      matriculaId,

      formaPagamento,

      ...(Number.isFinite(
        numero,
      ) &&
      numero >
        0
        ? {
            valorCentavos:
              Math.round(
                numero *
                  100,
              ),
          }
        : {}),

      ...(pagoEm
        ? {
            pagoEm,
          }
        : {}),

      ...(competencia
        ? {
            competencia,
          }
        : {}),

      ...(referencia.trim()
        ? {
            referencia:
              referencia.trim(),
          }
        : {}),

      ...(observacoes.trim()
        ? {
            observacoes:
              observacoes.trim(),
          }
        : {}),
    })
  }

  function confirmarEstorno(
    event: FormEvent,
  ) {
    event.preventDefault()

    if (
      !pagamentoEstorno
    ) {
      return
    }

    estorno.mutate({
      pagamentoId:
        pagamentoEstorno.id,

      motivo:
        motivoEstorno.trim(),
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
            Financeiro
          </span>

          <h1>
            Pagamentos
          </h1>

          <p>
            Registre recebimentos,
            acompanhe o histórico e
            controle estornos.
          </p>
        </div>

        <button
          type="button"
          className={
            styles.primaryButton
          }
          onClick={
            abrirPagamento
          }
        >
          <Plus
            size={18}
          />

          Registrar pagamento
        </button>
      </header>

      <section
        className={
          styles.summaryGrid
        }
      >
        <article>
          <div>
            <WalletCards
              size={20}
            />
          </div>

          <span>
            Registros encontrados
          </span>

          <strong>
            {consulta.data
              ?.paginacao.total ??
              0}
          </strong>
        </article>

        <article>
          <div>
            <CircleDollarSign
              size={20}
            />
          </div>

          <span>
            Confirmado nesta página
          </span>

          <strong>
            {formatarMoeda(
              totalConfirmado,
            )}
          </strong>
        </article>

        <article>
          <div>
            <Banknote
              size={20}
            />
          </div>

          <span>
            Confirmados
          </span>

          <strong>
            {
              pagamentos.filter(
                (
                  pagamento,
                ) =>
                  pagamento.status ===
                  'CONFIRMADO',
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
              placeholder="Aluno, matrícula, plano ou referência"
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
                  | StatusPagamento
                  | '',
              )
            }}
          >
            <option value="">
              Todos os status
            </option>

            <option value="CONFIRMADO">
              Confirmados
            </option>

            <option value="ESTORNADO">
              Estornados
            </option>
          </select>

          <select
            value={
              forma
            }
            onChange={(
              event,
            ) => {
              setPagina(
                1,
              )

              setForma(
                event.target
                  .value as
                  | FormaPagamento
                  | '',
              )
            }}
          >
            <option value="">
              Todas as formas
            </option>

            {Object.entries(
              rotulosForma,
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
              Não foi possível
              carregar os pagamentos
            </strong>

            <span>
              {obterMensagemErro(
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
              className={
                styles.spinning
              }
              size={25}
            />

            <strong>
              Carregando pagamentos
            </strong>
          </div>
        ) : pagamentos.length ===
          0 ? (
          <div
            className={
              styles.state
            }
          >
            <CreditCard
              size={28}
            />

            <strong>
              Nenhum pagamento
              encontrado
            </strong>

            <span>
              Registre um pagamento
              ou altere os filtros.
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
                    Forma
                  </th>

                  <th>
                    Data
                  </th>

                  <th>
                    Status
                  </th>

                  <th>
                    Ações
                  </th>
                </tr>
              </thead>

              <tbody>
                {pagamentos.map(
                  (
                    pagamento,
                  ) => (
                    <tr
                      key={
                        pagamento.id
                      }
                    >
                      <td>
                        <div
                          className={
                            styles.identity
                          }
                        >
                          <strong>
                            {
                              pagamento
                                .matricula
                                .aluno
                                .membro
                                .usuario
                                .nome
                            }
                          </strong>

                          <span>
                            {
                              pagamento
                                .matricula
                                .aluno
                                .matricula
                            }
                          </span>
                        </div>
                      </td>

                      <td>
                        {
                          pagamento
                            .matricula
                            .plano
                            .nome
                        }
                      </td>

                      <td>
                        <strong>
                          {formatarMoeda(
                            pagamento.valorCentavos,
                          )}
                        </strong>
                      </td>

                      <td>
                        {
                          rotulosForma[
                            pagamento
                              .formaPagamento
                          ]
                        }
                      </td>

                      <td>
                        {formatarData(
                          pagamento.pagoEm,
                        )}
                      </td>

                      <td>
                        <span
                          className={`${styles.status} ${
                            pagamento.status ===
                            'CONFIRMADO'
                              ? styles.confirmed
                              : styles.refunded
                          }`}
                        >
                          {pagamento.status ===
                          'CONFIRMADO'
                            ? 'Confirmado'
                            : 'Estornado'}
                        </span>
                      </td>

                      <td>
                        {podeEstornar &&
                        pagamento.status ===
                          'CONFIRMADO' ? (
                          <button
                            type="button"
                            className={
                              styles.refundButton
                            }
                            onClick={() => {
                              estorno.reset()

                              setMotivoEstorno(
                                '',
                              )

                              setPagamentoEstorno(
                                pagamento,
                              )
                            }}
                          >
                            <RotateCcw
                              size={15}
                            />

                            Estornar
                          </button>
                        ) : (
                          <span
                            className={
                              styles.noAction
                            }
                          >
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        )}

        <footer
          className={
            styles.pagination
          }
        >
          <span>
            Página {pagina} de{' '}
            {consulta.data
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
              <ChevronRight
                size={17}
              />
            </button>
          </div>
        </footer>
      </section>

      {modalPagamento && (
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
                  FINANCEIRO
                </span>

                <h2>
                  Registrar pagamento
                </h2>
              </div>

              <button
                type="button"
                onClick={
                  fecharPagamento
                }
              >
                <X
                  size={19}
                />
              </button>
            </header>

            <form
              onSubmit={
                registrar
              }
            >
              <label>
                <span>
                  Matrícula
                </span>

                <select
                  required
                  value={
                    matriculaId
                  }
                  onChange={(
                    event,
                  ) =>
                    selecionarMatricula(
                      event
                        .target
                        .value,
                    )
                  }
                >
                  <option value="">
                    Selecione a matrícula
                  </option>

                  {consultaMatriculas.data
                    ?.matriculas.map(
                      (
                        matricula,
                      ) => (
                        <option
                          key={
                            matricula.id
                          }
                          value={
                            matricula.id
                          }
                        >
                          {
                            matricula
                              .aluno
                              .membro
                              .usuario
                              .nome
                          }{' '}
                          —{' '}
                          {
                            matricula
                              .plano
                              .nome
                          }
                        </option>
                      ),
                    )}
                </select>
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
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={
                      valor
                    }
                    onChange={(
                      event,
                    ) =>
                      setValor(
                        event
                          .target
                          .value,
                      )
                    }
                  />
                </label>

                <label>
                  <span>
                    Forma de pagamento
                  </span>

                  <select
                    value={
                      formaPagamento
                    }
                    onChange={(
                      event,
                    ) =>
                      setFormaPagamento(
                        event
                          .target
                          .value as FormaPagamento,
                      )
                    }
                  >
                    {Object.entries(
                      rotulosForma,
                    ).map(
                      ([
                        item,
                        rotulo,
                      ]) => (
                        <option
                          key={
                            item
                          }
                          value={
                            item
                          }
                        >
                          {rotulo}
                        </option>
                      ),
                    )}
                  </select>
                </label>

                <label>
                  <span>
                    Data do pagamento
                  </span>

                  <input
                    type="date"
                    value={
                      pagoEm
                    }
                    onChange={(
                      event,
                    ) =>
                      setPagoEm(
                        event
                          .target
                          .value,
                      )
                    }
                  />
                </label>

                <label>
                  <span>
                    Competência
                  </span>

                  <input
                    type="month"
                    value={
                      competencia
                    }
                    onChange={(
                      event,
                    ) =>
                      setCompetencia(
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
                  Referência
                </span>

                <input
                  maxLength={120}
                  value={
                    referencia
                  }
                  placeholder="Ex.: mensalidade outubro"
                  onChange={(
                    event,
                  ) =>
                    setReferencia(
                      event
                        .target
                        .value,
                    )
                  }
                />
              </label>

              <label>
                <span>
                  Observações
                </span>

                <textarea
                  rows={3}
                  maxLength={1000}
                  value={
                    observacoes
                  }
                  onChange={(
                    event,
                  ) =>
                    setObservacoes(
                      event
                        .target
                        .value,
                    )
                  }
                />
              </label>

              {cadastro.isError && (
                <div
                  className={
                    styles.formError
                  }
                >
                  <AlertCircle
                    size={17}
                  />

                  {obterMensagemErro(
                    cadastro.error,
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
                    fecharPagamento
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
                    cadastro.isPending
                  }
                >
                  {cadastro.isPending
                    ? 'Registrando...'
                    : 'Registrar pagamento'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {pagamentoEstorno && (
        <div
          className={
            styles.backdrop
          }
        >
          <section
            className={
              styles.modalSmall
            }
          >
            <header>
              <div>
                <span>
                  ESTORNO
                </span>

                <h2>
                  Estornar pagamento
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setPagamentoEstorno(
                    null,
                  )
                }
              >
                <X
                  size={19}
                />
              </button>
            </header>

            <form
              onSubmit={
                confirmarEstorno
              }
            >
              <div
                className={
                  styles.refundSummary
                }
              >
                <span>
                  Valor
                </span>

                <strong>
                  {formatarMoeda(
                    pagamentoEstorno.valorCentavos,
                  )}
                </strong>

                <small>
                  {
                    pagamentoEstorno
                      .matricula
                      .aluno
                      .membro
                      .usuario
                      .nome
                  }
                </small>
              </div>

              <label>
                <span>
                  Motivo
                </span>

                <textarea
                  required
                  minLength={3}
                  maxLength={500}
                  rows={4}
                  value={
                    motivoEstorno
                  }
                  placeholder="Informe o motivo do estorno"
                  onChange={(
                    event,
                  ) =>
                    setMotivoEstorno(
                      event
                        .target
                        .value,
                    )
                  }
                />
              </label>

              {estorno.isError && (
                <div
                  className={
                    styles.formError
                  }
                >
                  <AlertCircle
                    size={17}
                  />

                  {obterMensagemErro(
                    estorno.error,
                  )}
                </div>
              )}

              <footer>
                <button
                  type="button"
                  className={
                    styles.secondaryButton
                  }
                  onClick={() =>
                    setPagamentoEstorno(
                      null,
                    )
                  }
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className={
                    styles.dangerButton
                  }
                  disabled={
                    estorno.isPending
                  }
                >
                  <RotateCcw
                    size={16}
                  />

                  {estorno.isPending
                    ? 'Estornando...'
                    : 'Confirmar estorno'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}