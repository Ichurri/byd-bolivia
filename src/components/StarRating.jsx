import { Star } from '@phosphor-icons/react'

export default function StarRating({ value, onChange, error }) {
  return (
    <fieldset
      className="star-field"
      aria-invalid={Boolean(error)}
      aria-describedby={error ? 'rating-error' : undefined}
    >
      <legend>Tu puntuación</legend>
      <div className="star-options">
        {[1, 2, 3, 4, 5].map((score) => (
          <label key={score} className={score <= value ? 'is-filled' : ''}>
            <input
              type="radio"
              name="rating"
              value={score}
              checked={value === score}
              onChange={() => onChange(score)}
            />
            <Star size={30} weight={score <= value ? 'fill' : 'regular'} aria-hidden="true" />
            <span className="sr-only">{score} {score === 1 ? 'estrella' : 'estrellas'}</span>
          </label>
        ))}
      </div>
      {error && <span className="field-error" id="rating-error">{error}</span>}
    </fieldset>
  )
}
