import {
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'

import { ApiError } from '@/core/http/api-error'
import { useAuth } from '@/features/auth/context/auth.context'

import { atualizarDadosAluno } from '../services/alunos.service'
import type {
  AlunoDetalhado,
  AtualizarDadosAlunoDados,
} from '../types/aluno.types'

import styles from '../pages/alunos-page.module.css'

type AlunoEditarDadosProps = {
  aluno: AlunoDetalhado
}

function somenteNumeros(valor: string): string {
  return valor.replace(/\D/g, '')
}

export function AlunoEditarDados({
  aluno,
}: AlunoEditarDadosProps) {
  const queryClient = useQueryClient()
  const { sessao } = useAuth()
  const detalhesQueryKey = ['aluno-detalhes', sessao?.usuario.id, sessao?.academiaAtual.id, aluno.id]

  const [editando, setEditando] = useState(false)
  const [cpf, setCpf] = useState('')
  const [telefone, setTelefone] = useState('')
  const [dataNascimento, setDataNascimento] =
    useState('')

  const edicao = useMutation({
    mutationFn: (dados: AtualizarDadosAlunoDados) =>
      atualizarDadosAluno(aluno.id, dados),

    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: detalhesQueryKey,
        exact: true,
      })
    },

    onSuccess: async (dados) => {
      queryClient.setQueryData(
        detalhesQueryKey,
        dados,
      )

      setEditando(false)

      await queryClient.invalidateQueries({
        queryKey: ['alunos'],
      })
    },
  })

  function abrirEdicao() {
    setCpf(aluno.cpf ?? '')
    setTelefone(aluno.telefone ?? '')
    setDataNascimento(
      aluno.dataNascimento?.slice(0, 10) ?? '',
    )

    edicao.reset()
    setEditando(true)
  }

  function cancelarEdicao() {
    if (edicao.isPending) {
      return
    }

    edicao.reset()
    setEditando(false)
  }

  const cpfNormalizado = somenteNumeros(cpf)
  const telefoneNormalizado = somenteNumeros(telefone)

  const cpfAlterado =
    cpfNormalizado !== (aluno.cpf ?? '')

  const telefoneAlterado =
    telefoneNormalizado !== (aluno.telefone ?? '')

  const nascimentoAlterado =
    dataNascimento !==
    (aluno.dataNascimento?.slice(0, 10) ?? '')

  const possuiAlteracoes =
    cpfAlterado ||
    telefoneAlterado ||
    nascimentoAlterado

  function salvar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!possuiAlteracoes || edicao.isPending) {
      return
    }

    const dados: AtualizarDadosAlunoDados = {}

    if (cpfAlterado) {
      dados.cpf = cpfNormalizado || null
    }

    if (telefoneAlterado) {
      dados.telefone = telefoneNormalizado || null
    }

    if (nascimentoAlterado) {
      dados.dataNascimento = dataNascimento || null
    }

    edicao.mutate(dados)
  }

  if (!editando) {
    return (
      <section
        className={styles.editSection}
        aria-label="Edição dos dados cadastrais"
      >
        <button
          type="button"
          className={styles.cancelButton}
          disabled={edicao.isPending}
          onClick={abrirEdicao}
        >
          Editar dados cadastrais
        </button>

        {edicao.isSuccess && (
          <p
            className={styles.statusSuccess}
            role="status"
          >
            Dados atualizados com sucesso.
          </p>
        )}
      </section>
    )
  }

  return (
    <section
      className={styles.editSection}
      aria-labelledby="titulo-editar-dados"
    >
      <div>
        <h3
          id="titulo-editar-dados"
          className={styles.editTitle}
        >
          Editar dados cadastrais
        </h3>

        <p className={styles.editHint}>
          Para remover uma informação, deixe o campo
          em branco e salve.
        </p>
      </div>

      <form onSubmit={salvar}>
        <div className={styles.formGrid}>
          <label>
            <span>CPF</span>
            <input
              type="text"
              inputMode="numeric"
              maxLength={14}
              placeholder="000.000.000-00"
              value={cpf}
              disabled={edicao.isPending}
              onChange={(event) =>
                setCpf(event.target.value)
              }
            />
          </label>

          <label>
            <span>Telefone</span>
            <input
              type="tel"
              autoComplete="tel"
              maxLength={25}
              placeholder="(11) 99999-9999"
              value={telefone}
              disabled={edicao.isPending}
              onChange={(event) =>
                setTelefone(event.target.value)
              }
            />
          </label>

          <label className={styles.fullField}>
            <span>Data de nascimento</span>
            <input
              type="date"
              min="1900-01-01"
              max={new Date()
                .toISOString()
                .slice(0, 10)}
              value={dataNascimento}
              disabled={edicao.isPending}
              onChange={(event) =>
                setDataNascimento(event.target.value)
              }
            />
          </label>
        </div>

        {edicao.isError && (
          <div
            className={styles.formError}
            role="alert"
          >
            {edicao.error instanceof ApiError
              ? edicao.error.message
              : 'Não foi possível salvar os dados. Tente novamente.'}
          </div>
        )}

        <footer className={styles.formActions}>
          <button
            type="button"
            className={styles.cancelButton}
            disabled={edicao.isPending}
            onClick={cancelarEdicao}
          >
            Cancelar edição
          </button>

          <button
            type="submit"
            className={styles.primaryButton}
            disabled={
              edicao.isPending || !possuiAlteracoes
            }
          >
            {edicao.isPending
              ? 'Salvando...'
              : 'Salvar dados'}
          </button>
        </footer>
      </form>
    </section>
  )
}
