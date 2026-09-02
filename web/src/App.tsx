import { useEffect, useState } from 'react'
import './App.css'

type ApiStatus = 'verificando' | 'online' | 'offline'

function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('verificando')

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3333/api'

    fetch(`${apiUrl}/health`)
      .then((response) => {
        if (!response.ok) throw new Error('API indisponível')
        return response.json()
      })
      .then(() => setApiStatus('online'))
      .catch(() => setApiStatus('offline'))
  }, [])

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="GorilaZone — início">
          <span className="brand-mark">GZ</span>
          <span>GorilaZone</span>
        </a>
        <span className={`api-status api-status--${apiStatus}`}>
          <span className="api-status__dot" />
          API {apiStatus}
        </span>
      </header>

      <section className="hero">
        <div className="hero__content">
          <span className="eyebrow">Projeto GzSquad</span>
          <h1>Gestão e evolução em um único lugar.</h1>
          <p>
            A base técnica da GorilaZone está pronta. A partir daqui, vamos
            construir os módulos da academia e o aplicativo do aluno.
          </p>
          <div className="hero__actions">
            <button type="button">Começar desenvolvimento</button>
            <span>Entrega: 18 de novembro de 2026</span>
          </div>
        </div>

        <aside className="summary-card">
          <div className="summary-card__header">
            <span>Marco inicial</span>
            <strong>01</strong>
          </div>
          <ul>
            <li><span />Backend em TypeScript</li>
            <li><span />Web em React</li>
            <li><span />Comunicação Web–API</li>
            <li className="pending"><span />Banco PostgreSQL</li>
            <li className="pending"><span />Aplicativo Flutter</li>
          </ul>
        </aside>
      </section>

      <section className="next-step">
        <span>Próxima etapa</span>
        <div>
          <h2>Banco de dados e autenticação</h2>
          <p>Academias, usuários e diferentes níveis de acesso.</p>
        </div>
      </section>
    </main>
  )
}

export default App

