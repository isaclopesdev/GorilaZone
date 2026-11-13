import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { RelatoriosPage } from '@/features/relatorios/pages/relatorios-page'
import { buscarRelatorioFinanceiro, buscarRelatorioFrequencia } from '@/features/relatorios/services/relatorios.service'

vi.mock('@/features/auth/context/auth.context', () => ({ useAuth: () => ({ sessao: { academiaAtual: { papel: 'RECEPCIONISTA' } } }) }))
vi.mock('@/features/relatorios/services/relatorios.service', () => ({ buscarRelatorioFinanceiro: vi.fn(), buscarRelatorioFrequencia: vi.fn() }))

it('retries only frequency for reception after a failed request', async () => {
  vi.mocked(buscarRelatorioFrequencia).mockRejectedValue(new Error('offline'))
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><RelatoriosPage /></QueryClientProvider>)
  await screen.findByRole('heading', { name: 'Relatórios indisponíveis' })
  await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
  await waitFor(() => expect(buscarRelatorioFrequencia).toHaveBeenCalledTimes(2))
  expect(buscarRelatorioFinanceiro).not.toHaveBeenCalled()
})
