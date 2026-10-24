import { zodResolver } from '@hookform/resolvers/zod'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { X } from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
} from 'react'
import { useForm } from 'react-hook-form'

import { ApiError } from '@/core/http/api-error'
import type {
  StatusMembro,
  StatusUsuario,
} from '@/features/auth/types/auth.types'

import {
  converterEspecialidades,
  editarMembroEquipeFormularioSchema,
  especialidadesParaTexto,
  type EditarMembroEquipeFormulario,
} from '../schemas/equipe.schema'
import {
  atualizarMembroEquipe,
  atualizarStatusMembroEquipe,
  buscarMembroEquipePorId,
} from '../services/equipe.service'
import type {
  MembroEquipeDetalhado,
  PapelEquipe,
  StatusGerenciavelEquipe,
} from '../types/equipe.types'

import styles from '../pages/equipe-page.module.css'

type PapelGerencia =
  | 'PROPRIETARIO'
  | 'ADMINISTRADOR'

type EquipeDetalhesModalProps = {
  academiaId: string
  membroId: string
  membroSolicitanteId: string
  papelSolicitante: PapelGerencia
  onFechar: () => void
}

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

const rotulosStatusUsuario: Record<
  StatusUsuario,
  string
> = {
  PENDENTE: 'Pendente',
  ATIVO: 'Ativo',
  BLOQUEADO: 'Bloqueado',
  DESATIVADO: 'Desativado',
}

function formatarDataHora(
  valor: string | null,
): string {
  if (!valor) {
    return 'Não informado'
  }

  return new Intl.DateTimeFormat(
    'pt-BR',
    {
      dateStyle: 'short',
      timeStyle: 'short',
    },
  ).format(new Date(valor))
}

function podeEditarMembro(
  membro: MembroEquipeDetalhado,
  membroSolicitanteId: string,
  papelSolicitante: PapelGerencia,
): boolean {
  if (
    papelSolicitante ===
    'PROPRIETARIO'
  ) {
    return true
  }

  if (
    membro.papel ===
    'PROPRIETARIO'
  ) {
    return false
  }

  if (
    membro.papel ===
      'ADMINISTRADOR' &&
    membro.id !== membroSolicitanteId
  ) {
    return false
  }

  return true
}

function podeAlterarStatus(
  membro: MembroEquipeDetalhado,
  membroSolicitanteId: string,
  papelSolicitante: PapelGerencia,
): boolean {
  if (
    membro.id ===
    membroSolicitanteId
  ) {
    return false
  }

  if (
    membro.papel ===
    'PROPRIETARIO'
  ) {
    return false
  }

  if (
    membro.status ===
    'CONVIDADO'
  ) {
    return false
  }

  if (
    papelSolicitante ===
      'ADMINISTRADOR' &&
    membro.papel ===
      'ADMINISTRADOR'
  ) {
    return false
  }

  return true
}

