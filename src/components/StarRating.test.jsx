import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import StarRating from './StarRating'

function Harness() {
  const [value, setValue] = useState(0)
  return <StarRating value={value} onChange={setValue} error="" />
}

it('offers five named radio choices and reports selection', async () => {
  const user = userEvent.setup()
  render(<Harness />)

  expect(screen.getAllByRole('radio')).toHaveLength(5)
  await user.click(screen.getByRole('radio', { name: '4 estrellas' }))

  expect(screen.getByRole('radio', { name: '4 estrellas' })).toBeChecked()
})

it('uses native keyboard radio navigation', async () => {
  const user = userEvent.setup()
  render(<Harness />)

  await user.click(screen.getByRole('radio', { name: '2 estrellas' }))
  await user.keyboard('{ArrowRight}')

  expect(screen.getByRole('radio', { name: '3 estrellas' })).toBeChecked()
})
