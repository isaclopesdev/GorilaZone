import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { ClipboardList, Plus } from 'lucide-react'
import { useAuth } from '@/features/auth/context/auth.context'
import { papeisDirecao } from '@/core/auth/access-policy'
import { acoes, canais, categorias, detalhe, dia, listar, momento, nomeResponsavel, prioridades, situacoes, type Filtros } from './central-api'
import { CriarTarefa, Registrar } from './formularios'
import { Paginador, Seletor, Opcoes, type Escolha } from './seletores'
import styles from './central.module.css'

function Detalhe({ id, direcao, meuId, fechar }: { id: string; direcao: boolean; meuId: string; fechar: () => void }) {
  const [pagina, paginar] = useState(1)
  const [aviso, avisar] = useState('')
  const q = useQuery({ queryKey: ['central','detalhe',id,pagina], queryFn: ({ signal }) => detalhe(id, pagina, signal), retry: false })
  if (!q.data || q.isError) return <section className={styles.panel}><button onClick={fechar}>Voltar à lista</button><p role={q.isError ? 'alert' : 'status'}>{q.error?.message || 'Carregando tarefa…'}</p></section>
  const t = q.data.tarefa
  return <article className={styles.panel}>
    <button onClick={fechar}>← Voltar à lista</button>
    <header className={styles.head}><div><span className={styles.kicker}>{categorias[t.categoria]}</span><h2>{t.titulo}</h2></div><span className={styles.tag}>{situacoes[t.situacao]}</span></header>
    <dl className={styles.facts}>
      <div><dt>Responsável</dt><dd>{nomeResponsavel(t)}</dd></div><div><dt>Prazo</dt><dd>{dia(t.prazo)}</dd></div>
      <div><dt>Prioridade</dt><dd>{prioridades[t.prioridade]}</dd></div>
      {t.aluno && <div><dt>Aluno</dt><dd>{t.aluno.membro.usuario.nome}</dd></div>}
      {t.proximaAcao && t.proximaData && <div><dt>Próximo passo</dt><dd>{t.proximaAcao} · {dia(t.proximaData)}</dd></div>}
    </dl>
    {t.evidencia && <section className={styles.note}><h3>Alerta que originou a tarefa</h3><p>Risco {t.evidencia.nivel.toLowerCase()} calculado em {momento(t.evidencia.calculadoEm)}.</p>
      <p>{t.evidencia.frequencias30d} presenças e {t.evidencia.treinos30d} treinos concluídos nos 30 dias anteriores.</p><ul>{t.evidencia.motivos.map(m => <li key={m}>{m}</li>)}</ul></section>}
    <Registrar tarefa={t} direcao={direcao} meuId={meuId} feita={() => { paginar(1); avisar('Atualização salva no histórico.') }} />
    {aviso && <p role="status">{aviso}</p>}
    <h3>Histórico interno</h3>
    <ol className={styles.timeline}>{q.data.historico.map(e => <li key={e.id}>
      <strong>{e.autor.usuario.nome}</strong> <time dateTime={e.criadoEm}>{momento(e.criadoEm)}</time>
      <span>{e.acao === 'CRIAR' ? 'Criação' : (acoes[e.acao as keyof typeof acoes] ?? e.acao)}{e.canal && ' · ' + canais[e.canal]}</span>
      <p>{e.resultado}</p>{e.observacao && <p>{e.observacao}</p>}{e.dataPrevista && <p>{e.proximaAcao || 'Prazo'} · {dia(e.dataPrevista)}</p>}
    </li>)}</ol>
    <Paginador pagina={pagina} total={q.data.paginacao.totalPaginas} mudar={paginar}/>
  </article>
}
export default function AcompanhamentoPage() {
  const { sessao } = useAuth()
  const [params, setParams] = useSearchParams()
  const alunoId = params.get('aluno') || ''
  const id = params.get('tarefa') || ''
  const alerta = Boolean(alunoId && params.get('origem') === 'RETENCAO')
  const [form, abrir] = useState(false)
  const [pagina, paginar] = useState(1)
  const [f, filtrar] = useState<Record<string,string>>({})
  const [responsavel, atribuir] = useState<Escolha | null>(null)
  const papel = sessao?.academiaAtual.papel
  const direcao = Boolean(papel && papeisDirecao.includes(papel))
  const filtros: Filtros = { pagina, limite: 12, alunoId: alunoId || undefined, ...f }
  const q = useQuery({ queryKey: ['central','lista',filtros], queryFn: ({ signal }) => listar(filtros,signal), enabled: !id, retry: false })
  function filtro(k: string, v: string) {
    filtrar(ant => { const novo = { ...ant }; if (v) novo[k] = v; else delete novo[k]; return novo }); paginar(1)
  }
  function ir(tarefa = '', limparAluno = false) {
    const novo = new URLSearchParams(params)
    novo.delete('origem')
    if (tarefa) novo.set('tarefa', tarefa); else novo.delete('tarefa')
    if (limparAluno) novo.delete('aluno')
    setParams(novo); abrir(false)
  }
  function limpar() { filtrar({}); atribuir(null); paginar(1); ir('',true) }
  return <div className={styles.page}>
    <header className={styles.head}><div><h1>Central de acompanhamento</h1>
      <p>{direcao ? 'Distribua tarefas e acompanhe os resultados da equipe.' : papel === 'PROFESSOR' ? 'Tarefas técnicas atribuídas a você.' : 'Tarefas administrativas da sua academia.'}</p></div>
      {direcao && !id && !form && !alerta && <button className={styles.primary} onClick={() => abrir(true)}><Plus size={16} />Nova tarefa</button>}</header>
    {id && sessao ? <Detalhe key={id} id={id} direcao={direcao} meuId={sessao.academiaAtual.membroId} fechar={() => ir()}/> :
    direcao && (form || alerta) ? <section className={styles.panel}><CriarTarefa alunoId={alunoId} alerta={alerta} fechar={() => ir()} feita={ir}/></section> :
    <section className={styles.panel}>
      <div className={styles.filters}>
        <label>Buscar tarefa ou aluno<input type="search" value={f.busca ?? ''} onChange={e => filtro('busca', e.target.value)} maxLength={140}/></label>
        <label>Situação<select value={f.situacao ?? ''} onChange={e => filtro('situacao', e.target.value)}><option value="">Todas</option><Opcoes itens={situacoes} /></select></label>
        <label>Prazo<select value={f.prazo ?? ''} onChange={e => filtro('prazo', e.target.value)}><option value="">Qualquer data</option><option value="HOJE">Hoje</option><option value="ATRASADAS">Atrasadas</option></select></label>
        <details><summary>Mais filtros</summary><div className={styles.grid}>
          {direcao && <label>Categoria<select value={f.categoria ?? ''} onChange={e => filtro('categoria', e.target.value)}><option value="">Todas</option><Opcoes itens={categorias} /></select></label>}
          <label>Prioridade<select value={f.prioridade ?? ''} onChange={e => filtro('prioridade', e.target.value)}><option value="">Todas</option><Opcoes itens={prioridades} /></select></label>
          {papel !== 'RECEPCIONISTA' && <label>Risco na criação<select value={f.risco ?? ''} onChange={e => filtro('risco', e.target.value)}><option value="">Todos</option><Opcoes itens={{ALTO:'Alto',MEDIO:'Médio',BAIXO:'Baixo'}} /></select></label>}
          {direcao && <><Seletor tipo="responsavel" label="Filtrar por responsável" valor={responsavel} aoMudar={v => { atribuir(v); filtro('responsavelId',v?.id ?? '') }}/>
          <label><input type="checkbox" checked={f.responsavelId === 'SEM'} onChange={e => { atribuir(null); filtro('responsavelId',e.target.checked ? 'SEM' : '') }}/> Somente sem responsável</label></>}
        </div></details>
        {(alunoId || Object.keys(f).length > 0) && <button onClick={limpar}>Limpar filtros</button>}
      </div>
      {alunoId && <p>Mostrando tarefas do aluno selecionado.</p>}
      {q.isPending ? <p role="status">Carregando tarefas…</p> : q.isError ? <div role="alert">{q.error.message} <button onClick={() => void q.refetch()}>Tentar novamente</button></div> :
      <><p className={styles.count}>{q.data.paginacao.total} {q.data.paginacao.total === 1 ? 'tarefa' : 'tarefas'}</p>
        {q.data.tarefas.length ? <ul className={styles.list}>{q.data.tarefas.map(t => <li key={t.id}><button onClick={() => ir(t.id)}>
          <div><span className={styles.kicker}>{categorias[t.categoria]} · {prioridades[t.prioridade]}</span><strong>{t.titulo}</strong>
          <small>{nomeResponsavel(t)}{t.aluno && ' · ' + t.aluno.membro.usuario.nome}</small></div>
          <div><span className={styles.tag}>{situacoes[t.situacao]}</span><small>Prazo {dia(t.prazo)}</small></div>
        </button></li>)}</ul> : <div className={styles.empty}><ClipboardList size={28}/><p>Nenhuma tarefa para esta seleção.</p></div>}
        <Paginador pagina={pagina} total={q.data.paginacao.totalPaginas} mudar={paginar}/>
      </>}
    </section>}
  </div>
}
