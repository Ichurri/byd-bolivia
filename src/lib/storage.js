const KEYS = {
  quote: 'byd-demo:quotes:v1',
  testDrive: 'byd-demo:test-drives:v1',
  rating: 'byd-demo:ratings:v1',
}

export function saveLead(type, lead, storage = window.localStorage, factories = {}) {
  const key = KEYS[type]
  if (!key) throw new Error('Tipo de solicitud desconocido.')

  const id = factories.id ?? (() => crypto.randomUUID())
  const now = factories.now ?? (() => new Date().toISOString())
  const current = JSON.parse(storage.getItem(key) || '[]')
  const record = { ...lead, id: id(), createdAt: now() }

  storage.setItem(key, JSON.stringify([...current, record]))
  return record
}

export function clearDemoData(storage = window.localStorage) {
  Object.values(KEYS).forEach((key) => storage.removeItem(key))
}

function isCanonicalTimestamp(value) {
  if (typeof value !== 'string') return false
  const timestamp = Date.parse(value)
  return !Number.isNaN(timestamp) && new Date(timestamp).toISOString() === value
}

function isStoredRating(value, validVehicleIds) {
  return value
    && typeof value.id === 'string'
    && value.id.length > 0
    && typeof value.name === 'string'
    && value.name.trim().length > 0
    && typeof value.vehicleId === 'string'
    && (!validVehicleIds || validVehicleIds.includes(value.vehicleId))
    && Number.isInteger(value.rating)
    && value.rating >= 1
    && value.rating <= 5
    && typeof value.comment === 'string'
    && isCanonicalTimestamp(value.createdAt)
}

export function loadRatings(storage = window.localStorage, validVehicleIds) {
  try {
    const parsed = JSON.parse(storage.getItem(KEYS.rating) || '[]')
    if (!Array.isArray(parsed)) throw new Error('invalid ratings')
    const ids = new Set()
    for (const record of parsed) {
      if (!isStoredRating(record, validVehicleIds) || ids.has(record.id)) throw new Error('invalid rating')
      ids.add(record.id)
    }
    return parsed
  } catch {
    throw new Error('No pudimos leer las valoraciones guardadas.')
  }
}

export function saveRating(rating, storage = window.localStorage, factories = {}, validVehicleIds) {
  const id = factories.id ?? (() => crypto.randomUUID())
  const now = factories.now ?? (() => new Date().toISOString())
  const current = loadRatings(storage, validVehicleIds)
  const record = { ...rating, id: id(), createdAt: now() }

  storage.setItem(KEYS.rating, JSON.stringify([...current, record]))
  return record
}
