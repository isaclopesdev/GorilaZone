import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  UserCheck,
  X,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import { ApiError } from '@/core/http/api-error'
import { listarAlunos } from '@/features/alunos/services/alunos.service'

import {
  listarFrequencias,
  registrarFrequenciaManual,
  registrarFrequenciaQr,
} from '../services/frequencia.service'

import type {
  TipoFrequencia,
} from '../types/frequencia.types'

import styles from './frequencia-page.module.css'

const limite = 15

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

function formatarDataHora(
  data: string,
): string {
  return new Intl.DateTimeFormat(
    'pt-BR',
    {
      dateStyle: 'short',
      timeStyle: 'short',
    },
  ).format(
    new Date(data),
  )
}

export function FrequenciaPage() {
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
    tipo,
    setTipo,
  ] =
    useState<
      TipoFrequencia | ''
    >('')

  const [
    modalManual,
    setModalManual,
  ] =
    useState(false)

  const [
    modalQr,
    setModalQr,
  ] =
    useState(false)

  const [
    alunoId,
    setAlunoId,
  ] =
    useState('')

  const [
    observacoesManual,
    setObservacoesManual,
  ] =
    useState('')

  const [
    tokenQr,
    setTokenQr,
  ] =
    useState('')

  const [
    observacoesQr,
    setObservacoesQr,
  ] =
    useState('')

  const consulta =
    useQuery({
      queryKey: [
        'frequencias',
        {
          pagina,
          busca,
          tipo,
        },
      ],

      queryFn: () =>
        listarFrequencias({
          pagina,
          limite,
          busca:
            busca ||
            undefined,
          tipo:
            tipo ||
            undefined,
        }),

      placeholderData:
        keepPreviousData,
    })

  const consultaAlunos =
    useQuery({
      queryKey: [
        'alunos',
        'opcoes-frequencia',
      ],

      queryFn: () =>
        listarAlunos({
          pagina: 1,
          limite: 100,
          status: 'ATIVO',
        }),
    })

  const manualMutation =
    useMutation({
      mutationFn: () =>
        registrarFrequenciaManual(
          alunoId,
          observacoesManual,
        ),

      onSuccess:
        async () => {
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: [
                'frequencias',
              ],
            }),

            queryClient.invalidateQueries({
              queryKey: [
                'dashboard',
              ],
            }),
          ])

          setModalManual(
            false,
          )

          setAlunoId(
            '',
          )

          setObservacoesManual(
            '',
          )
        },
    })

  const qrMutation =
    useMutation({
      mutationFn: () =>
        registrarFrequenciaQr(
          tokenQr,
          observacoesQr,
        ),

      onSuccess:
        async () => {
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: [
                'frequencias',
              ],
            }),

            queryClient.invalidateQueries({
              queryKey: [
                'dashboard',
              ],
            }),
          ])

          setModalQr(
            false,
          )

          setTokenQr(
            '',
          )

          setObservacoesQr(
            '',
          )
        },
    })

  const frequencias =
    consulta.data
      ?.frequencias ??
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
            Controle de acesso
          </span>

          <h1>
            Frequência
          </h1>

          <p>
            Registre entradas,
            acompanhe presenças e
            processe QR Codes dos
            alunos.
          </p>
        </div>

        <div
          className={
            styles.actions
          }
        >
          <button
            type="button"
            className={
              styles.secondaryButton
            }
            onClick={() => {
              qrMutation.reset()

              setModalQr(
                true,
              )
            }}
          >
            <QrCode
              size={18}
            />

            Ler QR
          </button>

          <button
            type="button"
            className={
              styles.primaryButton
            }
            onClick={() => {
              manualMutation.reset()

              setModalManual(
                true,
              )
            }}
          >
            <Plus
              size={18}
            />

            Check-in manual
          </button>
        </div>
      </header>

      <section
        className={
          styles.summary
        }
      >
        <article>
          <CalendarCheck
            size={22}
          />

          <div>
            <span>
              Registros encontrados
            </span>

            <strong>
              {consulta.data
                ?.paginacao.total ??
                0}
            </strong>
          </div>
        </article>

        <article>
          <QrCode
            size={22}
          />

          <div>
            <span>
              QR nesta página
            </span>

            <strong>
              {
                frequencias.filter(
                  (
                    item,
                  ) =>
                    item.tipo ===
                    'QR',
                ).length
              }
            </strong>
          </div>
        </article>

        <article>
          <UserCheck
            size={22}
          />

          <div>
            <span>
              Manual nesta página
            </span>

            <strong>
              {
                frequencias.filter(
                  (
                    item,
                  ) =>
                    item.tipo ===
                    'MANUAL',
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
              placeholder="Buscar aluno, matrícula ou e-mail"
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
              tipo
            }
            onChange={(
              event,
            ) => {
              setPagina(
                1,
              )

              setTipo(
                event.target
                  .value as
                  | TipoFrequencia
                  | '',
              )
            }}
          >
            <option value="">
              Todos os tipos
            </option>

            <option value="QR">
              QR Code
            </option>

            <option value="MANUAL">
              Manual
            </option>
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
              Erro ao carregar
              frequências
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
              Carregando frequência
            </strong>
          </div>
        ) : frequencias.length ===
          0 ? (
          <div
            className={
              styles.state
            }
          >
            <CalendarCheck
              size={30}
            />

            <strong>
              Nenhuma frequência
              encontrada
            </strong>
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
                    Entrada
                  </th>

                  <th>
                    Tipo
                  </th>

                  <th>
                    Registrado por
                  </th>

                  <th>
                    Observação
                  </th>
                </tr>
              </thead>

              <tbody>
                {frequencias.map(
                  (
                    item,
                  ) => (
                    <tr
                      key={
                        item.id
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
                              item
                                .aluno
                                .membro
                                .usuario
                                .nome
                            }
                          </strong>

                          <span>
                            {
                              item
                                .aluno
                                .matricula
                            }
                          </span>
                        </div>
                      </td>

                      <td>
                        {formatarDataHora(
                          item.entradaEm,
                        )}
                      </td>

                      <td>
                        <span
                          className={`${styles.typeBadge} ${
                            item.tipo ===
                            'QR'
                              ? styles.qr
                              : styles.manual
                          }`}
                        >
                          {item.tipo ===
                          'QR'
                            ? 'QR'
                            : 'Manual'}
                        </span>
                      </td>

                      <td>
                        {
                          item
                            .registradoPorMembro
                            .usuario
                            .nome
                        }
                      </td>

                      <td>
                        {item.observacoes ||
                          '—'}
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

      {modalManual && (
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
                  CHECK-IN
                </span>

                <h2>
                  Entrada manual
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setModalManual(
                    false,
                  )
                }
              >
                <X
                  size={20}
                />
              </button>
            </header>

            <form
              onSubmit={(
                event,
              ) => {
                event.preventDefault()

                manualMutation.mutate()
              }}
            >
              <label>
                <span>
                  Aluno
                </span>

                <select
                  required
                  value={
                    alunoId
                  }
                  onChange={(
                    event,
                  ) =>
                    setAlunoId(
                      event
                        .target
                        .value,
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
                  Observações
                </span>

                <textarea
                  rows={3}
                  maxLength={1000}
                  value={
                    observacoesManual
                  }
                  onChange={(
                    event,
                  ) =>
                    setObservacoesManual(
                      event
                        .target
                        .value,
                    )
                  }
                />
              </label>

              {manualMutation.isError && (
                <div
                  className={
                    styles.error
                  }
                >
                  <AlertCircle
                    size={17}
                  />

                  {mensagemErro(
                    manualMutation.error,
                  )}
                </div>
              )}

              {manualMutation.isSuccess && (
                <div
                  className={
                    styles.success
                  }
                >
                  <CheckCircle2
                    size={17}
                  />

                  Entrada registrada.
                </div>
              )}

              <footer>
                <button
                  type="button"
                  className={
                    styles.secondaryButton
                  }
                  onClick={() =>
                    setModalManual(
                      false,
                    )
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
                    manualMutation.isPending
                  }
                >
                  {manualMutation.isPending
                    ? 'Registrando...'
                    : 'Registrar entrada'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {modalQr && (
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
                  QR CODE
                </span>

                <h2>
                  Registrar por QR
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setModalQr(
                    false,
                  )
                }
              >
                <X
                  size={20}
                />
              </button>
            </header>

            <form
              onSubmit={(
                event,
              ) => {
                event.preventDefault()

                qrMutation.mutate()
              }}
            >
              <div
                className={
                  styles.qrInfo
                }
              >
                <QrCode
                  size={27}
                />

                <div>
                  <strong>
                    Token do QR Code
                  </strong>

                  <span>
                    O QR do aluno
                    expira em 2
                    minutos.
                  </span>
                </div>
              </div>

              <label>
                <span>
                  Token lido
                </span>

                <textarea
                  required
                  minLength={20}
                  rows={4}
                  value={
                    tokenQr
                  }
                  placeholder="Cole ou leia o conteúdo do QR Code aqui"
                  onChange={(
                    event,
                  ) =>
                    setTokenQr(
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
                    observacoesQr
                  }
                  onChange={(
                    event,
                  ) =>
                    setObservacoesQr(
                      event
                        .target
                        .value,
                    )
                  }
                />
              </label>

              {qrMutation.isError && (
                <div
                  className={
                    styles.error
                  }
                >
                  <AlertCircle
                    size={17}
                  />

                  {mensagemErro(
                    qrMutation.error,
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
                    setModalQr(
                      false,
                    )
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
                    qrMutation.isPending
                  }
                >
                  {qrMutation.isPending
                    ? 'Validando...'
                    : 'Registrar QR'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}