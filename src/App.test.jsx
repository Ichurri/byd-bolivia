import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach } from 'vitest'
import App from './App'

beforeEach(() => window.localStorage.clear())

it('renders the showroom navigation and primary action', () => {
  render(<App />)

  expect(screen.getByRole('navigation', { name: /principal/i })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /ver modelos/i })).toHaveAttribute('href', '#modelos')
  expect(screen.getByRole('heading', { name: 'Opiniones de conductores.' })).toBeInTheDocument()
  expect(screen.getAllByRole('radio')).toHaveLength(5)
})

it('removes persisted ratings from storage and the visible collection', async () => {
  const user = userEvent.setup()
  window.localStorage.setItem('byd-demo:ratings:v1', JSON.stringify([{
    id: 'rating-1',
    name: 'Ana',
    vehicleId: 'dolphin-mini',
    rating: 5,
    comment: 'Excelente',
    createdAt: '2026-11-16T15:00:00.000Z',
  }]))
  render(<App />)

  expect(await screen.findByText('Excelente')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: /borrar datos guardados/i }))
  await user.click(screen.getByRole('button', { name: /confirmar eliminación/i }))

  expect(window.localStorage.getItem('byd-demo:ratings:v1')).toBeNull()
  await waitFor(() => expect(screen.queryByText('Excelente')).not.toBeInTheDocument())
  expect(screen.getByText('Sin valoraciones')).toBeInTheDocument()
})
