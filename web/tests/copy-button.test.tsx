import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { CopyButton } from '@/components/ui/copy-button'
it('only confirms copying after the clipboard succeeds', async () => {
  const user=userEvent.setup()
  const write=vi.spyOn(navigator.clipboard,'writeText').mockResolvedValue()
  render(<CopyButton value="GZ-001" label="Copiar matrícula" />)
  await user.click(screen.getByRole('button',{name:'Copiar matrícula'}))
  expect(write).toHaveBeenCalledWith('GZ-001')
  expect(await screen.findByRole('button',{name:'Matrícula copiada'})).toBeTruthy()
})
it('reports clipboard failure without claiming success', async () => {
  const user=userEvent.setup()
  vi.spyOn(navigator.clipboard,'writeText').mockRejectedValue(new Error('denied'))
  render(<CopyButton value="GZ-001" label="Copiar matrícula" />)
  await user.click(screen.getByRole('button',{name:'Copiar matrícula'}))
  expect(await screen.findByText('Não foi possível copiar. Selecione a matrícula e copie manualmente.')).toBeTruthy()
  expect(screen.queryByRole('button',{name:'Matrícula copiada'})).toBeNull()
})
