import { zodResolver } from '@hookform/resolvers/zod'
import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import {
  CheckCircle2,
  Copy,
  X,
} from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  useForm,
  useWatch,
} from 'react-hook-form'

import { ApiError } from '@/core/http/api-error'

import {
  conviteEquipeFormularioSchema,
  converterEspecialidades,
  type ConviteEquipeFormulario,
} from '../schemas/equipe.schema'
import { criarConviteEquipe } from '../services/equipe.service'
import type {
  CriarConviteEquipeDados,
  DadosProfessorConvite,
} from '../types/equipe.types'

import styles from '../pages/equipe-page.module.css'

type ConviteEquipeModalProps = {
  academiaId: string
  papelSolicitante:
    | 'PROPRIETARIO'
    | 'ADMINISTRADOR'
  onFechar: () => void
}

const valoresIniciais: ConviteEquipeFormulario = {
  nome: '',
  email: '',
  papel: 'RECEPCIONISTA',
  cref: '',
  especialidades: '',
  observacoes: '',
}

export function ConviteEquipeModal({
  academiaId,
  papelSolicitante,
  onFechar,
}: ConviteEquipeModalProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null)

  const queryClient =
    useQueryClient()

  const [tokenCopiado, setTokenCopiado] =
    useState(false)

const {
  register,
  handleSubmit,
  control,
  reset,
  formState: {
    errors,
  },
} = useForm<ConviteEquipeFormulario>({
    resolver: zodResolver(
      conviteEquipeFormularioSchema,
    ),
    defaultValues: valoresIniciais,
  })

  const papelSelecionado = useWatch({
  control,
  name: 'papel',
})

  const criacao = useMutation({
    mutationFn: criarConviteEquipe,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [
          'equipe',
          academiaId,
        ],
      })
    },
  })

  useEffect(() => {
    const dialog = dialogRef.current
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

  function enviar(
    dados: ConviteEquipeFormulario,
  ): void {
    const dadosBasicos = {
      nome: dados.nome.trim(),
      email:
        dados.email
          .trim()
          .toLowerCase(),
    }

    let payload: CriarConviteEquipeDados

    if (
      dados.papel ===
      'PROFESSOR'
    ) {
      const professor: DadosProfessorConvite =
        {}

      const cref =
        dados.cref.trim()

      const especialidades =
        converterEspecialidades(
          dados.especialidades,
        )

      const observacoes =
        dados.observacoes.trim()

      if (cref) {
        professor.cref =
          cref.toUpperCase()
      }

      if (
        especialidades.length > 0
      ) {
        professor.especialidades =
          especialidades
      }

      if (observacoes) {
        professor.observacoes =
          observacoes
      }

      payload = {
        ...dadosBasicos,
        papel: 'PROFESSOR',

        ...(Object.keys(professor).length
          ? {
              professor,
            }
          : {}),
      }
    } else if (
      dados.papel ===
      'ADMINISTRADOR'
    ) {
      payload = {
        ...dadosBasicos,
        papel: 'ADMINISTRADOR',
      }
    } else {
      payload = {
        ...dadosBasicos,
        papel: 'RECEPCIONISTA',
      }
    }

    criacao.mutate(payload)
  }

  async function copiarToken(): Promise<void> {
    const token =
      criacao.data
        ?.desenvolvimento
        ?.tokenConvite

    if (!token) {
      return
    }

    try {
      await navigator.clipboard.writeText(
        token,
      )

      setTokenCopiado(true)
    } catch {
      setTokenCopiado(false)
    }
  }

  function criarOutro(): void {
    criacao.reset()
    setTokenCopiado(false)
    reset(valoresIniciais)
  }

  const resultado =
    criacao.data

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.modal} ${styles.dialog}`}
      aria-labelledby="titulo-convite-equipe"
      onCancel={(event) => {
        event.preventDefault()

        if (!criacao.isPending) {
          onFechar()
        }
      }}
    >
      <header className={styles.modalHeader}>
        <div>
          <span>
            Gestão da equipe
          </span>

          <h2 id="titulo-convite-equipe">
            Convidar profissional
          </h2>
        </div>

        <button
          type="button"
          aria-label="Fechar convite"
          disabled={criacao.isPending}
          onClick={onFechar}
        >
          <X size={21} />
        </button>
      </header>

      {resultado ? (
        <div className={styles.modalBody}>
          <div
            className={styles.inviteSuccess}
            role="status"
          >
            <CheckCircle2 size={34} />

            <div>
              <strong>
                Convite criado
              </strong>

              <span>
                {resultado.convite.email}
              </span>
            </div>
          </div>

          <dl className={styles.detailsGrid}>
            <div>
              <dt>Cargo</dt>
              <dd>
                {resultado.convite.papel ===
                'ADMINISTRADOR'
                  ? 'Administrador'
                  : resultado.convite.papel ===
                      'RECEPCIONISTA'
                    ? 'Recepcionista'
                    : 'Professor'}
              </dd>
            </div>

            <div>
              <dt>Status</dt>
              <dd>Convidado</dd>
            </div>

            <div className={styles.fullField}>
              <dt>E-mail</dt>
              <dd>
                {resultado.convite.email}
              </dd>
            </div>
          </dl>

          {resultado.desenvolvimento
            ?.tokenConvite && (
            <section
              className={styles.inviteToken}
            >
              <div>
                <strong>
                  Token de desenvolvimento
                </strong>

                <span>
                  Disponível apenas no ambiente
                  de desenvolvimento.
                </span>
              </div>

              <div className={styles.tokenRow}>
                <code>
                  {
                    resultado
                      .desenvolvimento
                      .tokenConvite
                  }
                </code>

                <button
                  type="button"
                  className={
                    styles.secondaryButton
                  }
                  onClick={() =>
                    void copiarToken()
                  }
                >
                  <Copy size={16} />

                  {tokenCopiado
                    ? 'Copiado'
                    : 'Copiar'}
                </button>
              </div>
            </section>
          )}

          <footer className={styles.formActions}>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={onFechar}
            >
              Fechar
            </button>

            <button
              type="button"
              className={styles.primaryButton}
              onClick={criarOutro}
            >
              Convidar outro
            </button>
          </footer>
        </div>
      ) : (
        <form
          className={styles.modalBody}
          onSubmit={handleSubmit(enviar)}
        >
          <div className={styles.formGrid}>
            <label className={styles.fullField}>
              <span>Nome completo *</span>

              <input
                type="text"
                autoComplete="name"
                placeholder="Nome do profissional"
                disabled={criacao.isPending}
                {...register('nome')}
              />

              {errors.nome && (
                <small>
                  {errors.nome.message}
                </small>
              )}
            </label>

            <label className={styles.fullField}>
              <span>E-mail *</span>

              <input
                type="email"
                autoComplete="email"
                placeholder="profissional@email.com"
                disabled={criacao.isPending}
                {...register('email')}
              />

              {errors.email && (
                <small>
                  {errors.email.message}
                </small>
              )}
            </label>

            <label className={styles.fullField}>
              <span>Cargo *</span>

              <select
                disabled={criacao.isPending}
                {...register('papel')}
              >
                <option value="RECEPCIONISTA">
                  Recepcionista
                </option>

                <option value="PROFESSOR">
                  Professor
                </option>

                {papelSolicitante ===
                  'PROPRIETARIO' && (
                  <option value="ADMINISTRADOR">
                    Administrador
                  </option>
                )}
              </select>

              {errors.papel && (
                <small>
                  {errors.papel.message}
                </small>
              )}
            </label>

            {papelSelecionado ===
              'PROFESSOR' && (
              <>
                <label>
                  <span>CREF</span>

                  <input
                    type="text"
                    placeholder="012345-G/SP"
                    maxLength={30}
                    disabled={criacao.isPending}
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
                    disabled={criacao.isPending}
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
                    placeholder="Informações profissionais adicionais"
                    disabled={criacao.isPending}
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

          {criacao.isError && (
            <div
              className={styles.formError}
              role="alert"
            >
              <span>
                {criacao.error instanceof
                ApiError
                  ? criacao.error.message
                  : 'Não foi possível criar o convite.'}
              </span>
            </div>
          )}

          <footer className={styles.formActions}>
            <button
              type="button"
              className={styles.cancelButton}
              disabled={criacao.isPending}
              onClick={onFechar}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className={styles.primaryButton}
              disabled={criacao.isPending}
            >
              {criacao.isPending
                ? 'Criando...'
                : 'Criar convite'}
            </button>
          </footer>
        </form>
      )}
    </dialog>
  )
}