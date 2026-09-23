import {
  ArrowRight,
  BellRing,
  ChartNoAxesCombined,
  Dumbbell,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import logoGorilaZone from '@/assets/logo_gorilazone.png'

import styles from './home-page.module.css'

export function HomePage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <Link className={styles.brand} to="/">
            <img src={logoGorilaZone} alt="" />

            <span>GORILAZONE</span>
          </Link>

          <nav
            className={styles.navigation}
            aria-label="Navegação principal"
          >
            <a href="#produto">Produto</a>
            <a href="#recursos">Recursos</a>
            <a href="#integracao">Web + Mobile</a>
          </nav>

          <div className={styles.headerActions}>
            <Link
              className={styles.loginLink}
              to="/login"
            >
              Entrar
            </Link>

            <Link
  className={styles.headerCta}
  to="/contato"
>
  Solicitar demonstração
</Link>
          </div>
        </div>
      </header>

      <main>
        <section
          className={styles.hero}
          id="produto"
        >
          <div className={styles.heroGlow} />

          <div className={styles.heroContent}>
            <div className={styles.heroCopy}>
              <div className={styles.badge}>
                Plataforma SaaS para academias
              </div>

              <h1>
                Gestão eficiente.
                <br />
                Alunos mais
                <span> engajados.</span>
              </h1>

              <p>
                Centralize a operação da academia, conecte
                sua equipe e acompanhe a evolução dos alunos
                em uma plataforma integrada entre Web e
                Mobile.
              </p>

              <div className={styles.heroActions}>
                <Link
  className={styles.primaryButton}
  to="/contato"
>
  Solicitar demonstração
  <ArrowRight size={18} />
</Link>

                <Link
                  className={styles.secondaryButton}
                  to="/login"
                >
                  Acessar o painel
                </Link>
              </div>

              <div className={styles.heroDetails}>
                <span>Gestão centralizada</span>
                <span>Comunicação integrada</span>
                <span>Foco em retenção</span>
              </div>
            </div>

            <div
              className={styles.productPreview}
              aria-label="Prévia do painel GorilaZone"
            >
              <div className={styles.previewHeader}>
                <div className={styles.windowControls}>
                  <span />
                  <span />
                  <span />
                </div>

                <small>Dados demonstrativos</small>
              </div>

              <div className={styles.previewBody}>
                <aside className={styles.previewSidebar}>
                  <img src={logoGorilaZone} alt="" />

                  <span className={styles.activeMenu} />
                  <span />
                  <span />
                  <span />
                  <span />
                </aside>

                <div className={styles.previewContent}>
                  <div className={styles.previewTitle}>
                    <div>
                      <small>Visão geral</small>
                      <strong>Bom dia, gestor</strong>
                    </div>

                    <div className={styles.avatar}>
                      GZ
                    </div>
                  </div>

                  <div className={styles.metrics}>
                    <article>
                      <UsersRound size={20} />
                      <span>Alunos ativos</span>
                      <strong>286</strong>
                    </article>

                    <article>
                      <Dumbbell size={20} />
                      <span>Treinos ativos</span>
                      <strong>174</strong>
                    </article>

                    <article>
                      <BellRing size={20} />
                      <span>Precisam de atenção</span>
                      <strong>18</strong>
                    </article>
                  </div>

                  <div className={styles.previewGrid}>
                    <article className={styles.chartCard}>
                      <div>
                        <span>Frequência semanal</span>
                        <strong>Movimentação</strong>
                      </div>

                      <div className={styles.chart}>
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </div>
                    </article>

                    <article className={styles.alertCard}>
                      <ChartNoAxesCombined size={23} />

                      <div>
                        <span>Retenção de alunos</span>
                        <strong>
                          Acompanhamento ativo
                        </strong>
                        <small>
                          Identifique quedas de frequência
                          antes do abandono.
                        </small>
                      </div>
                    </article>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          className={styles.resources}
          id="recursos"
        >
          <div className={styles.sectionHeading}>
            <span>UMA PLATAFORMA, TODA A OPERAÇÃO</span>

            <h2>
              Tecnologia para quem administra e para quem
              treina
            </h2>

            <p>
              Cada área da GorilaZone foi pensada para
              resolver uma etapa real da rotina da academia.
            </p>
          </div>

          <div className={styles.resourceGrid}>
            <article>
              <UsersRound size={25} />

              <h3>Gestão centralizada</h3>

              <p>
                Alunos, professores, planos, pagamentos e
                frequência organizados no mesmo sistema.
              </p>
            </article>

            <article>
              <Dumbbell size={25} />

              <h3>Treinos conectados</h3>

              <p>
                O professor monta a ficha pelo Web e o aluno
                acompanha e registra tudo pelo aplicativo.
              </p>
            </article>

            <article>
              <BellRing size={25} />

              <h3>Engajamento e retenção</h3>

              <p>
                Comunicação direta e alertas para identificar
                alunos com queda de frequência.
              </p>
            </article>
          </div>
        </section>

        <section
          className={styles.integration}
          id="integracao"
        >
          <div>
            <span>WEB + MOBILE</span>

            <h2>
              A equipe gerencia.
              <br />
              O aluno evolui.
            </h2>
          </div>

          <p>
            Informações registradas no painel da academia
            chegam ao aplicativo do aluno, enquanto treinos,
            frequência e evolução retornam para a equipe
            acompanhar.
          </p>
        </section>
      </main>
    </div>
  )
}