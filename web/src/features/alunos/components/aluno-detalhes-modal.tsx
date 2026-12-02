import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'

import { ApiError } from '@/core/http/api-error'
import { useAuth } from '@/features/auth/context/auth.context'

import {
  atualizarStatusAluno,
  buscarAlunoPorId,
  gerarAtivacaoAluno,
} from '../services/alunos.service'
import type { StatusAluno } from '../types/aluno.types'
import { AlunoEditarDados } from './aluno-editar-dados'

import styles from '../pages/alunos-page.module.css'

type AlunoDetalhesModalProps = {
  alunoId: string
  onFechar: () => void
}

const rotulosStatus: Record<StatusAluno, string> = {
  ATIVO: 'Ativo',
  TRANCADO: 'Trancado',
  CANCELADO: 'Cancelado',
}

function formatarData(valor: string | null): string {
  if (!valor) {
    return 'Não informado'
  }

  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
  }).format(new Date(valor))
}

export function AlunoDetalhesModal({
  alunoId,
  onFechar,
}: AlunoDetalhesModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const { sessao } = useAuth()

  const consulta = useQuery({
    queryKey: ['aluno-detalhes', sessao?.usuario.id, sessao?.academiaAtual.id, alunoId],
    enabled: Boolean(sessao),
    queryFn: ({ signal }) => buscarAlunoPorId(alunoId, signal),
  })

  useEffect(() => {
    const dialog = dialogRef.current
    const focoAnterior = document.activeElement

    dialog?.showModal()

    return () => {
      dialog?.close()

      if (focoAnterior instanceof HTMLElement) {
        focoAnterior.focus()
      }
    }
  }, [])

  const aluno = consulta.data?.aluno

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.modal} ${styles.detailsDialog}`}
      aria-labelledby="titulo-detalhes-aluno"
      onCancel={(event) => {
        event.preventDefault()
        onFechar()
      }}
    >
      <header className={styles.modalHeader}>
        <div>
          <span>Cadastro do aluno</span>
          <h2 id="titulo-detalhes-aluno">
            Detalhes do aluno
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
        <div className={styles.state} role="status">
          <div className={styles.spinner} />
          <strong>Carregando detalhes</strong>
        </div>
      ) : consulta.isError ? (
        <div className={styles.state} role="alert">
          <strong>Não foi possível carregar o aluno</strong>

          <span>
            {consulta.error instanceof ApiError
              ? consulta.error.message
              : 'Tente novamente em alguns instantes.'}
          </span>

          <button
            type="button"
            disabled={consulta.isFetching}
            onClick={() => void consulta.refetch()}
          >
            {consulta.isFetching
              ? 'Carregando...'
              : 'Tentar novamente'}
          </button>
        </div>
      ) : aluno ? (
        <div className={styles.studentForm}>
          <dl className={styles.detailsGrid}>
            <div className={styles.fullField}>
              <dt>Nome completo</dt>
              <dd>{aluno.usuario.nome}</dd>
            </div>

            <div className={styles.fullField}>
              <dt>E-mail</dt>
              <dd>{aluno.usuario.email}</dd>
            </div>

            <div>
              <dt>Matrícula</dt>
              <dd>{aluno.matricula}</dd>
            </div>

            <div>
              <dt>Status da matrícula</dt>
              <dd>
                <span
                  className={`${styles.status} ${
                    styles[`status${aluno.status}`]
                  }`}
                >
                  {rotulosStatus[aluno.status]}
                </span>
              </dd>
            </div>

            <div>
              <dt>CPF</dt>
              <dd>{aluno.cpf ?? 'Não informado'}</dd>
            </div>

            <div>
              <dt>Telefone</dt>
              <dd>{aluno.telefone ?? 'Não informado'}</dd>
            </div>

            <div>
              <dt>Nascimento</dt>
              <dd>{formatarData(aluno.dataNascimento)}</dd>
            </div>

            <div>
              <dt>Matriculado em</dt>
              <dd>{formatarData(aluno.matriculadoEm)}</dd>
            </div>

            {aluno.canceladoEm && (
              <div>
                <dt>Cancelado em</dt>
                <dd>{formatarData(aluno.canceladoEm)}</dd>
              </div>
            )}
          </dl>

                    <AlunoEditarDados
            key={`dados-${aluno.id}`}
            aluno={aluno}
          />

          <Link to={'/app/acompanhamento?aluno=' + aluno.id}>Ver tarefas deste aluno</Link>
          <AtivacaoAluno key={`ativacao-${aluno.id}`} alunoId={aluno.id} />

          <FormularioStatusAluno
            key={aluno.id}
            alunoId={aluno.id}
            statusAtual={aluno.status}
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

function FormularioStatusAluno({
  alunoId,
  statusAtual,
}: {
  alunoId: string
  statusAtual: StatusAluno
}) {
  const queryClient = useQueryClient()
  const { sessao } = useAuth()
  const detalhesQueryKey = ['aluno-detalhes', sessao?.usuario.id, sessao?.academiaAtual.id, alunoId]
  const [novoStatus, setNovoStatus] =
    useState<StatusAluno>(statusAtual)

  const alteracao = useMutation({
    mutationFn: (status: StatusAluno) =>
      atualizarStatusAluno(alunoId, { status }),

    onSuccess: async (dados) => {
      queryClient.setQueryData(
        detalhesQueryKey,
        dados,
      )

      await queryClient.invalidateQueries({
        queryKey: ['alunos'],
      })
    },
  })

  function salvar() {
    if (
      novoStatus === statusAtual ||
      alteracao.isPending
    ) {
      return
    }

    const confirmou = window.confirm(
      `Alterar o status da matrícula de ${
        rotulosStatus[statusAtual]
      } para ${rotulosStatus[novoStatus]}?`,
    )

    if (confirmou) {
      alteracao.mutate(novoStatus)
    }
  }

  return (
    <form
      className={styles.statusForm}
      onSubmit={(event) => {
        event.preventDefault()
        salvar()
      }}
    >
      <label htmlFor="novo-status-aluno">
        Alterar status da matrícula
      </label>

      <div className={styles.statusControls}>
        <select
          id="novo-status-aluno"
          value={novoStatus}
          disabled={alteracao.isPending}
          onChange={(event) => {
            const valor = event.target.value

            if (
              valor === 'ATIVO' ||
              valor === 'TRANCADO' ||
              valor === 'CANCELADO'
            ) {
              setNovoStatus(valor)
              alteracao.reset()
            }
          }}
        >
          <option value="ATIVO">Ativo</option>
          <option value="TRANCADO">Trancado</option>
          <option value="CANCELADO">Cancelado</option>
        </select>

        <button
          type="submit"
          className={styles.primaryButton}
          disabled={
            alteracao.isPending ||
            novoStatus === statusAtual
          }
        >
          {alteracao.isPending
            ? 'Salvando...'
            : 'Salvar status'}
        </button>
      </div>

      {alteracao.isError && (
        <div className={styles.formError} role="alert">
          {alteracao.error instanceof ApiError
            ? alteracao.error.message
            : 'Não foi possível alterar o status. Tente novamente.'}
        </div>
      )}

      {alteracao.isSuccess && (
        <p className={styles.statusSuccess} role="status">
          Status atualizado com sucesso.
        </p>
      )}
    </form>
  )
}

function AtivacaoAluno({ alunoId }: { alunoId: string }) {
  const [codigo, setCodigo] = useState<Awaited<ReturnType<typeof gerarAtivacaoAluno>> | null>(null)
  const [pendente, setPendente] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)

  async function gerar() {
    if (pendente) return

    setPendente(true)
    setErro(null)
    setCopiado(false)
    try {
      setCodigo(await gerarAtivacaoAluno(alunoId))
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : 'Não foi possível gerar o código.')
    } finally {
      setPendente(false)
    }
  }

  async function copiar() {
    if (!codigo) return
    setErro(null)
    try {
      await navigator.clipboard.writeText(codigo.codigo)
      setCopiado(true)
    } catch {
      setErro('Selecione o código no campo para copiar manualmente.')
    }
  }

  return (
    <section className={styles.editSection} aria-labelledby="titulo-ativacao-aluno">
      <div>
        <h3 id="titulo-ativacao-aluno" className={styles.editTitle}>Primeiro acesso ao app</h3>
        <p className={styles.editHint}>
          Entregue o código ao aluno para ele ativar o acesso. O código vale por 24 horas
          e a emissão de um novo invalida o anterior.
        </p>
      </div>

      <button
        type="button"
        className={styles.primaryButton}
        disabled={pendente}
        onClick={() => void gerar()}
      >
        {pendente ? 'Gerando…' : codigo ? 'Gerar novo código' : 'Gerar código de ativação'}
      </button>

      {codigo && (
        <>
          <div className={styles.formGrid}>
            <label className={styles.fullField}>
              <span>Código de uso único</span>
              <input
                readOnly
                value={codigo.codigo}
                onFocus={(event) => event.currentTarget.select()}
              />
            </label>
          </div>
          <p className={styles.editHint}>
            Válido até {new Intl.DateTimeFormat('pt-BR', {
              dateStyle: 'short',
              timeStyle: 'short',
            }).format(new Date(codigo.expiraEm))}
          </p>
          <button
            type="button"
            className={styles.cancelButton}
            disabled={pendente}
            onClick={() => void copiar()}
          >
            Copiar código
          </button>
          {copiado && <p role="status" className={styles.statusSuccess}>Código copiado.</p>}
        </>
      )}
      {erro && <p role="alert" className={styles.formError}>{erro}</p>}
    </section>
  )
}
