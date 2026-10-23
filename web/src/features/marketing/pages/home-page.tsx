import {
  Activity,
  ArrowRight,
  BellRing,
  CalendarCheck,
  ChartNoAxesCombined,
  ChevronDown,
  CreditCard,
  Dumbbell,
  QrCode,
  ShieldAlert,
  Smartphone,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import homeHero from '@/assets/home/home-hero-gorilazone.png'
import logoGorilaZone from '@/assets/logo_gorilazone.png'

import styles from './home-page.module.css'

export function HomePage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <Link
            className={styles.brand}
            to="/"
            aria-label="GorilaZone"
          >
            <img
              src={logoGorilaZone}
              alt=""
            />

            <span>GORILAZONE</span>
          </Link>

          <nav
            className={styles.navigation}
            aria-label="Navegação principal"
          >
            <a href="#plataforma">
              Plataforma
            </a>

            <a href="#recursos">
              Recursos
            </a>

            <a href="#inteligencia">
              Inteligência
            </a>

            <a href="#ecossistema">
              Ecossistema
            </a>
          </nav>

          <div className={styles.headerActions}>
            <Link
              className={styles.loginLink}
              to="/login"
            >
              Área de gestão
            </Link>

            <Link
              className={styles.headerCta}
              to="/contato"
            >
              Conhecer solução

              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className={styles.hero}>
  <div className={styles.heroMedia}>
    <img
      src={homeHero}
      alt="Profissional acompanhando aluno durante o treino"
    />

    <div className={styles.heroOverlay} />
    <div className={styles.heroOrangeGlow} />
  </div>

  <div className={styles.heroNoise} />

  <div className={styles.heroContent}>
    <div className={styles.heroCopy}>
      <span className={styles.heroTag}>
        Gestão inteligente para academias
      </span>

      <h1>
        Sua academia.
        <br />

        Mais forte.
        <br />

        <strong>
          Mais conectada.
        </strong>
      </h1>

      <p>
        Alunos, treinos, pagamentos e gestão em um só lugar.
      </p>

      <div className={styles.heroActions}>
        <Link
          className={styles.primaryButton}
          to="/contato"
        >
          Conhecer a plataforma

          <ArrowRight size={18} />
        </Link>

        <a
          className={styles.heroTextLink}
          href="#recursos"
        >
          Ver recursos

          <ArrowRight size={17} />
        </a>
      </div>
    </div>

    <aside className={styles.heroSideInfo}>
      <strong className={styles.heroSideTitle}>
        Tudo conectado
      </strong>

      <div>
        <ChartNoAxesCombined size={20} />

        <span>
          Gestão da academia
        </span>

        <ArrowRight size={15} />
      </div>

      <div>
        <Dumbbell size={20} />

        <span>
          Treino do aluno
        </span>

        <ArrowRight size={15} />
      </div>

      <div>
        <UsersRound size={20} />

        <span>
          Acompanhamento
        </span>

        <ArrowRight size={15} />
      </div>
    </aside>
  </div>

  <a
    href="#plataforma"
    className={styles.scrollIndicator}
    aria-label="Conhecer a plataforma"
  >
    <span>DESCUBRA</span>

    <ChevronDown size={19} />
  </a>
</section>

        <section className={styles.marquee}>
          <div className={styles.marqueeTrack}>
            <span>ALUNOS</span>
            <i />
            <span>TREINOS</span>
            <i />
            <span>PAGAMENTOS</span>
            <i />
            <span>FREQUÊNCIA</span>
            <i />
            <span>AVALIAÇÕES</span>
            <i />
            <span>RETENÇÃO</span>
            <i />
            <span>RELATÓRIOS</span>
            <i />
            <span>ALUNOS</span>
            <i />
            <span>TREINOS</span>
            <i />
            <span>PAGAMENTOS</span>
          </div>
        </section>

        <section
          className={styles.platform}
          id="plataforma"
        >
          <div className={styles.sectionIntro}>
            <span>GORILAZONE</span>

            <h2>
              Toda a operação.
              <br />
              <strong>
                Em uma única zona.
              </strong>
            </h2>

            <p>
              Criamos uma plataforma para conectar as
              principais áreas da academia sem transformar
              a gestão em uma sequência de sistemas
              separados.
            </p>
          </div>

          <div
            className={styles.platformCards}
            id="recursos"
          >
            <article
              className={`${styles.featureCard} ${styles.featureCardLarge}`}
            >
              <div className={styles.featureIcon}>
                <UsersRound size={26} />
              </div>

              <span>GESTÃO</span>

              <h3>
                Sua academia organizada.
              </h3>

              <p>
                Centralize alunos, equipe, planos e
                matrículas em uma operação mais simples.
              </p>

              <div className={styles.featureStats}>
                <div>
                  <strong>286</strong>
                  <small>alunos ativos</small>
                </div>

                <div>
                  <strong>03</strong>
                  <small>planos ativos</small>
                </div>
              </div>
            </article>

            <article className={styles.featureCard}>
              <div className={styles.featureIcon}>
                <Dumbbell size={25} />
              </div>

              <span>PERFORMANCE</span>

              <h3>
                Treino e evolução conectados.
              </h3>

              <p>
                Professores montam fichas e acompanham a
                evolução física dos alunos.
              </p>
            </article>

            <article className={styles.featureCard}>
              <div className={styles.featureIcon}>
                <CreditCard size={25} />
              </div>

              <span>FINANCEIRO</span>

              <h3>
                Mais controle.
                Menos improviso.
              </h3>

              <p>
                Planos, pagamentos e pendências organizados
                dentro da mesma plataforma.
              </p>
            </article>

            <article className={styles.featureCard}>
              <div className={styles.featureIcon}>
                <CalendarCheck size={25} />
              </div>

              <span>OPERAÇÃO</span>

              <h3>
                Saiba quem está presente.
              </h3>

              <p>
                Check-in manual e QR Code conectados ao
                histórico de frequência.
              </p>
            </article>
          </div>
        </section>

        <section
          className={styles.productSection}
          id="inteligencia"
        >
          <div className={styles.productHeader}>
            <div>
              <span>
                DECISÕES MAIS INTELIGENTES
              </span>

              <h2>
                Veja o que está acontecendo
                <br />

                <strong>
                  antes que vire um problema.
                </strong>
              </h2>
            </div>

            <p>
              O GorilaZone transforma dados da rotina da
              academia em uma visão clara da operação.
            </p>
          </div>

          <div className={styles.dashboardShowcase}>
            <div className={styles.browserTop}>
              <div>
                <i />
                <i />
                <i />
              </div>

              <span>
                app.gorilazone.com
              </span>
            </div>

            <div className={styles.dashboard}>
              <aside>
                <img
                  src={logoGorilaZone}
                  alt=""
                />

                <span className={styles.menuActive} />
                <span />
                <span />
                <span />
                <span />
                <span />
              </aside>

              <div className={styles.dashboardContent}>
                <header>
                  <div>
                    <span>
                      VISÃO GERAL
                    </span>

                    <h3>
                      Sua academia hoje
                    </h3>
                  </div>

                  <div className={styles.dashboardAvatar}>
                    GZ
                  </div>
                </header>

                <div className={styles.dashboardMetrics}>
                  <article>
                    <UsersRound size={19} />

                    <span>
                      Alunos ativos
                    </span>

                    <strong>
                      286
                    </strong>

                    <small>
                      +12 este mês
                    </small>
                  </article>

                  <article>
                    <CalendarCheck size={19} />

                    <span>
                      Presenças hoje
                    </span>

                    <strong>
                      74
                    </strong>

                    <small>
                      movimento atual
                    </small>
                  </article>

                  <article>
                    <CreditCard size={19} />

                    <span>
                      Receita no mês
                    </span>

                    <strong>
                      R$ 28,4k
                    </strong>

                    <small>
                      pagamentos confirmados
                    </small>
                  </article>

                  <article>
                    <ShieldAlert size={19} />

                    <span>
                      Precisam de atenção
                    </span>

                    <strong>
                      18
                    </strong>

                    <small>
                      retenção preventiva
                    </small>
                  </article>
                </div>

                <div className={styles.dashboardLower}>
                  <article className={styles.graphCard}>
                    <div>
                      <span>
                        PRESENÇAS
                      </span>

                      <strong>
                        Movimento semanal
                      </strong>
                    </div>

                    <div className={styles.graph}>
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </div>
                  </article>

                  <article className={styles.riskCard}>
                    <div className={styles.riskHeading}>
                      <ShieldAlert size={20} />

                      <span>
                        RETENÇÃO
                      </span>
                    </div>

                    <strong>
                      Alunos em atenção
                    </strong>

                    <div className={styles.riskPerson}>
                      <div>
                        BR
                      </div>

                      <span>
                        Bruno Lima
                        <small>
                          22 dias sem frequência
                        </small>
                      </span>

                      <b>
                        ALTO
                      </b>
                    </div>

                    <div className={styles.riskPerson}>
                      <div>
                        CM
                      </div>

                      <span>
                        Carlos Mendes
                        <small>
                          queda de frequência
                        </small>
                      </span>

                      <b>
                        MÉDIO
                      </b>
                    </div>
                  </article>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.retention}>
          <div className={styles.retentionVisual}>
            <span className={styles.bigNumber}>
              100
            </span>

            <div className={styles.scoreCard}>
              <ShieldAlert size={28} />

              <span>
                SCORE DE RISCO
              </span>

              <strong>
                78
              </strong>

              <small>
                Atenção recomendada
              </small>
            </div>
          </div>

          <div className={styles.retentionCopy}>
            <span>
              RETENÇÃO
            </span>

            <h2>
              Perceba o afastamento
              <br />

              <strong>
                antes do cancelamento.
              </strong>
            </h2>

            <p>
              Frequência, atividade recente e histórico do
              aluno ajudam a equipe a identificar sinais de
              afastamento com antecedência.
            </p>

            <div className={styles.retentionItems}>
              <div>
                <Activity size={19} />

                Frequência recente
              </div>

              <div>
                <Dumbbell size={19} />

                Treinos concluídos
              </div>

              <div>
                <ChartNoAxesCombined size={19} />

                Indicadores transparentes
              </div>
            </div>
          </div>
        </section>

        <section
          className={styles.ecosystem}
          id="ecossistema"
        >
          <div className={styles.ecosystemCopy}>
            <span>
              UM ECOSSISTEMA EM EVOLUÇÃO
            </span>

            <h2>
              Gestão para a equipe.
              <br />

              <strong>
                Experiência para o aluno.
              </strong>
            </h2>

            <p>
              A plataforma Web concentra a gestão da
              academia enquanto a experiência Mobile foi
              pensada para acompanhar o aluno durante sua
              jornada.
            </p>

            <div className={styles.mobileFeatures}>
              <div>
                <Dumbbell size={20} />

                <span>
                  <strong>
                    Treino do dia
                  </strong>

                  Fichas e evolução.
                </span>
              </div>

              <div>
                <QrCode size={20} />

                <span>
                  <strong>
                    Acesso por QR
                  </strong>

                  Entrada simples.
                </span>
              </div>

              <div>
                <BellRing size={20} />

                <span>
                  <strong>
                    Comunicação
                  </strong>

                  Academia e aluno conectados.
                </span>
              </div>
            </div>
          </div>

          <div className={styles.phoneArea}>
            <div className={styles.phoneGlow} />

            <div className={styles.phone}>
              <div className={styles.phoneTop} />

              <div className={styles.phoneScreen}>
                <img
                  src={logoGorilaZone}
                  alt=""
                />

                <span>
                  Bom treino, Ana.
                </span>

                <h3>
                  Treino A
                </h3>

                <div>
                  <Dumbbell size={22} />

                  <strong>
                    Superiores
                  </strong>

                  <small>
                    6 exercícios
                  </small>
                </div>

                <div>
                  <QrCode size={22} />

                  <strong>
                    Meu acesso
                  </strong>

                  <small>
                    QR Code
                  </small>
                </div>
              </div>
            </div>

            <Smartphone
              className={styles.phoneIcon}
              size={42}
            />
          </div>
        </section>

        <section className={styles.finalCta}>
          <span>
            MAIS CONTROLE. MAIS PRESENÇA. MAIS GORILAZONE.
          </span>

          <h2>
            Sua academia pode operar
            <br />

            <strong>
              em outro nível.
            </strong>
          </h2>

          <div>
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
              Acessar sistema
            </Link>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <Link
          className={styles.footerBrand}
          to="/"
        >
          <img
            src={logoGorilaZone}
            alt=""
          />

          <div>
            <strong>
              GORILAZONE
            </strong>

            <span>
              Gestão que acompanha sua evolução.
            </span>
          </div>
        </Link>

        <div>
          <span>
            Plataforma
          </span>

          <a href="#recursos">
            Recursos
          </a>

          <a href="#inteligencia">
            Inteligência
          </a>
        </div>

        <div>
          <span>
            Acesso
          </span>

          <Link to="/login">
            Área de gestão
          </Link>

          <Link to="/contato">
            Solicitar demonstração
          </Link>
        </div>

        <small>
          GorilaZone © 2026
        </small>
      </footer>
    </div>
  )
}