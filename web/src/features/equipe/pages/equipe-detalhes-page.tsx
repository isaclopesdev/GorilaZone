import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/context/auth.context'
import { DadosProfessor, LinkConvite } from '../components/equipe-formularios'
import { cargos, dataHora, lerProfessor, mensagemErro, situacoes } from '../equipe.utils'
import { alterarSituacao, buscarMembro, editarMembro, reemitir, revogar } from '../services/equipe.service'
import type { MembroEquipe, ResultadoConvite, SituacaoEquipe } from '../types/equipe.types'
import styles from './equipe-page.module.css'

export function EquipeDetalhesPage() {
  const { membroId = '' } = useParams()
  const { sessao } = useAuth()
  const consulta = useQuery({ queryKey: ['equipe-detalhes', sessao?.usuario.id, sessao?.academiaAtual.id, membroId], queryFn: ({ signal }) => buscarMembro(membroId, signal), enabled: Boolean(sessao && membroId) })
  return <div className={styles.page}><Link className={styles.textLink} to="/app/equipe">Voltar para a equipe</Link>
    {consulta.isPending ? <p role="status">Carregando funcionário…</p> : consulta.isError ? <section className={styles.panel} role="alert"><p>{mensagemErro(consulta.error)}</p><button className={styles.secondary} onClick={() => void consulta.refetch()}>Tentar novamente</button></section> : <Detalhes key={`${membroId}-${sessao?.academiaAtual.id}`} membro={consulta.data.membro} atualizar={async () => { await consulta.refetch() }} />}
  </div>
}
function Detalhes({ membro, atualizar }: { membro: MembroEquipe; atualizar: () => Promise<void> }) {
  const { sessao } = useAuth()
  const cache = useQueryClient()
  const [pendente, setPendente] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [resultado, setResultado] = useState<ResultadoConvite | null>(null)
  const [enviarEmail, setEnviarEmail] = useState(false)
  const [status, setStatus] = useState<Exclude<SituacaoEquipe, 'CONVIDADO'>>(membro.status === 'CONVIDADO' ? 'ATIVO' : membro.status)
  const papel = sessao?.academiaAtual.papel
  const meuVinculo = sessao?.academiaAtual.membroId === membro.id
  const podeEditar = papel === 'PROPRIETARIO' || (papel === 'ADMINISTRADOR' && membro.papel !== 'PROPRIETARIO' && (membro.papel !== 'ADMINISTRADOR' || meuVinculo))
  const podeGerenciar = podeEditar && !meuVinculo && membro.papel !== 'PROPRIETARIO' && !(papel === 'ADMINISTRADOR' && membro.papel === 'ADMINISTRADOR')
  const emailDisponivel = membro.emailDisponivel ?? false
  async function executar(acao: () => Promise<void>, mensagem: string) {
    if (pendente) return
    setPendente(true); setErro(''); setSucesso(''); setResultado(null)
    try { await acao(); setSucesso(mensagem); await atualizar(); await cache.invalidateQueries({ queryKey: ['equipe'] }) }
    catch (e) { setErro(mensagemErro(e)) } finally { setPendente(false) }
  }
  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = new FormData(e.currentTarget)
    void executar(async () => { await editarMembro(membro.id, { nome: String(form.get('nome')).trim(), ...(membro.papel === 'PROFESSOR' ? { professor: lerProfessor(form) } : {}) }) }, 'Dados atualizados com sucesso.')
  }
  return <>
    <header className={styles.heading}><div><h1>{membro.usuario.nome}</h1><p>{cargos[membro.papel]} · {situacoes[membro.status]}</p></div></header>
    {erro && <p className={styles.error} role="alert">{erro}</p>}{sucesso && <p className={styles.success} role="status">{sucesso}</p>}
    <section className={styles.panel}><h2>Conta e vínculo profissional</h2><p>O nome e o e-mail pertencem à conta e são compartilhados entre academias. Cargo, situação, CREF, especialidades e observações pertencem apenas ao vínculo com esta academia.</p>
      <dl className={styles.info}><div><dt>E-mail da conta</dt><dd>{membro.usuario.email}</dd></div><div><dt>Vínculo criado em</dt><dd>{dataHora(membro.criadoEm)}</dd></div><div><dt>Entrada na equipe</dt><dd>{membro.entrouEm ? dataHora(membro.entrouEm) : 'Aguardando aceite'}</dd></div></dl>
      {podeEditar ? <form onSubmit={salvar} key={`${membro.usuario.nome}-${membro.professor?.atualizadoEm}`}><fieldset disabled={pendente} className={styles.fields}><label>Nome da conta<input name="nome" required minLength={2} maxLength={160} defaultValue={membro.usuario.nome} /></label></fieldset>
        {membro.papel === 'PROFESSOR' && <fieldset disabled={pendente}><DadosProfessor professor={membro.professor} /></fieldset>}<button className={styles.primary} disabled={pendente}>{pendente ? 'Aguarde…' : 'Salvar dados'}</button>
      </form> : <p>Seu perfil permite consultar este funcionário, mas não editar seus dados.</p>}
    </section>
    {membro.status === 'CONVIDADO' ? <section className={styles.panel}><h2>Convite de acesso</h2><p>{membro.convite ? `${situacoes[membro.convite.status]} · validade até ${dataHora(membro.convite.expiraEm)}` : 'Sem convite disponível.'}</p>
      {podeGerenciar && membro.convite && <><p>Reemitir invalida o link anterior. Revogar impede o aceite; o cadastro e o histórico são preservados.</p>
        <label className={styles.check}><input type="checkbox" checked={enviarEmail} disabled={pendente || !emailDisponivel} onChange={e => setEnviarEmail(e.target.checked)} />Enviar o novo convite por e-mail</label>{!emailDisponivel && <small>SMTP indisponível. Compartilhe o link manualmente.</small>}
        <div className={styles.actions}><button className={styles.primary} disabled={pendente} onClick={() => { if (window.confirm('Reemitir o convite e invalidar o link anterior?')) void executar(async () => setResultado(await reemitir(membro.convite!.id, enviarEmail)), 'Convite reemitido. O link anterior foi invalidado.') }}>Reemitir convite</button>
          {membro.convite.status !== 'REVOGADO' && <button className={styles.danger} disabled={pendente} onClick={() => { if (window.confirm('Revogar este convite e impedir seu aceite?')) void executar(async () => { await revogar(membro.convite!.id) }, 'Convite revogado.') }}>Revogar convite</button>}</div>
      </>}{resultado && <LinkConvite key={resultado.convite.id} resultado={resultado} />}
    </section> : podeGerenciar ? <section className={styles.panel}><h2>Acesso à academia</h2><p>Bloquear ou inativar encerra as sessões deste vínculo. Os acessos em outras academias e os históricos profissionais são preservados. Reativar exige um novo login.</p>
      <form onSubmit={e => { e.preventDefault(); if (window.confirm(`Alterar a situação de ${membro.usuario.nome} para ${situacoes[status]}? As sessões deste vínculo serão encerradas.`)) void executar(async () => { await alterarSituacao(membro.id, status) }, 'Situação atualizada. O funcionário precisa entrar novamente para acessar esta academia.') }}>
        <fieldset disabled={pendente} className={styles.fields}><label>Nova situação<select value={status} onChange={e => setStatus(e.target.value as typeof status)}>{['ATIVO', 'BLOQUEADO', 'INATIVO'].map(s => <option key={s} value={s}>{situacoes[s]}</option>)}</select></label></fieldset><button className={styles.primary} disabled={pendente || status === membro.status}>Atualizar acesso</button>
      </form>
    </section> : <p>A situação do proprietário e do próprio vínculo não pode ser alterada aqui.</p>}
    <section className={styles.panel}><h2>Histórico de convites</h2>{membro.convites?.length ? <ul className={styles.history}>{membro.convites.map(c => <li key={c.id}><strong>{situacoes[c.status]}</strong><span>Criado em {dataHora(c.criadoEm)} · validade até {dataHora(c.expiraEm)}</span></li>)}</ul> : <p>Nenhum convite registrado.</p>}</section>
    <section className={styles.panel}><h2>Registro de operações</h2>{membro.operacoes?.length ? <ul className={styles.history}>{membro.operacoes.map(o => <li key={o.id}><strong>{({ CONVIDAR: 'Convite criado', REEMITIR_CONVITE: 'Convite reemitido', REVOGAR_CONVITE: 'Convite revogado', ACEITAR_CONVITE: 'Convite aceito', EDITAR_DADOS: 'Dados editados', ALTERAR_SITUACAO: 'Situação alterada' } as Record<string, string>)[o.acao] ?? o.acao}</strong><span>{o.autor.usuario.nome} · {dataHora(o.criadoEm)}</span>{o.acao === 'ALTERAR_SITUACAO' && <small>{situacoes[String(o.detalhes.anterior)]} → {situacoes[String(o.detalhes.atual)]}</small>}</li>)}</ul> : <p>Nenhuma operação registrada desde a ativação da auditoria.</p>}<small>São exibidos os 50 registros mais recentes.</small></section>
  </>
}
