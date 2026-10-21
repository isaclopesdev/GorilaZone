import {
  useQuery,
} from '@tanstack/react-query'
import {
  Banknote,
  CalendarCheck,
  RefreshCw,
  UsersRound,
  WalletCards,
} from 'lucide-react'
import {
  useState,
} from 'react'

import {
  buscarRelatorioFinanceiro,
  buscarRelatorioFrequencia,
} from '../services/relatorios.service'

import styles from './relatorios-page.module.css'

function moeda(
  centavos: number,
) {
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

export function RelatoriosPage() {
  const [
    dataInicio,
    setDataInicio,
  ] = useState('')

  const [
    dataFim,
    setDataFim,
  ] = useState('')

  const financeiro =
    useQuery({
      queryKey: [
        'relatorio-financeiro',
        dataInicio,
        dataFim,
      ],

      queryFn: () =>
        buscarRelatorioFinanceiro(
          dataInicio || undefined,
          dataFim || undefined,
        ),
    })

  const frequencia =
    useQuery({
      queryKey: [
        'relatorio-frequencia',
        dataInicio,
        dataFim,
      ],

      queryFn: () =>
        buscarRelatorioFrequencia(
          dataInicio || undefined,
          dataFim || undefined,
        ),
    })

  if (
    financeiro.isLoading ||
    frequencia.isLoading
  ) {
    return (
      <div className={styles.loading}>
        <RefreshCw size={28} />
      </div>
    )
  }

  const financeiroDados =
    financeiro.data

  const frequenciaDados =
    frequencia.data

  return (
    <div className={styles.page}>
      <header>
        <span className={styles.eyebrow}>
          Inteligência operacional
        </span>

        <h1>Relatórios</h1>

        <p>
          Consolide dados financeiros
          e de frequência da academia.
        </p>
      </header>

      <section className={styles.period}>
        <label>
          <span>Início</span>

          <input
            type="date"
            value={dataInicio}
            onChange={(event) =>
              setDataInicio(
                event.target.value,
              )
            }
          />
        </label>

        <label>
          <span>Fim</span>

          <input
            type="date"
            value={dataFim}
            onChange={(event) =>
              setDataFim(
                event.target.value,
              )
            }
          />
        </label>
      </section>

      {financeiroDados && (
        <>
          <h2 className={styles.sectionTitle}>
            Financeiro
          </h2>

          <section className={styles.metrics}>
            <article>
              <Banknote size={20} />

              <span>Receita</span>

              <strong>
                {moeda(
                  financeiroDados
                    .resumo
                    .receitaCentavos,
                )}
              </strong>
            </article>

            <article>
              <WalletCards size={20} />

              <span>Pagamentos</span>

              <strong>
                {
                  financeiroDados
                    .resumo
                    .pagamentosConfirmados
                }
              </strong>
            </article>

            <article>
              <UsersRound size={20} />

              <span>Pendências</span>

              <strong>
                {
                  financeiroDados
                    .resumo
                    .mensalidadesPendentes
                }
              </strong>
            </article>
          </section>
        </>
      )}

      {frequenciaDados && (
        <>
          <h2 className={styles.sectionTitle}>
            Frequência
          </h2>

          <section className={styles.metrics}>
            <article>
              <CalendarCheck size={20} />

              <span>Total de presenças</span>

              <strong>
                {
                  frequenciaDados
                    .resumo
                    .totalPresencas
                }
              </strong>
            </article>

            <article>
              <UsersRound size={20} />

              <span>
                Alunos presentes
              </span>

              <strong>
                {
                  frequenciaDados
                    .resumo
                    .alunosComPresenca
                }
              </strong>
            </article>

            <article>
              <CalendarCheck size={20} />

              <span>Participação</span>

              <strong>
                {
                  frequenciaDados
                    .resumo
                    .participacaoPercentual
                }
                %
              </strong>
            </article>
          </section>

          <section className={styles.panel}>
            <h2>
              Alunos mais frequentes
            </h2>

            <div className={styles.ranking}>
              {frequenciaDados
                .alunosMaisFrequentes
                .map(
                  (aluno, indice) => (
                    <div key={aluno.id}>
                      <strong>
                        #{indice + 1}
                      </strong>

                      <span>
                        {aluno.nome}
                      </span>

                      <small>
                        {aluno.matricula}
                      </small>

                      <b>
                        {aluno.presencas}{' '}
                        presenças
                      </b>
                    </div>
                  ),
                )}
            </div>
          </section>
        </>
      )}
    </div>
  )
}