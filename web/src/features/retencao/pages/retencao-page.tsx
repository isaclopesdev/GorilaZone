import {
  keepPreviousData,
  useQuery,
} from '@tanstack/react-query'
import {
  AlertCircle,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react'
import {
  useState,
  type FormEvent,
} from 'react'

import { ApiError } from '@/core/http/api-error'

import {
  buscarRiscoAbandono,
} from '../services/retencao.service'

import type {
  NivelRisco,
} from '../types/retencao.types'

import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/context/auth.context'
import { papeisDirecao } from '@/core/auth/access-policy'
import styles from './retencao-page.module.css'

function erro(
  value: unknown,
) {
  return value instanceof ApiError
    ? value.message
    : 'Não foi possível carregar o relatório.'
}

export function RetencaoPage() {
  const { sessao } = useAuth()
  const direcao = sessao && papeisDirecao.includes(sessao.academiaAtual.papel)
  const [pagina, setPagina] =
    useState(1)

  const [
    buscaDigitada,
    setBuscaDigitada,
  ] = useState('')

  const [busca, setBusca] =
    useState('')

  const [nivel, setNivel] =
    useState<
      NivelRisco | ''
    >('')

  const consulta =
    useQuery({
      queryKey: [
        'retencao',
        pagina,
        nivel,
        busca,
      ],

      queryFn: () =>
        buscarRiscoAbandono(
          pagina,
          nivel || undefined,
          busca || undefined,
        ),

      placeholderData:
        keepPreviousData,
    })

  function pesquisar(
    event: FormEvent,
  ) {
    event.preventDefault()
    setPagina(1)
    setBusca(
      buscaDigitada.trim(),
    )
  }

  const dados =
    consulta.data

  return (
    <div className={styles.page}>
      <header>
        <span className={styles.eyebrow}>
          Retenção
        </span>

        <h1>
          Risco de abandono
        </h1>

        <p>
          Consulte sinais de atenção e fatores calculados por regras heurísticas para orientar o acompanhamento.
        </p>
      </header>

      {dados && (
        <section className={styles.summary}>
          <article>
            <span>Alto risco</span>
            <strong>{dados.resumo.alto}</strong>
          </article>

          <article>
            <span>Risco médio</span>
            <strong>{dados.resumo.medio}</strong>
          </article>

          <article>
            <span>Baixo risco</span>
            <strong>{dados.resumo.baixo}</strong>
          </article>

          <article>
            <span>Em atenção</span>
            <strong>{dados.resumo.emAtencao}</strong>
          </article>
        </section>
      )}

      <section className={styles.panel}>
        <div className={styles.filters}>
          <form
            className={styles.search}
            onSubmit={pesquisar}
          >
            <Search size={17} />

            <input
              value={buscaDigitada}
              placeholder="Buscar aluno, matrícula ou e-mail"
              onChange={(event) =>
                setBuscaDigitada(
                  event.target.value,
                )
              }
            />

            <button type="submit">
              Buscar
            </button>
          </form>

          <select
            value={nivel}
            onChange={(event) => {
              setPagina(1)

              setNivel(
                event.target
                  .value as
                  | NivelRisco
                  | '',
              )
            }}
          >
            <option value="">
              Todos os níveis
            </option>

            <option value="ALTO">
              Alto
            </option>

            <option value="MEDIO">
              Médio
            </option>

            <option value="BAIXO">
              Baixo
            </option>
          </select>
        </div>

        {consulta.isLoading ? (
          <div className={styles.state}>
            <RefreshCw
              size={25}
              className={styles.spinning}
            />
          </div>
        ) : consulta.isError ? (
          <div className={styles.state}>
            <AlertCircle size={28} />
            <strong>
              {erro(consulta.error)}
            </strong>
          </div>
        ) : (
          <div className={styles.cards}>
            {dados?.alunos.map(
              (item) => (
                <article
                  key={item.aluno.id}
                  className={styles.card}
                >
                  <header>
                    <div>
                      <strong>
                        {item.aluno.nome}
                      </strong>

                      <span>
                        {item.aluno.matricula}
                      </span>
                    </div>

                    <span
                      className={`${styles.badge} ${
                        styles[
                          `risk${item.nivel}`
                        ]
                      }`}
                    >
                      {item.nivel}
                    </span>
                  </header>

                  <div className={styles.score}>
                    <ShieldAlert size={22} />

                    <strong>
                      {item.score}/100
                    </strong>
                  </div>

                  <div className={styles.stats}>
                    <div>
                      <span>
                        Dias sem frequência
                      </span>

                      <strong>
                        {item.diasSemFrequencia ??
                          0}
                      </strong>
                    </div>

                    <div>
                      <span>
                        Frequências 30d
                      </span>

                      <strong>
                        {
                          item.frequenciasUltimos30Dias
                        }
                      </strong>
                    </div>

                    <div>
                      <span>
                        Treinos 30d
                      </span>

                      <strong>
                        {
                          item.treinosConcluidosUltimos30Dias
                        }
                      </strong>
                    </div>
                  </div>

                  <div className={styles.reasons}>
                    {item.motivos.map(
                      (motivo) => (
                        <span key={motivo}>
                          {motivo}
                        </span>
                      ),
                    )}
                  </div>
                  <Link to={'/app/acompanhamento?aluno=' + item.aluno.id + (direcao && item.nivel !== 'BAIXO' ? '&origem=RETENCAO' : '')}>
                    {direcao && item.nivel !== 'BAIXO' ? 'Acompanhar este alerta' : 'Ver tarefas do aluno'}
                  </Link>
                </article>
              ),
            )}
          </div>
        )}
      </section>
    </div>
  )
}
