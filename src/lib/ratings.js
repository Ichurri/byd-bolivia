export function validateRating(input, vehicleIds) {
  const value = {
    name: input.name.trim(),
    vehicleId: input.vehicleId,
    rating: Number(input.rating),
    comment: input.comment.trim(),
  }
  const errors = {}

  if (!value.name) errors.name = 'Ingresa tu nombre.'
  if (!vehicleIds.includes(value.vehicleId)) errors.vehicleId = 'Selecciona un modelo válido.'
  if (!Number.isInteger(value.rating) || value.rating < 1 || value.rating > 5) {
    errors.rating = 'Selecciona una puntuación de 1 a 5 estrellas.'
  }

  return { value, errors }
}

export function summarizeRatings(ratings) {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  for (const { rating } of ratings) counts[rating] += 1

  const total = ratings.length
  const average = total ? ratings.reduce((sum, item) => sum + item.rating, 0) / total : 0
  const percentages = Object.fromEntries(
    Object.entries(counts).map(([score, count]) => [score, total ? (count * 100) / total : 0]),
  )

  return { total, average, counts, percentages }
}
