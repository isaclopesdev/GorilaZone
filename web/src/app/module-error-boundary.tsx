import { Component, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import styles from '@/routes/app-routes.module.css'
export class ModuleErrorBoundary extends Component<{
  children: ReactNode
}, {
  erro: boolean
}> {
  state = { erro: false };
  static getDerivedStateFromError() { return { erro: true } }
  render() {
    if (this.state.erro)
      return <section className={styles.stateCard} role="alert">
        <strong>Este módulo encontrou um problema.</strong>
        <span>Seu menu continua disponível. Você pode tentar novamente ou abrir outra área.</span>
        <button type="button" onClick={() => this.setState({ erro: false })}>Tentar novamente</button>
        <Link to="/app">Voltar à minha área</Link>
      </section>
    return this.props.children
  }
}
