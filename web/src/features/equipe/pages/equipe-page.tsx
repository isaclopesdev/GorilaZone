import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/context/auth.context'
import { FormularioConvite, LinkConvite } from '../components/equipe-formularios'
import { cargos, lerProfessor, mensagemErro, situacoes } from '../equipe.utils'
import { convidar, listarEquipe } from '../services/equipe.service'
import type { FiltrosEquipe, ResultadoConvite } from '../types/equipe.types'
import styles from './equipe-page.module.css'

export function EquipePage() {
  const { sessao } = useAuth()
  const cache = useQueryClient()
  const [filtros, setFiltros] = useState<FiltrosEquipe>({ pagina: 1, limite: 10, busca: '', papel: '', status: '' })
  const [formulario, setFormulario] = useState(false)
  const [resultado, setResultado] = useState<ResultadoConvite | null>(null)
  const consulta = useQuery({ queryKey: ['equipe', sessao?.usuario.id, sessao?.academiaAtual.id, filtros], queryFn: ({ signal }) => listarEquipe(filtros, signal), enabled: Boolean(sessao), placeholderData: keepPreviousData })
  function buscar(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const form = new FormData(e.currentTarget); setFiltros(f => ({ ...f, pagina: 1, busca: String(form.get('busca') ?? '').trim() })) }
  const paginacao = consulta.data?.paginacao
  return <div className={styles.page}>
    <header className={styles.heading}><div><h1>Equipe</h1><p>Gerencie convites e o acesso dos funcionários desta academia.</p></div><button className={styles.primary} onClick={() => { setFormulario(true); setResultado(null) }} disabled={formulario || !consulta.data}>Convidar funcionário</button></header>
    {formulario && <FormularioConvite proprietario={sessao?.academiaAtual.papel === 'PROPRIETARIO'} emailDisponivel={consulta.data?.emailDisponivel ?? false} onCancelar={() => setFormulario(false)} onEnviar={async (form, papel) => {
      const professor = lerProfessor(form)
      const novo = await convidar({ nome: String(form.get('nome')), email: String(form.get('email')), papel, enviarEmail: form.get('enviarEmail') === 'on', ...(papel === 'PROFESSOR' ? { professor: { ...professor, cref: professor.cref, observacoes: professor.observacoes } } : {}) })
      setResultado(novo); setFormulario(false); await cache.invalidateQueries({ queryKey: ['equipe'] })
    }} />}
    {resultado && <LinkConvite key={resultado.convite.id} resultado={resultado} />}
    <section className={styles.panel} aria-label="Funcionários">
      <div className={styles.filters}><form onSubmit={buscar} className={styles.search}><label>Pesquisar funcionário<input name="busca" type="search" placeholder="Nome, e-mail ou CREF" maxLength={160} /></label><button className={styles.secondary}>Pesquisar</button></form>
        <label>Cargo<select value={filtros.papel} onChange={e => setFiltros(f => ({ ...f, pagina: 1, papel: e.target.value }))}><option value="">Todos os cargos</option>{Object.entries(cargos).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}</select></label>
        <label>Situação<select value={filtros.status} onChange={e => setFiltros(f => ({ ...f, pagina: 1, status: e.target.value }))}><option value="">Todas as situações</option>{['CONVIDADO', 'ATIVO', 'BLOQUEADO', 'INATIVO'].map(s => <option key={s} value={s}>{situacoes[s]}</option>)}</select></label>
        <button className={styles.secondary} disabled={consulta.isFetching} onClick={() => void consulta.refetch()}>Atualizar lista</button>
      </div>
      {consulta.isPending ? <p className={styles.state} role="status">Carregando equipe…</p> : consulta.isError ? <div className={styles.state} role="alert"><p>{mensagemErro(consulta.error)}</p><button className={styles.secondary} onClick={() => void consulta.refetch()}>Tentar novamente</button></div> : !consulta.data.membros.length ? <p className={styles.state}>Nenhum funcionário encontrado. Ajuste a pesquisa ou convide alguém para a equipe.</p> : <div aria-busy={consulta.isFetching}>
        {consulta.isFetching && <p role="status">Atualizando equipe…</p>}
        <table className={styles.table}><thead><tr><th>Funcionário</th><th>Cargo</th><th>Situação</th><th>Convite</th><th>Acesso</th></tr></thead><tbody>{consulta.data.membros.map(m => <tr key={m.id}>
          <td data-label="Funcionário"><strong>{m.usuario.nome}</strong><small>{m.usuario.email}</small></td><td data-label="Cargo">{cargos[m.papel]}</td><td data-label="Situação"><span className={styles.badge}>{situacoes[m.status]}</span></td><td data-label="Convite">{m.convite ? situacoes[m.convite.status] : 'Sem convite'}</td><td><Link className={styles.textLink} to={`/app/equipe/${m.id}`}>Ver detalhes<span className={styles.srOnly}> de {m.usuario.nome}</span></Link></td>
        </tr>)}</tbody></table>
      </div>}
      {paginacao && <nav className={styles.pagination} aria-label="Paginação da equipe"><span>{paginacao.total} funcionário(s) · Página {paginacao.pagina} de {Math.max(1, paginacao.totalPaginas)}</span><div className={styles.actions}>
        <button className={styles.secondary} disabled={consulta.isFetching || filtros.pagina <= 1} onClick={() => setFiltros(f => ({ ...f, pagina: f.pagina - 1 }))}>Anterior</button><button className={styles.secondary} disabled={consulta.isFetching || filtros.pagina >= paginacao.totalPaginas} onClick={() => setFiltros(f => ({ ...f, pagina: f.pagina + 1 }))}>Próxima</button>
      </div></nav>}
    </section>
  </div>
}
