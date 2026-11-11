import { useState, type FormEvent } from 'react'
import type { CargoEquipe, ProfessorEquipe, ResultadoConvite } from '../types/equipe.types'
import { mensagemErro, dataHora } from '../equipe.utils'
import styles from '../pages/equipe-page.module.css'

export function DadosProfessor({ professor }: { professor?: ProfessorEquipe | null }) {
  return <fieldset className={styles.fields}><legend>Dados profissionais nesta academia</legend>
    <label>CREF<input name="cref" maxLength={30} minLength={3} defaultValue={professor?.cref ?? ''} /></label>
    <label>Especialidades<input name="especialidades" defaultValue={professor?.especialidades.join(', ') ?? ''} aria-describedby="ajuda-especialidades" /><small id="ajuda-especialidades">Separe por vírgulas. Até 10 especialidades, com 2 a 80 caracteres cada.</small></label>
    <label className={styles.full}>Observações<textarea name="observacoes" maxLength={1000} rows={3} defaultValue={professor?.observacoes ?? ''} /></label>
  </fieldset>
}
export function LinkConvite({ resultado }: { resultado: ResultadoConvite }) {
  const [mensagem, setMensagem] = useState('')
  async function copiar() {
    try { await navigator.clipboard.writeText(resultado.linkAceite); setMensagem('Link copiado.') }
    catch { setMensagem('Selecione o link no campo e copie manualmente.') }
  }
  const envio = { NAO_SOLICITADO: 'Envio por e-mail não solicitado.', INDISPONIVEL: 'E-mail não enviado: SMTP indisponível. Compartilhe o link manualmente.', ACEITO_SMTP: 'O servidor SMTP aceitou o e-mail. Isso não confirma a entrega na caixa do destinatário.', FALHOU: 'O envio por e-mail falhou. O convite continua válido; compartilhe o link manualmente.' }
  return <section className={styles.linkBox} aria-label="Convite disponível">
    <p role="status">Convite disponível até {dataHora(resultado.convite.expiraEm)}. {envio[resultado.email.estado]}</p>
    <label>Link de aceite<input readOnly value={resultado.linkAceite} onFocus={e => e.currentTarget.select()} /></label>
    <button type="button" className={styles.secondary} onClick={() => void copiar()}>Copiar link</button>
    {mensagem && <p role="status">{mensagem}</p>}
    <small>O link é exibido nesta emissão. Para obter outro, reemita o convite nos detalhes; o anterior será invalidado.</small>
  </section>
}
export function FormularioConvite({ proprietario, emailDisponivel, onEnviar, onCancelar }: { proprietario: boolean; emailDisponivel: boolean; onEnviar: (form: FormData, papel: Exclude<CargoEquipe, 'PROPRIETARIO'>) => Promise<void>; onCancelar: () => void }) {
  const [papel, setPapel] = useState<Exclude<CargoEquipe, 'PROPRIETARIO'>>('RECEPCIONISTA')
  const [pendente, setPendente] = useState(false)
  const [erro, setErro] = useState('')
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (pendente) return
    const form = new FormData(e.currentTarget); setPendente(true); setErro('')
    try { await onEnviar(form, papel) } catch (e) { setErro(mensagemErro(e)) } finally { setPendente(false) }
  }
  return <section className={styles.panel} aria-labelledby="novo-convite"><h2 id="novo-convite">Convidar funcionário</h2>
    <p>O nome será usado se a conta for nova. Contas existentes mantêm seus dados e confirmam a senha atual no aceite.</p>
    <form onSubmit={e => void enviar(e)}><fieldset disabled={pendente} className={styles.fields}>
      <label>Nome<input name="nome" required minLength={2} maxLength={160} autoComplete="name" /></label>
      <label>E-mail<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
      <label>Cargo<select name="papel" value={papel} onChange={e => setPapel(e.target.value as typeof papel)}>
        <option value="RECEPCIONISTA">Recepcionista</option><option value="PROFESSOR">Professor</option>{proprietario && <option value="ADMINISTRADOR">Administrador</option>}
      </select></label>
      <label className={styles.check}><input type="checkbox" name="enviarEmail" disabled={!emailDisponivel} />Enviar convite por e-mail</label>
      {!emailDisponivel && <small className={styles.full}>SMTP não configurado. O link estará disponível para compartilhamento manual.</small>}
    </fieldset>
    {papel === 'PROFESSOR' && <fieldset disabled={pendente}><DadosProfessor /></fieldset>}
    {erro && <p className={styles.error} role="alert">{erro}</p>}
    <div className={styles.actions}><button className={styles.primary} disabled={pendente}>{pendente ? 'Criando convite…' : 'Criar convite'}</button><button className={styles.secondary} type="button" disabled={pendente} onClick={onCancelar}>Cancelar</button></div>
    </form>
  </section>
}
