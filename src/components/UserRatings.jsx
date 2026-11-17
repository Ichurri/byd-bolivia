import { useEffect, useMemo, useRef, useState } from 'react'
import { Star } from '@phosphor-icons/react'
import { summarizeRatings, validateRating } from '../lib/ratings'
import { loadRatings as readRatings, saveRating as persistRating } from '../lib/storage'
import StarRating from './StarRating'

const initialForm = (vehicleId) => ({ name: '', vehicleId, rating: 0, comment: '' })
const noop = () => {}

function RatingSummary({ summary }) {
  const average = summary.total
    ? summary.average.toLocaleString('es-BO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    : '—'

  return (
    <div className="rating-summary" aria-label="Resumen de valoraciones">
      <div className="rating-average">
        <strong>{average}</strong>
        <span>{summary.total ? 'de 5 estrellas' : 'Sin valoraciones'}</span>
        <small>{summary.total} {summary.total === 1 ? 'valoración' : 'valoraciones'}</small>
      </div>
      <div className="rating-distribution">
        {[5, 4, 3, 2, 1].map((score) => (
          <div
            className="rating-bar"
            key={score}
            role="group"
            aria-label={`${score} ${score === 1 ? 'estrella' : 'estrellas'}: ${summary.counts[score]} ${summary.counts[score] === 1 ? 'valoración' : 'valoraciones'}, ${summary.percentages[score].toLocaleString('es-BO', { maximumFractionDigits: 1 })} %`}
          >
            <span>{score} <Star size={13} weight="fill" aria-hidden="true" /></span>
            <div aria-hidden="true"><i style={{ width: `${summary.percentages[score]}%` }} /></div>
            <strong>{summary.counts[score]}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

function ReviewList({ ratings, vehicleNames }) {
  if (!ratings.length) {
    return (
      <div className="ratings-empty">
        <strong>Sé la primera persona en compartir su experiencia.</strong>
        <span>Las valoraciones guardadas aparecerán aquí.</span>
      </div>
    )
  }

  return (
    <div className="review-grid">
      {ratings.map((item) => (
        <article className="review-card" key={item.id}>
          <div className="review-stars" role="img" aria-label={`${item.rating} de 5 estrellas`}>
            {Array.from({ length: 5 }, (_, index) => (
              <Star key={index} size={16} weight={index < item.rating ? 'fill' : 'regular'} aria-hidden="true" />
            ))}
          </div>
          <p>{item.comment || 'Valoración sin comentario.'}</p>
          <footer>
            <strong>{item.name}</strong>
            <span>
              {vehicleNames[item.vehicleId]} ·{' '}
              <time dateTime={item.createdAt}>
                {new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium' }).format(new Date(item.createdAt))}
              </time>
            </span>
          </footer>
        </article>
      ))}
    </div>
  )
}

export default function UserRatings({
  vehicles,
  selectedVehicleId,
  onVehicleChange = noop,
  loadRatings,
  saveRating,
  resetVersion = 0,
}) {
  const [ratings, setRatings] = useState([])
  const [form, setForm] = useState(() => initialForm(selectedVehicleId))
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('')
  const [loadError, setLoadError] = useState('')
  const [saveError, setSaveError] = useState('')
  const formRef = useRef(null)
  const vehicleIds = useMemo(() => vehicles.map(({ id }) => id), [vehicles])
  const vehicleNames = useMemo(
    () => Object.fromEntries(vehicles.map(({ id, name }) => [id, name])),
    [vehicles],
  )
  const summary = useMemo(() => summarizeRatings(ratings), [ratings])
  const orderedRatings = useMemo(
    () => [...ratings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [ratings],
  )

  useEffect(() => {
    try {
      const storedRatings = loadRatings ? loadRatings() : readRatings(undefined, vehicleIds)
      setRatings(storedRatings)
      setLoadError('')
    } catch {
      setLoadError('No pudimos leer las valoraciones guardadas en este navegador.')
    }
  }, [loadRatings, resetVersion, vehicleIds])

  useEffect(() => {
    setForm((current) => ({ ...current, vehicleId: selectedVehicleId }))
  }, [selectedVehicleId])

  useEffect(() => {
    if (Object.keys(errors).length) {
      formRef.current
        ?.querySelector('input[aria-invalid="true"], select[aria-invalid="true"], .star-field[aria-invalid="true"] input')
        ?.focus()
    }
  }, [errors])

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const submit = (event) => {
    event.preventDefault()
    const result = validateRating(form, vehicleIds)
    setErrors(result.errors)
    setStatus('')
    setSaveError('')
    if (Object.keys(result.errors).length) return

    try {
      const record = saveRating
        ? saveRating(result.value)
        : persistRating(result.value, undefined, {}, vehicleIds)
      setRatings((current) => [record, ...current])
      setForm(initialForm(selectedVehicleId))
      setLoadError('')
      setStatus('Valoración guardada en este navegador.')
    } catch {
      setSaveError('No pudimos guardar la valoración en este navegador.')
    }
  }

  return (
    <section className="ratings-section" id="opiniones" aria-labelledby="ratings-title">
      <div className="section-shell">
        <div className="section-heading">
          <p className="eyebrow">Experiencias locales</p>
          <h2 id="ratings-title">Opiniones de conductores.</h2>
          <p>Valora un modelo y consulta la recopilación guardada únicamente en este navegador.</p>
        </div>

        <div className="ratings-layout">
          <RatingSummary summary={summary} />
          <form ref={formRef} className="rating-form" onSubmit={submit} noValidate>
            <div className="form-intro">
              <h3>Comparte tu experiencia</h3>
              <p>Tu valoración no sale de este dispositivo.</p>
            </div>
            <div className="rating-form-grid">
              <div className="field-block">
                <label htmlFor="rating-name">Nombre</label>
                <input
                  id="rating-name"
                  value={form.name}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'rating-name-error' : undefined}
                  autoComplete="name"
                  onChange={(event) => set('name', event.target.value)}
                />
                {errors.name && <span className="field-error" id="rating-name-error">{errors.name}</span>}
              </div>
              <div className="field-block">
                <label htmlFor="rating-vehicle">Modelo BYD</label>
                <select
                  id="rating-vehicle"
                  value={form.vehicleId}
                  aria-invalid={Boolean(errors.vehicleId)}
                  aria-describedby={errors.vehicleId ? 'rating-vehicle-error' : undefined}
                  onChange={(event) => {
                    set('vehicleId', event.target.value)
                    onVehicleChange(event.target.value)
                  }}
                >
                  {vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>{vehicle.name}</option>
                  ))}
                </select>
                {errors.vehicleId && (
                  <span className="field-error" id="rating-vehicle-error">{errors.vehicleId}</span>
                )}
              </div>
              <StarRating
                value={form.rating}
                onChange={(value) => set('rating', value)}
                error={errors.rating}
              />
              <div className="field-block rating-comment">
                <label htmlFor="rating-comment">Comentario opcional</label>
                <textarea
                  id="rating-comment"
                  value={form.comment}
                  onChange={(event) => set('comment', event.target.value)}
                />
              </div>
            </div>
            <button className="button rating-submit" type="submit">Guardar valoración</button>
            <p className="form-status" role="status">{status}</p>
            {loadError && <p className="form-alert" role="alert">{loadError}</p>}
            {saveError && <p className="form-alert" role="alert">{saveError}</p>}
          </form>
        </div>

        <div className="reviews-heading">
          <h3>Valoraciones guardadas</h3>
          <span>{summary.total}</span>
        </div>
        <ReviewList ratings={orderedRatings} vehicleNames={vehicleNames} />
      </div>
    </section>
  )
}
