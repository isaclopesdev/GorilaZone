import {
  Activity,
  ArrowRight,
  BellRing,
  CalendarCheck,
  ChartNoAxesCombined,
  CreditCard,
  Dumbbell,
  QrCode,
  ShieldAlert,
  Smartphone,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import dashboardNotebook from '@/assets/home/dashboard-notebook.png'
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

            <a href="#retencao">
              Retenção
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
          </div>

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
                Alunos, treinos, pagamentos e gestão
                em um só lugar.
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
                  className={styles.textLink}
                  href="#plataforma"
                >
                  Ver o produto

                  <ArrowRight size={17} />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section
          className={styles.marquee}
          aria-label="Recursos da plataforma"
        >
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
          <div className={styles.platformHeading}>
            <span>
              PRODUTO REAL
            </span>

            <h2>
              Toda a operação.
              <br />

              <strong>
                Em uma única zona.
              </strong>
            </h2>

            <p>
              Uma visão clara do que acontece
              na sua academia.
            </p>
          </div>

          <div className={styles.platformNotebook}>
            <img
              src={dashboardNotebook}
              alt="Dashboard real do GorilaZone exibido em notebook"
            />
          </div>

          <div className={styles.productProof}>
            <div>
              <ChartNoAxesCombined size={20} />

              <span>
                <strong>
                  Gestão centralizada
                </strong>

                Alunos, planos e operação conectados.
              </span>
            </div>

            <div>
              <Activity size={20} />

              <span>
                <strong>
                  Visão da rotina
                </strong>

                Indicadores para acompanhar a academia.
              </span>
            </div>

            <div>
              <ShieldAlert size={20} />

              <span>
                <strong>
                  Retenção preventiva
                </strong>

                Sinais de atenção antes do cancelamento.
              </span>
            </div>
          </div>
        </section>

        <section
          className={styles.features}
          id="recursos"
        >
          <div className={styles.featuresHeading}>
            <span>
              O ESSENCIAL, CONECTADO
            </span>

            <h2>
              Menos sistemas.
              <br />

              <strong>
                Mais controle.
              </strong>
            </h2>
          </div>

          <div className={styles.featureGrid}>
            <article>
              <UsersRound size={25} />

              <span>GESTÃO</span>

              <h3>
                Alunos e equipe.
              </h3>

              <p>
                Cadastros, matrículas e operação
                organizados em um só lugar.
              </p>
            </article>

            <article>
              <Dumbbell size={25} />

              <span>PERFORMANCE</span>

              <h3>
                Treino e evolução.
              </h3>

              <p>
                Professores acompanham a jornada
                do aluno de forma integrada.
              </p>
            </article>

            <article>
              <CreditCard size={25} />

              <span>FINANCEIRO</span>

              <h3>
                Pagamentos claros.
              </h3>

              <p>
                Planos, mensalidades e pendências
                dentro da mesma operação.
              </p>
            </article>
          </div>
        </section>

        <section
          className={styles.retention}
          id="retencao"
        >
          <div className={styles.retentionVisual}>
            <div className={styles.riskPanel}>
              <div className={styles.riskPanelHeader}>
                <ShieldAlert size={25} />

                <span>
                  RETENÇÃO
                </span>
              </div>

              <strong>
                3
              </strong>

              <p>
                alunos precisam
                de atenção
              </p>

              <div className={styles.riskLevels}>
                <div>
                  <span>ALTO</span>
                  <strong>2</strong>
                </div>

                <div>
                  <span>MÉDIO</span>
                  <strong>1</strong>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.retentionCopy}>
            <span>
              RETENÇÃO PREVENTIVA
            </span>

            <h2>
              Perceba o afastamento
              <br />

              <strong>
                antes do cancelamento.
              </strong>
            </h2>

            <p>
              Frequência e atividade recente ajudam
              a equipe a identificar quem precisa
              de atenção.
            </p>

            <div className={styles.retentionItems}>
              <div>
                <CalendarCheck size={18} />
                Frequência recente
              </div>

              <div>
                <Dumbbell size={18} />
                Atividade nos treinos
              </div>

              <div>
                <ChartNoAxesCombined size={18} />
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
              WEB + MOBILE
            </span>

            <h2>
              Gestão para a equipe.
              <br />

              <strong>
                Experiência para o aluno.
              </strong>
            </h2>

            <p>
              A operação fica na Web.
              A jornada acompanha o aluno no Mobile.
            </p>

            <div className={styles.mobileFeatures}>
              <div>
                <Dumbbell size={19} />

                <span>
                  <strong>
                    Treino
                  </strong>

                  Fichas e evolução
                </span>
              </div>

              <div>
                <QrCode size={19} />

                <span>
                  <strong>
                    QR Code
                  </strong>

                  Acesso rápido
                </span>
              </div>

              <div>
                <BellRing size={19} />

                <span>
                  <strong>
                    Comunicação
                  </strong>

                  Academia conectada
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

                <small>
                  OLÁ, ANA
                </small>

                <h3>
                  Seu treino
                </h3>

                <div>
                  <Dumbbell size={21} />

                  <strong>
                    Treino A
                  </strong>

                  <span>
                    Superiores
                  </span>
                </div>

                <div>
                  <QrCode size={21} />

                  <strong>
                    Meu acesso
                  </strong>

                  <span>
                    QR Code
                  </span>
                </div>
              </div>
            </div>

            <Smartphone
              className={styles.phoneIcon}
              size={38}
            />
          </div>
        </section>

        <section className={styles.finalCta}>
          <span>
            GORILAZONE
          </span>

          <h2>
            Sua academia.
            <br />

            <strong>
              Melhor conectada.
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
              Gestão inteligente para academias.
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

          <a href="#retencao">
            Retenção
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
            Demonstração
          </Link>
        </div>

        <small>
          GorilaZone © 2026
        </small>
      </footer>
    </div>
  )
}