import { act, render, screen, waitFor, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AlunosPage } from '@/features/alunos/pages/alunos-page'
import { criarAluno, listarAlunos } from '@/features/alunos/services/alunos.service'
vi.mock('@/features/alunos/services/alunos.service', () => ({ criarAluno: vi.fn(), listarAlunos: vi.fn() }))
vi.mock('@/features/alunos/components/aluno-detalhes-modal', () => ({ AlunoDetalhesModal: () => null }))
const aluno = { id:'1', matricula:'GZ-001', status:'ATIVO' as const, telefone:null, dataNascimento:null, matriculadoEm:'2026-01-01', criadoEm:'2026-01-01', usuario:{id:'u1',nome:'Ana Oliveira',email:'ana@example.com'}, acesso:{membroId:'m1',status:'ATIVO' as const} }
const data = { alunos:[aluno], paginacao:{pagina:1,limite:10,total:21,totalPaginas:3} }
function renderPage() {
  const client = new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}})
  return render(<QueryClientProvider client={client}><AlunosPage /></QueryClientProvider>)
}
beforeEach(() => { vi.clearAllMocks(); vi.mocked(listarAlunos).mockResolvedValue(data) })
describe('Student workflow', () => {
  it('does not show a false zero while the first request is pending', () => {
    vi.mocked(listarAlunos).mockReturnValue(new Promise(() => {}))
    renderPage()
    expect(screen.getByText('Carregando alunos')).toBeTruthy()
    expect(screen.getByText('—')).toBeTruthy()
    expect(screen.queryByText('Nenhum resultado para esses filtros')).toBeNull()
  })
  it('clears search and status together after an empty filtered result', async () => {
    const user=userEvent.setup(); renderPage(); await screen.findByText('Ana Oliveira')
    vi.mocked(listarAlunos).mockResolvedValue({alunos:[],paginacao:{pagina:1,limite:10,total:0,totalPaginas:0}})
    await user.type(screen.getByRole('searchbox'), 'Nobody')
    await user.click(screen.getByRole('button',{name:'Buscar',exact:true}))
    await user.selectOptions(screen.getByRole('combobox'), 'TRANCADO')
    await screen.findByText('Nenhum resultado para esses filtros')
    await user.click(screen.getByRole('button',{name:'Limpar filtros'}))
    await waitFor(() => expect(listarAlunos).toHaveBeenLastCalledWith({pagina:1,limite:10,busca:undefined,status:undefined}, expect.any(AbortSignal)))
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('')
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('')
  })
  it('prevents repeated pagination while awaiting the next page', async () => {
    const user=userEvent.setup(); renderPage(); await screen.findByText('Ana Oliveira')
    let resolve!: (value: typeof data) => void
    vi.mocked(listarAlunos).mockImplementation(() => new Promise(r => { resolve=r }))
    await user.click(screen.getByRole('button',{name:'Próxima'}))
    expect((screen.getByRole('button',{name:'Próxima'}) as HTMLButtonElement).disabled).toBe(true)
    expect((screen.getByRole('button',{name:'Anterior'}) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText('Ana Oliveira')).toBeTruthy()
    await act(async () => resolve({...data,paginacao:{...data.paginacao,pagina:2}}))
    await waitFor(() => expect((screen.getByRole('button',{name:'Próxima'}) as HTMLButtonElement).disabled).toBe(false))
  })
  it('provides a first-registration action when the academy is empty', async () => {
    vi.mocked(listarAlunos).mockResolvedValue({alunos:[],paginacao:{pagina:1,limite:10,total:0,totalPaginas:0}})
    renderPage(); expect(await screen.findByText('Sua lista de alunos começa aqui')).toBeTruthy()
    expect(screen.getByRole('button',{name:'Cadastrar primeiro aluno'})).toBeTruthy()
  })
  it('shows recoverable request errors', async () => {
    vi.mocked(listarAlunos).mockRejectedValueOnce(new Error('offline'))
    const user=userEvent.setup(); renderPage()
    await screen.findByText('Não foi possível carregar os alunos')
    await user.click(screen.getByRole('button',{name:'Tentar novamente'}))
    expect(await screen.findByText('Ana Oliveira')).toBeTruthy()
  })
  it('associates errors with fields and confirms a successful registration', async () => {
    vi.mocked(criarAluno).mockResolvedValue({aluno:{...aluno,cpf:null,canceladoEm:null,atualizadoEm:'2026-01-01',usuario:{...aluno.usuario,status:'ATIVO'}}})
    const user=userEvent.setup(); renderPage(); await screen.findByText('Ana Oliveira')
    await user.click(screen.getByRole('button',{name:'Cadastrar aluno',exact:true}))
    const dialog=screen.getByRole('dialog');const form=within(dialog)
    await user.click(form.getByRole('button',{name:'Cadastrar aluno',exact:true}))
    await waitFor(() => expect(form.getByLabelText('Nome completo *').getAttribute('aria-invalid')).toBe('true'))
    expect(form.getByLabelText('Nome completo *').getAttribute('aria-describedby')).toBe('cadastro-nome-erro')
    await user.type(form.getByLabelText('Nome completo *'), 'Ana Oliveira')
    await user.type(form.getByLabelText('E-mail *'), 'ana@example.com')
    await user.click(form.getByRole('button',{name:'Cadastrar aluno',exact:true}))
    expect(await screen.findByText('Cadastro de Ana Oliveira concluído com sucesso.')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(criarAluno).toHaveBeenCalledTimes(1)
  })
  it('handles dialog cancellation and restores focus', async () => {
    const user=userEvent.setup(); renderPage(); await screen.findByText('Ana Oliveira')
    const trigger=screen.getByRole('button',{name:'Cadastrar aluno',exact:true})
    await user.click(trigger)
    fireEvent(screen.getByRole('dialog'), new Event('cancel', {cancelable:true}))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(trigger)
    expect(document.body.style.overflow).toBe('')
  })
})
