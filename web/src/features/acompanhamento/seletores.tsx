import { useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listarEquipe } from '@/features/equipe/services/equipe.service'
import { listarAlunos } from '@/features/alunos/services/alunos.service'
import type { Categoria } from './central-api'
import styles from './central.module.css'

export function Opcoes({ itens }: { itens: Record<string, string> }) {
  return <>{Object.entries(itens).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</>
}

export function Paginador({ pagina, total, mudar }: { pagina: number; total: number; mudar: (n: number) => void }) {
  if (total < 2) return null
  return <div className={styles.pager}>
    <button type="button" disabled={pagina <= 1} onClick={() => mudar(pagina - 1)}>Anterior</button>
    <span>{pagina} de {total}</span>
    <button type="button" disabled={pagina >= total} onClick={() => mudar(pagina + 1)}>Próxima</button>
  </div>
}
type Escolha = { id: string; nome: string }
type Props = { tipo: 'aluno' | 'responsavel'; categoria?: Categoria; label: string; valor: Escolha | null; aoMudar: (x: Escolha | null) => void }
export function Seletor({ tipo, categoria, label, valor, aoMudar }: Props) {
  const [aberto, abrir] = useState(false)
  const [busca, buscar] = useState('')
  const [pagina, paginar] = useState(1)
  const id = useId()
  const q = useQuery({ queryKey: ['central-seletor', tipo, categoria, busca, pagina], enabled: aberto, queryFn: async ({ signal }) => {
    const filtros = { busca, pagina, limite: 20 }
    if (tipo === 'aluno') {
      const d = await listarAlunos(filtros, signal)
      return { opcoes: d.alunos.map(a => ({ id: a.id, nome: a.usuario.nome + ' · ' + a.matricula })), total: d.paginacao.totalPaginas }
    }
    const d = await listarEquipe({ ...filtros, papel: '', status: 'ATIVO' }, signal)
    const membros = d.membros.filter(m => m.usuario.status === 'ATIVO' && (!categoria || ['PROPRIETARIO', 'ADMINISTRADOR', categoria === 'TECNICA' ? 'PROFESSOR' : 'RECEPCIONISTA'].includes(m.papel)))
    return { opcoes: membros.map(m => ({ id: m.id, nome: m.usuario.nome })), total: d.paginacao.totalPaginas }
  } })
  return <div className={styles.picker}>
    <span>{label}</span>
    <button aria-label={label} type="button" aria-expanded={aberto} aria-controls={id} onClick={() => abrir(!aberto)}>{valor?.nome ?? 'Selecionar'}</button>
    {aberto && <div id={id} className={styles.choices}>
      <label>Buscar por nome<input value={busca} onChange={e => { buscar(e.target.value); paginar(1) }} /></label>
      <button type="button" onClick={() => { aoMudar(null); abrir(false) }}>Limpar seleção</button>
      {q.isPending && <span role="status">Buscando…</span>}
      {q.error && <span role="alert">{q.error.message}</span>}
      {q.data?.opcoes.map(o => <button type="button" key={o.id} onClick={() => { aoMudar(o); abrir(false) }}>{o.nome}</button>)}
      {q.data?.opcoes.length === 0 && <span>Nenhuma opção nesta página.</span>}
      <Paginador pagina={pagina} total={q.data?.total ?? 0} mudar={paginar} />
    </div>}
  </div>
}
export type { Escolha }