export function EquipeDetalhesModal({
  academiaId,
  membroId,
  membroSolicitanteId,
  papelSolicitante,
  onFechar,
}: EquipeDetalhesModalProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null)

  const consulta = useQuery({
    queryKey: [
      'equipe-detalhes',
      academiaId,
      membroId,
    ],

    queryFn: () =>
      buscarMembroEquipePorId(
        membroId,
      ),
  })

  useEffect(() => {
    const dialog =
      dialogRef.current

    const focoAnterior =
      document.activeElement

    dialog?.showModal()

    return () => {
      dialog?.close()

      if (
        focoAnterior instanceof HTMLElement
      ) {
        focoAnterior.focus()
      }
    }
  }, [])

  const membro =
    consulta.data?.membro

  const permiteEdicao =
    membro
      ? podeEditarMembro(
          membro,
          membroSolicitanteId,
          papelSolicitante,
        )
      : false

  const permiteStatus =
    membro
      ? podeAlterarStatus(
          membro,
          membroSolicitanteId,
          papelSolicitante,
        )
      : false

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.modal} ${styles.detailsDialog}`}
      aria-labelledby="titulo-detalhes-equipe"
      onCancel={(event) => {
        event.preventDefault()
        onFechar()
      }}
    >
      <header className={styles.modalHeader}>
        <div>
          <span>
            Gestão da equipe
          </span>

          <h2 id="titulo-detalhes-equipe">
            Detalhes do profissional
          </h2>
        </div>

        <button
          type="button"
          aria-label="Fechar detalhes"
          onClick={onFechar}
        >
          <X size={21} />
        </button>
      </header>

      {consulta.isPending ? (
        <div
          className={styles.state}
          role="status"
        >
          <div className={styles.spinner} />

          <strong>
            Carregando detalhes
          </strong>
        </div>
      ) : consulta.isError ? (
        <div
          className={styles.state}
          role="alert"
        >
          <strong>
            Não foi possível carregar
            o profissional
          </strong>

          <span>
            {consulta.error instanceof
            ApiError
              ? consulta.error.message
              : 'Tente novamente em alguns instantes.'}
          </span>

          <button
            type="button"
            disabled={
              consulta.isFetching
            }
            onClick={() =>
              void consulta.refetch()
            }
          >
            {consulta.isFetching
              ? 'Carregando...'
              : 'Tentar novamente'}
          </button>
        </div>
      ) : membro ? (
        <div className={styles.modalBody}>
          <section>
            <h3 className={styles.sectionTitle}>
              Informações do vínculo
            </h3>

            <dl className={styles.detailsGrid}>
              <div className={styles.fullField}>
                <dt>Nome</dt>
                <dd>
                  {membro.usuario.nome}
                </dd>
              </div>

              <div className={styles.fullField}>
                <dt>E-mail</dt>
                <dd>
                  {membro.usuario.email}
                </dd>
              </div>

              <div>
                <dt>Cargo</dt>
                <dd>
                  {
                    rotulosPapel[
                      membro.papel
                    ]
                  }
                </dd>
              </div>

              <div>
                <dt>Status do vínculo</dt>
                <dd>
                  <span
                    className={`${styles.status} ${
                      styles[
                        `status${membro.status}`
                      ]
                    }`}
                  >
                    {
                      rotulosStatus[
                        membro.status
                      ]
                    }
                  </span>
                </dd>
              </div>

              <div>
                <dt>Status do usuário</dt>
                <dd>
                  {
                    rotulosStatusUsuario[
                      membro.usuario.status
                    ]
                  }
                </dd>
              </div>

              <div>
                <dt>Entrada na academia</dt>
                <dd>
                  {formatarDataHora(
                    membro.entrouEm,
                  )}
                </dd>
              </div>

              <div>
                <dt>Último login</dt>
                <dd>
                  {formatarDataHora(
                    membro.usuario
                      .ultimoLoginEm,
                  )}
                </dd>
              </div>

              <div>
                <dt>
                  E-mail verificado
                </dt>
                <dd>
                  {formatarDataHora(
                    membro.usuario
                      .emailVerificadoEm,
                  )}
                </dd>
              </div>
            </dl>
          </section>

          {membro.papel ===
            'PROFESSOR' && (
            <section
              className={styles.detailSection}
            >
              <h3
                className={styles.sectionTitle}
              >
                Dados profissionais
              </h3>

              <dl
                className={styles.detailsGrid}
              >
                <div>
                  <dt>CREF</dt>
                  <dd>
                    {membro.professor
                      ?.cref ??
                      'Não informado'}
                  </dd>
                </div>

                <div>
                  <dt>
                    Especialidades
                  </dt>

                  <dd>
                    {membro.professor
                      ?.especialidades
                      .length
                      ? membro.professor
                          .especialidades
                          .join(', ')
                      : 'Não informado'}
                  </dd>
                </div>

                <div
                  className={
                    styles.fullField
                  }
                >
                  <dt>
                    Observações
                  </dt>

                  <dd>
                    {membro.professor
                      ?.observacoes ??
                      'Não informado'}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          <FormularioEdicaoMembro
            key={`editar-${membro.id}-${membro.atualizadoEm}`}
            academiaId={academiaId}
            membro={membro}
            permitido={permiteEdicao}
          />

          <FormularioStatusMembro
            key={`status-${membro.id}-${membro.status}`}
            academiaId={academiaId}
            membro={membro}
            permitido={permiteStatus}
            membroSolicitanteId={
              membroSolicitanteId
            }
          />

          <footer className={styles.formActions}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={onFechar}
            >
              Fechar
            </button>
          </footer>
        </div>
      ) : null}
    </dialog>
  )
}

function FormularioEdicaoMembro({
  academiaId,
  membro,
  permitido,
}: {
  academiaId: string
  membro: MembroEquipeDetalhado
  permitido: boolean
}) {
  const queryClient =
    useQueryClient()

  const {
    register,
    handleSubmit,
    formState: {
      errors,
    },
  } =
    useForm<EditarMembroEquipeFormulario>({
      resolver: zodResolver(
        editarMembroEquipeFormularioSchema,
      ),

      defaultValues: {
        nome: membro.usuario.nome,

        cref:
          membro.professor?.cref ??
          '',

        especialidades:
          especialidadesParaTexto(
            membro.professor
              ?.especialidades ??
              [],
          ),

        observacoes:
          membro.professor
            ?.observacoes ??
          '',
      },
    })

  const alteracao = useMutation({
    mutationFn: (
      dados: EditarMembroEquipeFormulario,
    ) => {
      if (
        membro.papel ===
        'PROFESSOR'
      ) {
        return atualizarMembroEquipe(
          membro.id,
          {
            nome:
              dados.nome.trim(),

            professor: {
              cref:
                dados.cref.trim()
                  ? dados.cref
                      .trim()
                      .toUpperCase()
                  : null,

              especialidades:
                converterEspecialidades(
                  dados.especialidades,
                ),

              observacoes:
                dados.observacoes.trim()
                  ? dados.observacoes.trim()
                  : null,
            },
          },
        )
      }

      return atualizarMembroEquipe(
        membro.id,
        {
          nome: dados.nome.trim(),
        },
      )
    },

    onSuccess: async (dados) => {
      queryClient.setQueryData(
        [
          'equipe-detalhes',
          academiaId,
          membro.id,
        ],
        dados,
      )

      await queryClient.invalidateQueries({
        queryKey: [
          'equipe',
          academiaId,
        ],
      })
    },
  })

  return (
    <section className={styles.editSection}>
      <div>
        <h3 className={styles.sectionTitle}>
          Editar profissional
        </h3>

        <p className={styles.sectionHint}>
          Atualize apenas informações
          permitidas para este vínculo.
        </p>
      </div>

      {!permitido ? (
        <div className={styles.permissionNote}>
          Você não possui permissão para
          editar este membro da equipe.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(
            (dados) =>
              alteracao.mutate(dados),
          )}
        >
          <div className={styles.formGrid}>
            <label
              className={styles.fullField}
            >
              <span>Nome completo *</span>

              <input
                type="text"
                disabled={
                  alteracao.isPending
                }
                {...register('nome')}
              />

              {errors.nome && (
                <small>
                  {errors.nome.message}
                </small>
              )}
            </label>

            {membro.papel ===
              'PROFESSOR' && (
              <>
                <label>
                  <span>CREF</span>

                  <input
                    type="text"
                    maxLength={30}
                    disabled={
                      alteracao.isPending
                    }
                    {...register('cref')}
                  />

                  {errors.cref && (
                    <small>
                      {errors.cref.message}
                    </small>
                  )}
                </label>

                <label>
                  <span>
                    Especialidades
                  </span>

                  <input
                    type="text"
                    placeholder="Musculação, Funcional"
                    disabled={
                      alteracao.isPending
                    }
                    {...register(
                      'especialidades',
                    )}
                  />

                  {errors.especialidades && (
                    <small>
                      {
                        errors.especialidades
                          .message
                      }
                    </small>
                  )}
                </label>

                <label
                  className={
                    styles.fullField
                  }
                >
                  <span>
                    Observações
                  </span>

                  <textarea
                    rows={4}
                    disabled={
                      alteracao.isPending
                    }
                    {...register(
                      'observacoes',
                    )}
                  />

                  {errors.observacoes && (
                    <small>
                      {
                        errors.observacoes
                          .message
                      }
                    </small>
                  )}
                </label>
              </>
            )}
          </div>

          {alteracao.isError && (
            <div
              className={styles.formError}
              role="alert"
            >
              {alteracao.error instanceof
              ApiError
                ? alteracao.error.message
                : 'Não foi possível atualizar o profissional.'}
            </div>
          )}

          {alteracao.isSuccess && (
            <p
              className={styles.statusSuccess}
              role="status"
            >
              Dados atualizados com sucesso.
            </p>
          )}

          <div className={styles.inlineActions}>
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={
                alteracao.isPending
              }
            >
              {alteracao.isPending
                ? 'Salvando...'
                : 'Salvar alterações'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

function FormularioStatusMembro({
  academiaId,
  membro,
  permitido,
  membroSolicitanteId,
}: {
  academiaId: string
  membro: MembroEquipeDetalhado
  permitido: boolean
  membroSolicitanteId: string
}) {
  const queryClient =
    useQueryClient()

  const [novoStatus, setNovoStatus] =
    useState<StatusGerenciavelEquipe>(
      membro.status ===
        'CONVIDADO'
        ? 'ATIVO'
        : membro.status,
    )

  const alteracao = useMutation({
    mutationFn: (
      status: StatusGerenciavelEquipe,
    ) =>
      atualizarStatusMembroEquipe(
        membro.id,
        {
          status,
        },
      ),

    onSuccess: async (dados) => {
      queryClient.setQueryData(
        [
          'equipe-detalhes',
          academiaId,
          membro.id,
        ],
        dados,
      )

      await queryClient.invalidateQueries({
        queryKey: [
          'equipe',
          academiaId,
        ],
      })
    },
  })

  const proprioVinculo =
    membro.id ===
    membroSolicitanteId

  function salvar(): void {
    if (
      !permitido ||
      membro.status ===
        'CONVIDADO' ||
      novoStatus ===
        membro.status ||
      alteracao.isPending
    ) {
      return
    }

    const confirmou =
      window.confirm(
        `Alterar o status de ${
          membro.usuario.nome
        } de ${
          rotulosStatus[
            membro.status
          ]
        } para ${
          rotulosStatus[
            novoStatus
          ]
        }?`,
      )

    if (confirmou) {
      alteracao.mutate(
        novoStatus,
      )
    }
  }

  return (
    <section className={styles.statusForm}>
      <div>
        <h3 className={styles.sectionTitle}>
          Status do vínculo
        </h3>

        <p className={styles.sectionHint}>
          Bloqueios impedem o acesso
          imediatamente. Inativação encerra
          o vínculo operacional.
        </p>
      </div>

      {membro.status ===
      'CONVIDADO' ? (
        <div className={styles.permissionNote}>
          Este profissional está aguardando
          o aceite do convite. A ativação
          ocorre pelo fluxo de convite.
        </div>
      ) : !permitido ? (
        <div className={styles.permissionNote}>
          {proprioVinculo
            ? 'Você não pode alterar o status do seu próprio vínculo.'
            : 'Você não possui permissão para alterar o status deste membro.'}
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            salvar()
          }}
        >
          <div
            className={
              styles.statusControls
            }
          >
            <select
              value={novoStatus}
              disabled={
                alteracao.isPending
              }
              onChange={(event) => {
                const valor =
                  event.target.value

                if (
                  valor ===
                    'ATIVO' ||
                  valor ===
                    'BLOQUEADO' ||
                  valor ===
                    'INATIVO'
                ) {
                  setNovoStatus(valor)
                  alteracao.reset()
                }
              }}
            >
              <option value="ATIVO">
                Ativo
              </option>

              <option value="BLOQUEADO">
                Bloqueado
              </option>

              <option value="INATIVO">
                Inativo
              </option>
            </select>

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={
                alteracao.isPending ||
                novoStatus ===
                  membro.status
              }
            >
              {alteracao.isPending
                ? 'Salvando...'
                : 'Salvar status'}
            </button>
          </div>

          {alteracao.isError && (
            <div
              className={styles.formError}
              role="alert"
            >
              {alteracao.error instanceof
              ApiError
                ? alteracao.error.message
                : 'Não foi possível alterar o status.'}
            </div>
          )}

          {alteracao.isSuccess && (
            <p
              className={styles.statusSuccess}
              role="status"
            >
              Status atualizado com sucesso.
            </p>
          )}
        </form>
      )}
    </section>
  )
}