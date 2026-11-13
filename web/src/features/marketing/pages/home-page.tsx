import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import logo from '@/assets/logo_gorilazone.png'
import training from '@/assets/home/gorilazone-training-editorial.webp'
import coaching from '@/assets/home/gorilazone-coaching-editorial.webp'
import styles from './home-page.module.css'
const journeys = [
  { n: '01', title: 'A recepção organiza.', text: 'Do cadastro à mensalidade: alunos, planos, matrículas e pagamentos dentro da mesma operação.', tags: ['Alunos', 'Planos e matrículas', 'Financeiro'] },
  { n: '02', title: 'O professor acompanha.', text: 'Prescreva as fichas de treino e consulte avaliações e frequência para orientar o próximo passo.', tags: ['Treinos', 'Avaliações', 'Frequência'] },
  { n: '03', title: 'O aluno continua.', text: 'O aplicativo Android conecta o aluno aos treinos e à comunicação da academia.', tags: ['App Android', 'Treinos', 'Comunicação'] },
]
export function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeJourney, setActiveJourney] = useState(0)
  const journey = journeys[activeJourney]
  return (<div className={styles.page}>
    <a className={styles.skip} href="#conteudo">Pular para o conteúdo</a>
    <header className={styles.header}>
      <Link className={styles.brand} to="/" aria-label="GorilaZone, início">
        <img src={logo} alt="" width="42" height="42" />
        <span>GORILA<span>ZONE</span></span>
      </Link>
      <nav className={styles.nav + (menuOpen ? ' ' + styles.navOpen : '')} aria-label="Navegação principal">
        <a href="#plataforma" onClick={() => setMenuOpen(false)}>A plataforma</a>
        <a href="#acompanhamento" onClick={() => setMenuOpen(false)}>Acompanhamento</a>
        <a href="#perguntas" onClick={() => setMenuOpen(false)}>Dúvidas</a>
      </nav>
      <div className={styles.headerActions}>
        <Link className={styles.loginLink} to="/login">Entrar <ArrowUpRight size={15} /></Link>
        <Link className={styles.smallCta} to="/contato">Conhecer a GorilaZone <ArrowUpRight size={16} /></Link>
        <button className={styles.menuButton} type="button" aria-label={menuOpen ? 'Fechar navegação' : 'Abrir navegação'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      </div>
    </header>
    <main id="conteudo">
      <section className={styles.hero} aria-labelledby="hero-title">
        <img className={styles.heroPhoto} src={training} alt="Profissional da academia conversando com uma aluna durante o treino" width="1672" height="940" fetchPriority="high" />
        <div className={styles.heroShade} />
        <div className={styles.heroContent}>
          <p className={styles.eyebrow}><span /> GESTÃO PARA ACADEMIAS INDEPENDENTES</p>
          <h1 id="hero-title">SUA ACADEMIA.<br />CADA ALUNO.<br /><em>MAIS PERTO.</em></h1>
          <p className={styles.heroDescription}>A gestão no lugar. A equipe conectada.<br />E atenção a quem faz a academia acontecer.</p>
          <Link className={styles.primaryCta} to="/contato">Conhecer a plataforma <ArrowUpRight size={21} /></Link>
          <span className={styles.heroNote}>Painel web para a equipe. App Android para o aluno.</span>
        </div>
        <div className={styles.heroBottom}>
          <span>DA PRIMEIRA MATRÍCULA AO PRÓXIMO TREINO.</span>
          <a href="#plataforma" aria-label="Explorar a plataforma">
            <ArrowDown size={20} />
          </a>
          <span>GESTÃO. TREINO. CONTINUIDADE.</span>
        </div>
      </section>
      <section className={styles.platform} id="plataforma" aria-labelledby="platform-title">
        <div className={styles.sectionTop}>
          <p className={styles.eyebrow}>01 / UMA ROTINA CONECTADA</p>
          <span>Web + Android</span>
        </div>
        <div className={styles.sectionHeading}>
          <h2 id="platform-title">MENOS DISTÂNCIA.<br /><span>MAIS ACADEMIA.</span></h2>
          <p>Recepção, professores e alunos fazem parte da mesma história. Os dados também precisam fazer.</p>
        </div>
        <div className={styles.platformGrid}>
          <div className={styles.journeys} role="tablist" aria-label="Como a GorilaZone conecta a academia" aria-orientation="vertical">
            {journeys.map((item, i) => <button id={'journey-' + i} key={item.n} type="button" role="tab" tabIndex={activeJourney === i ? 0 : -1} aria-selected={activeJourney === i} aria-controls="journey-panel" className={styles.journey + (activeJourney === i ? ' ' + styles.journeyActive : '')} onClick={() => setActiveJourney(i)} onKeyDown={(event) => {
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                const next = (i + (event.key === 'ArrowDown' ? 1 : 2)) % journeys.length
                setActiveJourney(next)
                document.getElementById('journey-' + next)?.focus()
              }
            }}>
              <span>{item.n}</span>
              <strong>{item.title}</strong>
              <ArrowUpRight size={21} />
            </button>)}
            <div className={styles.journeyText} role="tabpanel" id="journey-panel" aria-labelledby={'journey-' + activeJourney} tabIndex={0}>
              <p>{journey.text}</p>
              <div>{journey.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
              <Link to="/contato">Ver como funciona <ArrowRight size={16} /></Link>
            </div>
          </div>
          <div className={styles.productFrame} aria-label="Exemplo ilustrativo de organização dos módulos da plataforma">
            <div className={styles.frameTop}>
              <span className={styles.windowDots}>
                <i />
                <i />
                <i />
              </span>
              <span>GORILAZONE / PLATAFORMA</span>
              <span className={styles.exampleLabel}>VISÃO ILUSTRATIVA</span>
            </div>
            <div className={styles.miniApp}>
              <aside>
                <img src={logo} alt="" width="34" height="34" />
                <span className={styles.miniActive}>Visão geral</span>
                <span>Alunos</span>
                <span>Planos</span>
                <span>Pagamentos</span>
                <span>Treinos</span>
                <span>Frequência</span>
                <span>Comunicação</span>
              </aside>
              <div className={styles.miniMain}>
                <small>UMA VISÃO DA ROTINA</small>
                <h3>O próximo passo<br />começa com atenção.</h3>
                <div className={styles.miniAccent}>
                  <span>ACOMPANHAMENTO</span>
                  <strong>Frequência.<br />Treino. Continuidade.</strong>
                  <p>Informações reunidas para a equipe agir.</p>
                </div>
                <div className={styles.miniRows}>
                  <span><Check size={14} /> Cadastros e matrículas</span>
                  <span><Check size={14} /> Treinos e avaliações</span>
                  <span><Check size={14} /> Mensagens e acompanhamento</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className={styles.attention} id="acompanhamento" aria-labelledby="attention-title">
        <div className={styles.coachingPhoto}>
          <img src={coaching} alt="Professora acompanhando um aluno na preparação de um exercício" width="1122" height="1402" loading="lazy" />
        </div>
        <div className={styles.attentionCopy}>
          <p className={styles.eyebrow}>02 / ATENÇÃO QUE VIRA AÇÃO</p>
          <h2 id="attention-title">ANTES DE<br />SENTIR FALTA,<br /><span>FAÇA CONTATO.</span></h2>
          <p>Uma ausência merece contexto. A GorilaZone reúne sinais da rotina para ajudar a equipe a decidir quem precisa de acompanhamento.</p>
          <ul>
            <li><span>01</span>Consulte a frequência recente.</li>
            <li><span>02</span>Acompanhe a atividade nos treinos.</li>
            <li><span>03</span>Organize o contato com o aluno.</li>
          </ul>
          <details className={styles.method}>
            <summary>Como os sinais são classificados? <ChevronDown size={17} /></summary>
            <p>A classificação de risco é heurística, baseada em regras e dados disponíveis. É um apoio à análise da equipe; não é uma previsão de cancelamento nem um modelo de IA treinado.</p>
          </details>
          <Link className={styles.textLink} to="/contato">Conversar sobre minha academia <ArrowUpRight size={20} /></Link>
        </div>
      </section>
      <section className={styles.faq} id="perguntas" aria-labelledby="faq-title">
        <div>
          <p className={styles.eyebrow}>03 / SEM COMPLICAÇÃO</p>
          <h2 id="faq-title">ANTES DO<br /><span>PRÓXIMO PASSO.</span></h2>
        </div>
        <div className={styles.questions}>
          <details>
            <summary>Para quem é a GorilaZone?<ChevronDown size={19} /></summary>
            <p>Para academias pequenas e médias que querem organizar a operação e aproximar gestão, professores e alunos.</p>
          </details>
          <details>
            <summary>O que fica no painel web?<ChevronDown size={19} /></summary>
            <p>A equipe trabalha com alunos, equipe, planos, matrículas, pagamentos, fichas de treino, avaliações, frequência, comunicação e relatórios, conforme as permissões de cada perfil.</p>
          </details>
          <details>
            <summary>O aluno usa o mesmo painel?<ChevronDown size={19} /></summary>
            <p>O aluno tem uma experiência própria no aplicativo Android. O painel web é destinado aos profissionais da academia. Os fluxos do aplicativo estão em desenvolvimento e validação.</p>
          </details>
          <details>
            <summary>Como conheço o produto e os valores?<ChevronDown size={19} /></summary>
            <p>Envie seu contato para conversar sobre o estágio atual da plataforma e as necessidades da sua academia. Os valores e as condições são apresentados nessa conversa.</p>
          </details>
        </div>
      </section>
      <section className={styles.finalCta}>
        <p className={styles.eyebrow}>A SUA ACADEMIA TEM UMA PRÓXIMA FASE.</p>
        <h2>VAMOS COLOCAR<br /><span>ELA EM MOVIMENTO?</span></h2>
        <Link to="/contato">Conversar sobre a GorilaZone <ArrowUpRight size={25} /></Link>
      </section>
    </main>
    <footer className={styles.footer}>
      <Link className={styles.brand} to="/">
        <img src={logo} alt="" width="37" height="37" />
        <span>GORILA<span>ZONE</span></span>
      </Link>
      <span>Gestão para academias. Atenção para pessoas.</span>
      <div>
        <Link to="/login">Entrar no painel <ArrowUpRight size={15} /></Link>
        <span>© {new Date().getFullYear()} GorilaZone</span>
      </div>
    </footer>
  </div>)
}
