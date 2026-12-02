import { useRef, useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { buscarAlunoPorId } from '@/features/alunos/services/alunos.service'
import { ApiError } from '@/core/http/api-error'
import { acoes, canais, categorias, gravar, prioridades, type Categoria, type Tarefa } from './central-api'
import { Seletor, Opcoes, type Escolha } from './seletores'
import styles from './central.module.css'


function useSalvar(rota: string, aoSalvar: (id: string) => void) {
  const [erro, informar] = useState('')
  const [enviando, enviar] = useState(false)
  const chave = useRef({ corpo: '', id: '' })
  const ocupado = useRef(false)
  const cache = useQueryClient()
  async function salvar(corpo: Record<string, string | number | null | undefined>) {
    if (ocupado.current) return
    ocupado.current = true; enviar(true); informar('')
    const dados = JSON.stringify(corpo)
    if (chave.current.corpo !== dados) chave.current = { corpo: dados, id: crypto.randomUUID() }
    try {
      const r = await gravar(rota, { ...corpo, operacaoId: chave.current.id })
      chave.current = { corpo: '', id: '' }
      await cache.invalidateQueries({ queryKey: ['central'] })
      aoSalvar(r.id)
    } catch (e) {
      informar(e instanceof Error ? e.message : 'Não foi possível salvar.')
      if (e instanceof ApiError && e.statusCode === 409) await cache.invalidateQueries({ queryKey: ['central'] })
    } finally { ocupado.current = false; enviar(false) }
  }
  return { erro, enviando, salvar }
}
export function CriarTarefa({ alunoId, alerta, fechar, feita }: { alunoId: string; alerta: boolean; fechar: () => void; feita: (id: string) => void }) {
  const [categoria, definir] = useState<Categoria>(alerta ? 'TECNICA' : 'ADMINISTRATIVA')
  const [responsavel, atribuir] = useState<Escolha | null>(null)
  const [aluno, escolher] = useState<Escolha | null>(null)
  const contexto = useQuery({ queryKey: ['central-aluno', alunoId], enabled: Boolean(alunoId), queryFn: ({ signal }) => buscarAlunoPorId(alunoId, signal) })
  const { salvar, erro, enviando } = useSalvar('', feita)
  function submeter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    void salvar({ titulo: String(f.get('titulo')), prazo: String(f.get('prazo')), prioridade: String(f.get('prioridade')),
      categoria, responsavelId: responsavel?.id, alunoId: alunoId || aluno?.id, origem: alerta ? 'RETENCAO' : 'MANUAL',
      observacao: String(f.get('observacao') ?? '').trim() || undefined })
  }
  return <form className={styles.form} onSubmit={submeter}>
    <h2>{alerta ? 'Acompanhar alerta de retenção' : 'Nova tarefa'}</h2>
    {alunoId ? <p>Aluno vinculado · {contexto.data?.aluno.usuario.nome ?? (contexto.error?.message || 'Carregando…')}</p> :
      <Seletor tipo="aluno" label="Vincular aluno (opcional)" valor={aluno} aoMudar={escolher} />}
    <label>Título<input name="titulo" required maxLength={140} defaultValue={alerta ? 'Acompanhar sinal de retenção' : ''}/></label>
    <div className={styles.grid}>
      <label>Categoria<select value={categoria} disabled={alerta} onChange={e => { definir(e.target.value as Categoria); atribuir(null) }}><Opcoes itens={categorias} /></select></label>
      <label>Prioridade<select name="prioridade" defaultValue="NORMAL"><Opcoes itens={prioridades} /></select></label>
      <label>Prazo<input type="date" name="prazo" required /></label>
    </div>
    <Seletor key={categoria} tipo="responsavel" categoria={categoria} label="Responsável" valor={responsavel} aoMudar={atribuir} />
    <label>Nota interna (opcional)<textarea name="observacao" maxLength={1500} rows={2} /></label>
    {erro && <p role="alert">{erro}</p>}
    <div className={styles.actions}><button type="submit" className={styles.primary} disabled={enviando || (!!alunoId && !contexto.data)}>Criar tarefa</button><button type="button" onClick={fechar}>Fechar</button></div>
  </form>
}
type Acao = keyof typeof acoes
export function Registrar({ tarefa, direcao, meuId, feita }: { tarefa: Tarefa; direcao: boolean; meuId: string; feita: () => void }) {
  const final = ['CONCLUIDA', 'CANCELADA'].includes(tarefa.situacao)
  const [escolhida, mudar] = useState<Acao>('REGISTRAR')
  const [responsavel, atribuir] = useState<Escolha | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const { salvar, erro, enviando } = useSalvar('/' + tarefa.id + '/interacoes', () => {
    form.current?.reset(); atribuir(null); mudar('REGISTRAR'); feita()
  })
  if ((!direcao && tarefa.responsavel?.id !== meuId) || (final && !direcao)) return null
  const permitidas = (Object.keys(acoes) as Acao[]).filter(k => {
    if (final) return k === 'REABRIR'
    if (k === 'REABRIR') return false
    if (k === 'INICIAR') return Boolean(tarefa.responsavel) && tarefa.situacao !== 'EM_ANDAMENTO'
    if (k === 'AGUARDAR') return Boolean(tarefa.responsavel)
    return direcao || (k !== 'ATRIBUIR' && k !== 'CANCELAR')
  })
  const acao = permitidas.includes(escolhida) ? escolhida : permitidas[0]
  function submeter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const campos = Object.fromEntries([...f.entries()].map(([k,v]) => [k, String(v).trim() || undefined]))
    void salvar({ ...campos, acao, versao: tarefa.versao, ...(acao === 'ATRIBUIR' ? { responsavelId: responsavel?.id ?? null } : {}) })
  }
  return <form className={styles.form} ref={form} onSubmit={submeter}>
    <h3>Atualizar tarefa</h3>
    <label>Ação<select value={acao} onChange={e => mudar(e.target.value as Acao)}>{permitidas.map(k => <option key={k} value={k}>{acoes[k]}</option>)}</select></label>
    {acao === 'ATRIBUIR' && <Seletor tipo="responsavel" categoria={tarefa.categoria} label="Novo responsável (vazio remove a atribuição)" valor={responsavel} aoMudar={atribuir} />}
    {acao !== 'INICIAR' && acao !== 'ATRIBUIR' && <label>{['CANCELAR','REABRIR','REAGENDAR'].includes(acao) ? 'Justificativa' : 'Resultado'}<input name="resultado" maxLength={500} required /></label>}
    {['REGISTRAR','AGUARDAR'].includes(acao) && <label>Canal do contato realizado<select name="canal"><option value="">Sem contato</option><Opcoes itens={canais} /></select></label>}
    {acao === 'AGUARDAR' && <><label>Próximo passo<input name="proximaAcao" maxLength={500} required /></label><label>Data do retorno<input type="date" name="proximaData" required /></label></>}
    {acao === 'REAGENDAR' && <label>Novo prazo<input type="date" name="prazo" required /></label>}
    <label>Nota interna (opcional)<textarea name="observacao" maxLength={1500} rows={2} /></label>
    {erro && <p role="alert">{erro}</p>}
    <button type="submit" className={styles.primary} disabled={enviando}>Salvar atualização</button>
  </form>
}
