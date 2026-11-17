import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import UserRatings from './UserRatings'

const vehicles = [
  { id: 'dolphin', name: 'BYD Dolphin' },
  { id: 'shark', name: 'BYD Shark' },
]

it('shows zero-safe summary and an empty collection', () => {
  render(
    <UserRatings
      vehicles={vehicles}
      selectedVehicleId="dolphin"
      loadRatings={() => []}
      saveRating={vi.fn()}
    />,
  )

  expect(screen.getByText('Sin valoraciones')).toBeInTheDocument()
  expect(screen.getByText('Sé la primera persona en compartir su experiencia.')).toBeInTheDocument()
})

it('validates required name and score and focuses the first error', async () => {
  const user = userEvent.setup()
  render(
    <UserRatings
      vehicles={vehicles}
      selectedVehicleId="dolphin"
      loadRatings={() => []}
      saveRating={vi.fn()}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'Guardar valoración' }))

  expect(screen.getByText('Ingresa tu nombre.')).toBeInTheDocument()
  expect(screen.getByText('Selecciona una puntuación de 1 a 5 estrellas.')).toBeInTheDocument()
  expect(screen.getByLabelText('Nombre')).toHaveFocus()
})

it('saves, prepends, and immediately aggregates a valid rating', async () => {
  const user = userEvent.setup()
  const saveRating = vi.fn((value) => ({
    ...value,
    id: 'new',
    createdAt: '2026-11-16T15:00:00.000Z',
  }))
  render(
    <UserRatings
      vehicles={vehicles}
      selectedVehicleId="dolphin"
      loadRatings={() => []}
      saveRating={saveRating}
    />,
  )

  await user.type(screen.getByLabelText('Nombre'), 'Ana')
  await user.click(screen.getByRole('radio', { name: '5 estrellas' }))
  await user.type(screen.getByLabelText('Comentario opcional'), 'Muy cómodo')
  await user.click(screen.getByRole('button', { name: 'Guardar valoración' }))

  expect(saveRating).toHaveBeenCalledWith({
    name: 'Ana',
    vehicleId: 'dolphin',
    rating: 5,
    comment: 'Muy cómodo',
  })
  expect(screen.getByText('5,0')).toBeInTheDocument()
  expect(screen.getByText('Muy cómodo')).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Valoración guardada en este navegador.')
})

it('preserves form values and announces a storage failure', async () => {
  const user = userEvent.setup()
  render(
    <UserRatings
      vehicles={vehicles}
      selectedVehicleId="dolphin"
      loadRatings={() => []}
      saveRating={() => { throw new Error('full') }}
    />,
  )

  await user.type(screen.getByLabelText('Nombre'), 'Ana')
  await user.click(screen.getByRole('radio', { name: '4 estrellas' }))
  await user.click(screen.getByRole('button', { name: 'Guardar valoración' }))

  expect(screen.getByRole('alert')).toHaveTextContent('No pudimos guardar la valoración en este navegador.')
  expect(screen.getByLabelText('Nombre')).toHaveValue('Ana')
  expect(screen.getByRole('radio', { name: '4 estrellas' })).toBeChecked()
})

it('announces a read failure without hiding the form', () => {
  render(
    <UserRatings
      vehicles={vehicles}
      selectedVehicleId="dolphin"
      loadRatings={() => { throw new Error('corrupt') }}
      saveRating={vi.fn()}
    />,
  )

  expect(screen.getByRole('alert')).toHaveTextContent('No pudimos leer las valoraciones guardadas en este navegador.')
  expect(screen.getByRole('button', { name: 'Guardar valoración' })).toBeInTheDocument()
})

it('clears a transient read warning after a later save succeeds', async () => {
  const user = userEvent.setup()
  const saveRating = vi.fn((value) => ({
    ...value,
    id: 'recovered',
    createdAt: '2026-11-16T15:00:00.000Z',
  }))
  render(
    <UserRatings
      vehicles={vehicles}
      selectedVehicleId="dolphin"
      loadRatings={() => { throw new Error('temporarily blocked') }}
      saveRating={saveRating}
    />,
  )

  expect(screen.getByRole('alert')).toHaveTextContent('No pudimos leer las valoraciones guardadas')
  await user.type(screen.getByLabelText('Nombre'), 'Ana')
  await user.click(screen.getByRole('radio', { name: '5 estrellas' }))
  await user.click(screen.getByRole('button', { name: 'Guardar valoración' }))

  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Valoración guardada en este navegador.')
})

it('renders newest reviews first', () => {
  render(
    <UserRatings
      vehicles={vehicles}
      selectedVehicleId="dolphin"
      loadRatings={() => [
        { id: 'old', name: 'Ana', vehicleId: 'dolphin', rating: 3, comment: 'Anterior', createdAt: '2026-11-15T15:00:00.000Z' },
        { id: 'new', name: 'Luis', vehicleId: 'shark', rating: 5, comment: 'Reciente', createdAt: '2026-11-16T15:00:00.000Z' },
      ]}
      saveRating={vi.fn()}
    />,
  )

  const reviews = screen.getAllByRole('article')
  expect(within(reviews[0]).getByText('Reciente')).toBeInTheDocument()
  expect(within(reviews[1]).getByText('Anterior')).toBeInTheDocument()
})

it('provides complete accessible names for distribution rows and review scores', () => {
  render(
    <UserRatings
      vehicles={vehicles}
      selectedVehicleId="dolphin"
      loadRatings={() => [
        { id: 'one', name: 'Ana', vehicleId: 'dolphin', rating: 5, comment: '', createdAt: '2026-11-16T13:00:00.000Z' },
        { id: 'two', name: 'Luis', vehicleId: 'shark', rating: 5, comment: '', createdAt: '2026-11-16T14:00:00.000Z' },
        { id: 'three', name: 'Mara', vehicleId: 'dolphin', rating: 3, comment: '', createdAt: '2026-11-16T15:00:00.000Z' },
      ]}
      saveRating={vi.fn()}
    />,
  )

  expect(
    screen.getByRole('group', { name: '5 estrellas: 2 valoraciones, 66,7 %' }),
  ).toBeInTheDocument()
  expect(screen.getAllByRole('img', { name: '5 de 5 estrellas' })).toHaveLength(2)
  expect(screen.getByRole('img', { name: '3 de 5 estrellas' })).toBeInTheDocument()
})
