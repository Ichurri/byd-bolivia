import { describe, expect, it } from 'vitest'
import { clearDemoData, loadRatings, saveLead, saveRating } from './storage'

function createMemoryStorage() {
  const values = new Map()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  }
}

describe('saveLead', () => {
  it('appends a stamped quotation record', () => {
    const storage = createMemoryStorage()
    const record = saveLead('quote', { name: 'Ana' }, storage, {
      id: () => 'lead-1',
      now: () => '2026-09-30T14:00:00.000Z',
    })

    expect(record).toEqual({ name: 'Ana', id: 'lead-1', createdAt: '2026-09-30T14:00:00.000Z' })
    expect(JSON.parse(storage.getItem('byd-demo:quotes:v1'))).toEqual([record])
  })

  it('rejects an unknown request type', () => {
    expect(() => saveLead('unknown', {}, createMemoryStorage())).toThrow('Tipo de solicitud desconocido.')
  })
})

describe('clearDemoData', () => {
  it('removes quotation, test-drive, and rating records', () => {
    const storage = createMemoryStorage()
    storage.setItem('byd-demo:quotes:v1', '[]')
    storage.setItem('byd-demo:test-drives:v1', '[]')
    storage.setItem('byd-demo:ratings:v1', '[]')

    clearDemoData(storage)

    expect(storage.getItem('byd-demo:quotes:v1')).toBeNull()
    expect(storage.getItem('byd-demo:test-drives:v1')).toBeNull()
    expect(storage.getItem('byd-demo:ratings:v1')).toBeNull()
  })
})

describe('ratings storage', () => {
  it('loads an empty collection when ratings have not been saved', () => {
    expect(loadRatings(createMemoryStorage())).toEqual([])
  })

  it('appends a stamped rating record', () => {
    const storage = createMemoryStorage()
    const first = saveRating({ name: 'Ana', vehicleId: 'dolphin', rating: 5, comment: '' }, storage, {
      id: () => 'rating-1',
      now: () => '2026-11-16T14:00:00.000Z',
    })
    saveRating({ name: 'Luis', vehicleId: 'shark', rating: 4, comment: 'Fuerte' }, storage, {
      id: () => 'rating-2',
      now: () => '2026-11-16T15:00:00.000Z',
    })

    expect(first).toEqual({
      name: 'Ana',
      vehicleId: 'dolphin',
      rating: 5,
      comment: '',
      id: 'rating-1',
      createdAt: '2026-11-16T14:00:00.000Z',
    })
    expect(loadRatings(storage)).toHaveLength(2)
  })

  it('rejects malformed stored rating data', () => {
    const storage = createMemoryStorage()
    storage.setItem('byd-demo:ratings:v1', '{bad json')

    expect(() => loadRatings(storage)).toThrow('No pudimos leer las valoraciones guardadas.')
  })

  it.each([
    ['missing id', { name: 'Ana', vehicleId: 'dolphin', rating: 5, comment: '', createdAt: '2026-11-16T14:00:00.000Z' }],
    ['invalid rating', { id: 'rating-1', name: 'Ana', vehicleId: 'dolphin', rating: 8, comment: '', createdAt: '2026-11-16T14:00:00.000Z' }],
    ['invalid date', { id: 'rating-1', name: 'Ana', vehicleId: 'dolphin', rating: 5, comment: '', createdAt: 'not-a-date' }],
    ['non-ISO date', { id: 'rating-1', name: 'Ana', vehicleId: 'dolphin', rating: 5, comment: '', createdAt: 'March 1 2027' }],
    ['unknown vehicle', { id: 'rating-1', name: 'Ana', vehicleId: 'unknown', rating: 5, comment: '', createdAt: '2026-11-16T14:00:00.000Z' }],
  ])('rejects a stored record with %s', (_case, record) => {
    const storage = createMemoryStorage()
    storage.setItem('byd-demo:ratings:v1', JSON.stringify([record]))

    expect(() => loadRatings(storage, ['dolphin', 'shark'])).toThrow('No pudimos leer las valoraciones guardadas.')
  })

  it('rejects duplicate stored rating ids', () => {
    const storage = createMemoryStorage()
    const record = {
      id: 'rating-1',
      name: 'Ana',
      vehicleId: 'dolphin',
      rating: 5,
      comment: '',
      createdAt: '2026-11-16T14:00:00.000Z',
    }
    storage.setItem('byd-demo:ratings:v1', JSON.stringify([record, record]))

    expect(() => loadRatings(storage, ['dolphin', 'shark'])).toThrow('No pudimos leer las valoraciones guardadas.')
  })
})
