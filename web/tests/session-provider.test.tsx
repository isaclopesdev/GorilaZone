import { act, render, screen } from '@testing-library/react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { expect, it, vi } from 'vitest'
import { SessionDataProvider } from '@/app/session-data-provider'

const { auth } = vi.hoisted(() => ({ auth: { sessao: { usuario: { id: 'u1' }, academiaAtual: { id: 'a1', papel: 'ADMINISTRADOR' } } } }))
vi.mock('@/features/auth/context/auth.context', () => ({ useAuth: () => auth }))

it('remounts forms and discards delayed queries across accounts, academies and roles', async () => {
  let finish: (value: string) => void = () => {}
  let requests = 0
  function Screen() {
    const [selection, setSelection] = useState('closed')
    const client = useQueryClient()
    const query = useQuery({ queryKey: ['same-key'], queryFn: () => {
      requests++
      return new Promise<string>(resolve => { finish = resolve })
    } })
    return <><button onClick={() => { setSelection('old modal'); client.setQueryData(['private'], 'old data') }}>Select</button><span>{selection}</span><span>{query.data ?? 'pending'}</span><span>{String(client.getQueryData(['private']) ?? 'empty')}</span></>
  }
  const view = render(<SessionDataProvider><Screen /></SessionDataProvider>)
  for (const next of [
    { usuario: { id: 'u2' }, academiaAtual: { id: 'a1', papel: 'ADMINISTRADOR' } },
    { usuario: { id: 'u2' }, academiaAtual: { id: 'a2', papel: 'ADMINISTRADOR' } },
    { usuario: { id: 'u2' }, academiaAtual: { id: 'a2', papel: 'PROFESSOR' } },
  ]) {
    await act(async () => { screen.getByRole('button', { name: 'Select' }).click() })
    const oldFinish = finish
    auth.sessao = next
    view.rerender(<SessionDataProvider><Screen /></SessionDataProvider>)
    await act(async () => { oldFinish('old response') })
    expect(screen.getByText('closed')).toBeTruthy()
    expect(screen.getByText('pending')).toBeTruthy()
    expect(screen.getByText('empty')).toBeTruthy()
    expect(screen.queryByText('old response')).toBeNull()
    expect(screen.queryByText('old modal')).toBeNull()
  }
  expect(requests).toBe(4)
})
