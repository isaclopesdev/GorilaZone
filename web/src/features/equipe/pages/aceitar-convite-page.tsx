import { useEffect, useLayoutEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import logo from '@/assets/logo_gorilazone.png'
import { aceitarConvite, consultarConvite } from '../services/equipe.service'
import { cargos, dataHora, mensagemErro } from '../equipe.utils'
import type { ConvitePublico } from '../types/equipe.types'
import styles from './equipe-page.module.css'

export function AceitarConvitePage() {
  const [token, setToken] = useState(() => window.location.hash.slice(1))
  const [convite, setConvite] = useState<ConvitePublico | null>(null)
  const [erro, setErro] = useState(() => window.location.hash ? '' : 'Abra o link completo enviado pela academia. Se necessário, solicite um novo convite.')
  const [carregando, setCarregando] = useState(() => Boolean(window.location.hash))
  const [pendente, setPendente] = useState(false)
  const [aceito, setAceito] = useState(false)
  useLayoutEffect(() => {
    // Keep the capability only in memory, outside URLs, history, storage and analytics.
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    const receberNovoConvite = () => {
      const novoToken = window.location.hash.slice(1)
      if (!novoToken) return
      setToken(novoToken); setConvite(null); setAceito(false); setErro(''); setCarregando(true)
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    }
    window.addEventListener('hashchange', receberNovoConvite)
    const meta = document.createElement('meta'); meta.name = 'referrer'; meta.content = 'no-referrer'; document.head.append(meta)
    return () => { meta.remove(); window.removeEventListener('hashchange', receberNovoConvite) }
  }, [])
  useEffect(() => {
    let ativo = true
    if (!token) return
    consultarConvite(token).then(r => { if (ativo) setConvite(r.convite) }).catch(e => { if (ativo) setErro(mensagemErro(e)) }).finally(() => { if (ativo) setCarregando(false) })
    return () => { ativo = false }
  }, [token])
  async function aceitar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (pendente || !convite) return
    const form = new FormData(e.currentTarget); const senha = String(form.get('senha')); const confirmacao = String(form.get('confirmacaoSenha') ?? '')
    setErro('')
    if (!convite.contaExistente && senha !== confirmacao) { setErro('As senhas não conferem. Confirme a mesma senha.'); return }
    setPendente(true)
    try { await aceitarConvite(token, senha, convite.contaExistente ? undefined : confirmacao); setAceito(true) }
    catch (e) { setErro(mensagemErro(e)) } finally { setPendente(false) }
  }
  const loginState = convite ? { aceiteConvite: true, email: convite.email, academiaSlug: convite.academia.slug, academiaNome: convite.academia.nome } : undefined
  return <main className={styles.publicPage}><div className={styles.publicCard}><img src={logo} alt="GorilaZone" className={styles.logo} />
    <h1>{aceito ? 'Você já faz parte da equipe' : 'Convite para a equipe'}</h1>
    {carregando && <p role="status">Verificando convite…</p>}
    {erro && <p className={styles.error} role="alert">{erro}</p>}
    {convite && !aceito && <><p><strong>{convite.academia.nome}</strong> convidou você para atuar como <strong>{cargos[convite.papel]}</strong>.</p><p>{convite.email} · válido até {dataHora(convite.expiraEm)}</p>
      <p>{convite.contaExistente ? 'Confirme a senha atual da sua conta. Sua senha e seus acessos em outras academias serão preservados.' : 'Defina uma senha para sua nova conta. Use pelo menos 10 caracteres, com maiúscula, minúscula e número.'}</p>
      <form onSubmit={e => void aceitar(e)}><fieldset disabled={pendente} className={styles.fields}>
        <label className={styles.full}>{convite.contaExistente ? 'Senha atual' : 'Nova senha'}<input name="senha" type="password" required minLength={convite.contaExistente ? 1 : 10} maxLength={128} autoComplete={convite.contaExistente ? 'current-password' : 'new-password'} /></label>
        {!convite.contaExistente && <label className={styles.full}>Confirmar senha<input name="confirmacaoSenha" type="password" required minLength={10} maxLength={128} autoComplete="new-password" /></label>}
      </fieldset><button className={styles.primary} disabled={pendente}>{pendente ? 'Confirmando aceite…' : 'Aceitar convite'}</button></form>
    </>}
    {aceito && <p role="status">Convite aceito. Entre para acessar {convite?.academia.nome} como {convite && cargos[convite.papel]}.</p>}
    <Link className={styles.textLink} to="/login" state={loginState}>{aceito ? 'Entrar na academia' : 'Ir para o login'}</Link>
  </div></main>
}
