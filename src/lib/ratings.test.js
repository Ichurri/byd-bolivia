import { describe, expect, it } from 'vitest'
import { summarizeRatings, validateRating } from './ratings'

const vehicleIds = ['dolphin', 'shark']

describe('validateRating', () => {
  it('normalizes a valid rating', () => {
    expect(validateRating({ name: '  Ana  ', vehicleId: 'dolphin', rating: 5, comment: '  Excelente  ' }, vehicleIds)).toEqual({
      value: { name: 'Ana', vehicleId: 'dolphin', rating: 5, comment: 'Excelente' },
      errors: {},
    })
  })

  it('rejects missing identity, unknown vehicle, and a score outside one to five', () => {
    expect(validateRating({ name: ' ', vehicleId: 'unknown', rating: 6, comment: '' }, vehicleIds).errors).toEqual({
      name: 'Ingresa tu nombre.',
      vehicleId: 'Selecciona un modelo válido.',
      rating: 'Selecciona una puntuación de 1 a 5 estrellas.',
    })
  })
})

describe('summarizeRatings', () => {
  it('returns zero-safe statistics for an empty collection', () => {
    expect(summarizeRatings([])).toEqual({
      total: 0,
      average: 0,
      counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      percentages: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    })
  })

  it('calculates the average, counts, and percentages', () => {
    expect(summarizeRatings([{ rating: 5 }, { rating: 5 }, { rating: 3 }])).toEqual({
      total: 3,
      average: 13 / 3,
      counts: { 1: 0, 2: 0, 3: 1, 4: 0, 5: 2 },
      percentages: { 1: 0, 2: 0, 3: 100 / 3, 4: 0, 5: 200 / 3 },
    })
  })
})
