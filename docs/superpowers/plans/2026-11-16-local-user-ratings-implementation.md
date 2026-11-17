# Local User Ratings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a local-only, accessible 1–5 star rating system per BYD vehicle with reactive summary statistics and a visible review collection.

**Architecture:** Pure rating validation and aggregation live in `src/lib/ratings.js`; versioned persistence remains in `src/lib/storage.js`. A native-radio `StarRating` component provides keyboard behavior, while `UserRatings` owns loading, form state, saving, summaries, and review rendering. `App` supplies the canonical vehicles and selected vehicle state.

**Tech Stack:** React 19, JavaScript modules, Phosphor Icons, browser `localStorage`, Vitest, Testing Library, CSS.

---

## File map

- Create `src/lib/ratings.js`: normalize/validate submitted data and calculate aggregate statistics.
- Create `src/lib/ratings.test.js`: unit coverage for validation and summaries.
- Modify `src/lib/storage.js`: add the versioned rating key plus read/save operations.
- Modify `src/lib/storage.test.js`: persistence, corruption, append, and deletion coverage.
- Create `src/components/StarRating.jsx`: accessible controlled one-to-five radio selector.
- Create `src/components/StarRating.test.jsx`: keyboard and selection behavior.
- Create `src/components/UserRatings.jsx`: section composition, form workflow, summary, empty/error states, and review list.
- Create `src/components/UserRatings.test.jsx`: integration coverage for loading, validation, successful save, failure, ordering, and aggregation.
- Modify `src/App.jsx`: mount the feature and connect selected vehicle state.
- Modify `src/App.test.jsx`: assert the section is integrated.
- Modify `src/accessibility.test.jsx`: assert rating controls are named and keyboard reachable.
- Modify `src/styles.css`: responsive option-A presentation and star/control states.
- Modify `src/components/Footer.jsx`: clarify that ratings are also erased.
- Modify `src/components/Footer.test.jsx`: verify privacy copy and clear interaction remain correct.
- Modify `README.md`: document the new local data key and feature.
- Modify `.gitignore`: ignore `.superpowers/` visual-companion scratch files.

### Task 1: Rating domain rules and statistics

**Files:**
- Create: `src/lib/ratings.js`
- Create: `src/lib/ratings.test.js`

- [ ] **Step 1: Write failing unit tests**

Create `src/lib/ratings.test.js`:

```js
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
    expect(summarizeRatings([])).toEqual({ total: 0, average: 0, counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, percentages: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } })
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
```

- [ ] **Step 2: Run the tests and verify RED**

Run: `npm test -- src/lib/ratings.test.js`

Expected: FAIL because `src/lib/ratings.js` does not exist.

- [ ] **Step 3: Implement the pure rating helpers**

Create `src/lib/ratings.js`:

```js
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
    Object.entries(counts).map(([score, count]) => [score, total ? (count / total) * 100 : 0]),
  )
  return { total, average, counts, percentages }
}
```

- [ ] **Step 4: Run unit tests and verify GREEN**

Run: `npm test -- src/lib/ratings.test.js`

Expected: 4 tests pass.

- [ ] **Step 5: Commit the domain layer**

```bash
git add src/lib/ratings.js src/lib/ratings.test.js
git commit -m "feat: add rating validation and summaries"
```

### Task 2: Versioned local persistence

**Files:**
- Modify: `src/lib/storage.js`
- Modify: `src/lib/storage.test.js`

- [ ] **Step 1: Add failing storage tests**

Extend `src/lib/storage.test.js` with imports for `loadRatings` and `saveRating`, then add:

```js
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
    expect(first.id).toBe('rating-1')
    expect(loadRatings(storage)).toHaveLength(2)
  })

  it('rejects malformed stored rating data', () => {
    const storage = createMemoryStorage()
    storage.setItem('byd-demo:ratings:v1', '{bad json')
    expect(() => loadRatings(storage)).toThrow('No pudimos leer las valoraciones guardadas.')
  })
})
```

Update the existing deletion test to seed and assert removal of `byd-demo:ratings:v1`.

- [ ] **Step 2: Run the focused tests and verify RED**

Run: `npm test -- src/lib/storage.test.js`

Expected: FAIL because `loadRatings` and `saveRating` are not exported and the clear operation leaves the rating key intact.

- [ ] **Step 3: Implement storage operations**

Add `rating: 'byd-demo:ratings:v1'` to `KEYS` and append to `src/lib/storage.js`:

```js
export function loadRatings(storage = window.localStorage) {
  try {
    const parsed = JSON.parse(storage.getItem(KEYS.rating) || '[]')
    if (!Array.isArray(parsed)) throw new Error('invalid ratings')
    return parsed
  } catch {
    throw new Error('No pudimos leer las valoraciones guardadas.')
  }
}

export function saveRating(rating, storage = window.localStorage, factories = {}) {
  const id = factories.id ?? (() => crypto.randomUUID())
  const now = factories.now ?? (() => new Date().toISOString())
  const current = loadRatings(storage)
  const record = { ...rating, id: id(), createdAt: now() }
  storage.setItem(KEYS.rating, JSON.stringify([...current, record]))
  return record
}
```

Because `clearDemoData` already loops over all `KEYS`, adding the key makes deletion automatic.

- [ ] **Step 4: Run storage tests and verify GREEN**

Run: `npm test -- src/lib/storage.test.js`

Expected: all storage tests pass.

- [ ] **Step 5: Commit persistence**

```bash
git add src/lib/storage.js src/lib/storage.test.js
git commit -m "feat: persist local vehicle ratings"
```

### Task 3: Accessible star selector

**Files:**
- Create: `src/components/StarRating.jsx`
- Create: `src/components/StarRating.test.jsx`

- [ ] **Step 1: Write failing component tests**

Create `src/components/StarRating.test.jsx`:

```jsx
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
```

- [ ] **Step 2: Run tests and verify RED**

Run: `npm test -- src/components/StarRating.test.jsx`

Expected: FAIL because `StarRating.jsx` does not exist.

- [ ] **Step 3: Implement the native-radio selector**

Create `src/components/StarRating.jsx`:

```jsx
import { Star } from '@phosphor-icons/react'

export default function StarRating({ value, onChange, error }) {
  return (
    <fieldset className="star-field" aria-invalid={Boolean(error)} aria-describedby={error ? 'rating-error' : undefined}>
      <legend>Tu puntuación</legend>
      <div className="star-options">
        {[1, 2, 3, 4, 5].map((score) => (
          <label key={score} className={score <= value ? 'is-filled' : ''}>
            <input type="radio" name="rating" value={score} checked={value === score} onChange={() => onChange(score)} />
            <Star size={30} weight={score <= value ? 'fill' : 'regular'} aria-hidden="true" />
            <span className="sr-only">{score} {score === 1 ? 'estrella' : 'estrellas'}</span>
          </label>
        ))}
      </div>
      {error && <span className="field-error" id="rating-error">{error}</span>}
    </fieldset>
  )
}
```

- [ ] **Step 4: Run selector tests and verify GREEN**

Run: `npm test -- src/components/StarRating.test.jsx`

Expected: 2 tests pass.

- [ ] **Step 5: Commit the selector**

```bash
git add src/components/StarRating.jsx src/components/StarRating.test.jsx
git commit -m "feat: add accessible star selector"
```

### Task 4: Ratings section workflow

**Files:**
- Create: `src/components/UserRatings.jsx`
- Create: `src/components/UserRatings.test.jsx`

- [ ] **Step 1: Write failing integration tests**

Create `src/components/UserRatings.test.jsx` with a two-vehicle fixture and these behaviors:

```jsx
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import UserRatings from './UserRatings'

const vehicles = [{ id: 'dolphin', name: 'BYD Dolphin' }, { id: 'shark', name: 'BYD Shark' }]

it('shows zero-safe summary and an empty collection', () => {
  render(<UserRatings vehicles={vehicles} selectedVehicleId="dolphin" loadRatings={() => []} saveRating={vi.fn()} />)
  expect(screen.getByText('Sin valoraciones')).toBeInTheDocument()
  expect(screen.getByText('Sé la primera persona en compartir su experiencia.')).toBeInTheDocument()
})

it('validates required name and score', async () => {
  const user = userEvent.setup()
  render(<UserRatings vehicles={vehicles} selectedVehicleId="dolphin" loadRatings={() => []} saveRating={vi.fn()} />)
  await user.click(screen.getByRole('button', { name: 'Guardar valoración' }))
  expect(screen.getByText('Ingresa tu nombre.')).toBeInTheDocument()
  expect(screen.getByText('Selecciona una puntuación de 1 a 5 estrellas.')).toBeInTheDocument()
  expect(screen.getByLabelText('Nombre')).toHaveFocus()
})

it('saves, prepends, and immediately aggregates a valid rating', async () => {
  const user = userEvent.setup()
  const saveRating = vi.fn((value) => ({ ...value, id: 'new', createdAt: '2026-11-16T15:00:00.000Z' }))
  render(<UserRatings vehicles={vehicles} selectedVehicleId="dolphin" loadRatings={() => []} saveRating={saveRating} />)
  await user.type(screen.getByLabelText('Nombre'), 'Ana')
  await user.click(screen.getByRole('radio', { name: '5 estrellas' }))
  await user.type(screen.getByLabelText('Comentario opcional'), 'Muy cómodo')
  await user.click(screen.getByRole('button', { name: 'Guardar valoración' }))
  expect(saveRating).toHaveBeenCalledWith({ name: 'Ana', vehicleId: 'dolphin', rating: 5, comment: 'Muy cómodo' })
  expect(screen.getByText('5,0')).toBeInTheDocument()
  expect(screen.getByText('Muy cómodo')).toBeInTheDocument()
})

it('preserves form values and announces a storage failure', async () => {
  const user = userEvent.setup()
  render(<UserRatings vehicles={vehicles} selectedVehicleId="dolphin" loadRatings={() => []} saveRating={() => { throw new Error('full') }} />)
  await user.type(screen.getByLabelText('Nombre'), 'Ana')
  await user.click(screen.getByRole('radio', { name: '4 estrellas' }))
  await user.click(screen.getByRole('button', { name: 'Guardar valoración' }))
  expect(screen.getByRole('alert')).toHaveTextContent('No pudimos guardar la valoración en este navegador.')
  expect(screen.getByLabelText('Nombre')).toHaveValue('Ana')
})

it('renders newest reviews first', () => {
  render(<UserRatings vehicles={vehicles} selectedVehicleId="dolphin" loadRatings={() => [
    { id: 'old', name: 'Ana', vehicleId: 'dolphin', rating: 3, comment: 'Anterior', createdAt: '2026-11-15T15:00:00.000Z' },
    { id: 'new', name: 'Luis', vehicleId: 'shark', rating: 5, comment: 'Reciente', createdAt: '2026-11-16T15:00:00.000Z' },
  ]} saveRating={vi.fn()} />)
  const reviews = screen.getAllByRole('article')
  expect(within(reviews[0]).getByText('Reciente')).toBeInTheDocument()
})
```

- [ ] **Step 2: Run tests and verify RED**

Run: `npm test -- src/components/UserRatings.test.jsx`

Expected: FAIL because `UserRatings.jsx` does not exist.

- [ ] **Step 3: Implement `UserRatings`**

Create `src/components/UserRatings.jsx` with:

```jsx
import { useEffect, useMemo, useRef, useState } from 'react'
import { Star } from '@phosphor-icons/react'
import { summarizeRatings, validateRating } from '../lib/ratings'
import { loadRatings as readRatings, saveRating as persistRating } from '../lib/storage'
import StarRating from './StarRating'

const initialForm = (vehicleId) => ({ name: '', vehicleId, rating: 0, comment: '' })

function RatingSummary({ summary }) {
  return <div className="rating-summary" aria-label="Resumen de valoraciones">
    <div className="rating-average"><strong>{summary.total ? summary.average.toLocaleString('es-BO', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '—'}</strong><span>{summary.total ? 'de 5 estrellas' : 'Sin valoraciones'}</span><small>{summary.total} {summary.total === 1 ? 'valoración' : 'valoraciones'}</small></div>
    <div className="rating-distribution">{[5, 4, 3, 2, 1].map((score) => <div className="rating-bar" key={score}><span>{score} <Star size={13} weight="fill" /></span><div aria-hidden="true"><i style={{ width: `${summary.percentages[score]}%` }} /></div><strong>{summary.counts[score]}</strong></div>)}</div>
  </div>
}

function ReviewList({ ratings, vehicleNames }) {
  if (!ratings.length) return <div className="ratings-empty"><strong>Sé la primera persona en compartir su experiencia.</strong><span>Las valoraciones guardadas aparecerán aquí.</span></div>
  return <div className="review-grid">{ratings.map((item) => <article className="review-card" key={item.id}><div className="review-stars" aria-label={`${item.rating} de 5 estrellas`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={16} weight={index < item.rating ? 'fill' : 'regular'} />)}</div><p>{item.comment || 'Valoración sin comentario.'}</p><footer><strong>{item.name}</strong><span>{vehicleNames[item.vehicleId]} · <time dateTime={item.createdAt}>{new Intl.DateTimeFormat('es-BO', { dateStyle: 'medium' }).format(new Date(item.createdAt))}</time></span></footer></article>)}</div>
}

export default function UserRatings({ vehicles, selectedVehicleId, onVehicleChange = () => {}, loadRatings = readRatings, saveRating = persistRating }) {
  const [ratings, setRatings] = useState([])
  const [form, setForm] = useState(() => initialForm(selectedVehicleId))
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('')
  const [storageError, setStorageError] = useState('')
  const formRef = useRef(null)
  const vehicleIds = useMemo(() => vehicles.map(({ id }) => id), [vehicles])
  const vehicleNames = useMemo(() => Object.fromEntries(vehicles.map(({ id, name }) => [id, name])), [vehicles])
  const summary = useMemo(() => summarizeRatings(ratings), [ratings])
  const orderedRatings = useMemo(() => [...ratings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [ratings])

  useEffect(() => { try { setRatings(loadRatings()) } catch { setStorageError('No pudimos leer las valoraciones guardadas en este navegador.') } }, [loadRatings])
  useEffect(() => { setForm((current) => ({ ...current, vehicleId: selectedVehicleId })) }, [selectedVehicleId])
  useEffect(() => {
    if (Object.keys(errors).length) {
      formRef.current?.querySelector('input[aria-invalid="true"], select[aria-invalid="true"], .star-field[aria-invalid="true"] input')?.focus()
    }
  }, [errors])

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const submit = (event) => {
    event.preventDefault()
    const result = validateRating(form, vehicleIds)
    setErrors(result.errors); setStatus(''); setStorageError('')
    if (Object.keys(result.errors).length) return
    try {
      const record = saveRating(result.value)
      setRatings((current) => [record, ...current])
      setForm(initialForm(selectedVehicleId))
      setStatus('Valoración guardada en este navegador.')
    } catch { setStorageError('No pudimos guardar la valoración en este navegador.') }
  }

  return <section className="ratings-section" id="opiniones" aria-labelledby="ratings-title"><div className="section-shell"><div className="section-heading"><p className="eyebrow">Experiencias locales</p><h2 id="ratings-title">Opiniones de conductores.</h2><p>Valora un modelo y consulta la recopilación guardada únicamente en este navegador.</p></div><div className="ratings-layout"><RatingSummary summary={summary} /><form ref={formRef} className="rating-form" onSubmit={submit} noValidate><div className="form-intro"><h3>Comparte tu experiencia</h3><p>Tu valoración no sale de este dispositivo.</p></div><div className="rating-form-grid"><div className="field-block"><label htmlFor="rating-name">Nombre</label><input id="rating-name" value={form.name} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'rating-name-error' : undefined} onChange={(event) => set('name', event.target.value)} />{errors.name && <span className="field-error" id="rating-name-error">{errors.name}</span>}</div><div className="field-block"><label htmlFor="rating-vehicle">Modelo BYD</label><select id="rating-vehicle" value={form.vehicleId} aria-invalid={Boolean(errors.vehicleId)} aria-describedby={errors.vehicleId ? 'rating-vehicle-error' : undefined} onChange={(event) => { set('vehicleId', event.target.value); onVehicleChange(event.target.value) }}>{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.name}</option>)}</select>{errors.vehicleId && <span className="field-error" id="rating-vehicle-error">{errors.vehicleId}</span>}</div><StarRating value={form.rating} onChange={(value) => set('rating', value)} error={errors.rating} /><div className="field-block rating-comment"><label htmlFor="rating-comment">Comentario opcional</label><textarea id="rating-comment" value={form.comment} onChange={(event) => set('comment', event.target.value)} /></div></div><button className="button rating-submit" type="submit">Guardar valoración</button><p className="form-status" role="status">{status}</p>{storageError && <p className="form-alert" role="alert">{storageError}</p>}</form></div><div className="reviews-heading"><h3>Valoraciones guardadas</h3><span>{summary.total}</span></div><ReviewList ratings={orderedRatings} vehicleNames={vehicleNames} /></div></section>
}
```

When implementing, format the returned JSX across readable lines without changing behavior. Keep each internal component focused on presentation.

- [ ] **Step 4: Run section tests and verify GREEN**

Run: `npm test -- src/components/UserRatings.test.jsx`

Expected: 5 tests pass.

- [ ] **Step 5: Commit the workflow**

```bash
git add src/components/UserRatings.jsx src/components/UserRatings.test.jsx
git commit -m "feat: add local ratings workflow"
```

### Task 5: App integration, visual design, privacy, and documentation

**Files:**
- Modify: `src/App.jsx`
- Modify: `src/App.test.jsx`
- Modify: `src/accessibility.test.jsx`
- Modify: `src/styles.css`
- Modify: `src/components/Footer.jsx`
- Modify: `src/components/Footer.test.jsx`
- Modify: `README.md`
- Modify: `.gitignore`

- [ ] **Step 1: Add failing integration assertions**

In `src/App.test.jsx`, add:

```jsx
expect(screen.getByRole('heading', { name: 'Opiniones de conductores.' })).toBeInTheDocument()
expect(screen.getAllByRole('radio')).toHaveLength(5)
```

In `src/accessibility.test.jsx`, add:

```jsx
expect(screen.getByRole('group', { name: 'Tu puntuación' })).toBeInTheDocument()
for (const score of [1, 2, 3, 4, 5]) {
  expect(screen.getByRole('radio', { name: `${score} ${score === 1 ? 'estrella' : 'estrellas'}` })).toBeInTheDocument()
}
```

In `src/components/Footer.test.jsx`, assert the privacy description contains `solicitudes y valoraciones`.

- [ ] **Step 2: Run integration tests and verify RED**

Run: `npm test -- src/App.test.jsx src/accessibility.test.jsx src/components/Footer.test.jsx`

Expected: FAIL because the ratings section is not mounted and the footer copy does not mention ratings.

- [ ] **Step 3: Mount the section and update privacy copy**

Import `UserRatings` in `src/App.jsx` and place it after `CommercialSections`:

```jsx
<UserRatings
  vehicles={vehicles}
  selectedVehicleId={selectedVehicleId}
  onVehicleChange={setSelectedVehicleId}
/>
```

Change the footer privacy description to:

```jsx
<span>Puedes eliminar en cualquier momento todas las solicitudes y valoraciones guardadas aquí.</span>
```

- [ ] **Step 4: Add option-A styling and responsive states**

Append focused styles to `src/styles.css` for:

```css
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.ratings-section { background: #0b1119; border-top: 1px solid var(--line); }
.ratings-layout { display: grid; grid-template-columns: .8fr 1.2fr; gap: 18px; margin-top: 48px; align-items: stretch; }
.rating-summary, .rating-form { border: 1px solid var(--line); border-radius: var(--radius-card); background: linear-gradient(145deg, rgba(22,33,48,.9), rgba(11,17,25,.98)); }
.rating-summary { padding: clamp(26px, 4vw, 44px); display: grid; align-content: center; gap: 34px; }
.rating-average { display: flex; flex-direction: column; }.rating-average strong { font-size: clamp(4rem, 8vw, 7rem); line-height: .85; letter-spacing: -.08em; }.rating-average span { margin-top: 18px; color: #d8e3ef; }.rating-average small { margin-top: 6px; color: var(--muted); }
.rating-distribution { display: grid; gap: 10px; }.rating-bar { display: grid; grid-template-columns: 44px 1fr 24px; align-items: center; gap: 10px; color: var(--muted); font-size: .72rem; }.rating-bar > span { display: inline-flex; align-items: center; gap: 4px; }.rating-bar svg, .review-stars { color: #ffc552; }.rating-bar > div { height: 7px; overflow: hidden; border-radius: 99px; background: #253241; }.rating-bar i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #397fd4, #72b4ff); }
.rating-form { padding: clamp(24px, 4vw, 42px); }.rating-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 28px; }.rating-comment, .star-field { grid-column: span 2; }.star-field { margin: 0; padding: 0; border: 0; }.star-field legend { color: #cad5e2; font-size: .72rem; font-weight: 700; margin-bottom: 10px; }.star-options { display: flex; gap: 7px; }.star-options label { width: 48px; height: 48px; display: grid; place-items: center; border: 1px solid var(--line); border-radius: 50%; color: #738195; cursor: pointer; transition: color .2s ease, border-color .2s ease, transform .2s ease; }.star-options label:hover, .star-options label.is-filled { color: #ffc552; border-color: rgba(255,197,82,.55); }.star-options label:has(input:focus-visible) { outline: 3px solid color-mix(in srgb, var(--accent) 75%, white); outline-offset: 3px; }.star-options input { position: absolute; opacity: 0; }.rating-submit { width: 100%; margin-top: 22px; }.rating-form .form-status, .rating-form .form-alert { margin: 16px 0 0; }
.reviews-heading { display: flex; justify-content: space-between; align-items: center; margin-top: 56px; padding-bottom: 18px; border-bottom: 1px solid var(--line); }.reviews-heading h3 { margin: 0; font-size: 1.35rem; }.reviews-heading span { min-width: 34px; height: 34px; display: grid; place-items: center; border: 1px solid var(--line); border-radius: 50%; color: var(--muted); font-size: .75rem; }
.review-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 18px; }.review-card { min-width: 0; padding: 22px; border: 1px solid var(--line); border-radius: 14px; background: rgba(16,23,34,.72); }.review-stars { display: flex; gap: 2px; }.review-card > p { min-height: 3.4em; margin: 18px 0 26px; color: #d7e0eb; line-height: 1.65; }.review-card footer { display: flex; flex-direction: column; gap: 5px; padding-top: 16px; border-top: 1px solid var(--line); }.review-card footer span { color: var(--muted); font-size: .7rem; }.ratings-empty { margin-top: 18px; min-height: 180px; display: grid; place-content: center; text-align: center; gap: 8px; border: 1px dashed var(--line); border-radius: var(--radius-card); color: var(--muted); }.ratings-empty strong { color: var(--text); }
```

Add under `@media (max-width: 900px)`:

```css
.ratings-layout { grid-template-columns: 1fr; }
.review-grid { grid-template-columns: 1fr 1fr; }
```

Add under `@media (max-width: 767px)`:

```css
.rating-form-grid { grid-template-columns: 1fr; }
.rating-comment, .star-field { grid-column: auto; }
.review-grid { grid-template-columns: 1fr; }
```

- [ ] **Step 5: Update docs and ignore visual scratch files**

Add `.superpowers/` to `.gitignore`. In `README.md`, add rating and aggregation capabilities to the introduction, add `byd-demo:ratings:v1` under data/privacy, and state that locally entered ratings never leave the browser.

- [ ] **Step 6: Run integration tests and verify GREEN**

Run: `npm test -- src/App.test.jsx src/accessibility.test.jsx src/components/Footer.test.jsx`

Expected: all focused integration tests pass.

- [ ] **Step 7: Commit integration and presentation**

```bash
git add .gitignore README.md src/App.jsx src/App.test.jsx src/accessibility.test.jsx src/styles.css src/components/Footer.jsx src/components/Footer.test.jsx
git commit -m "feat: integrate vehicle ratings experience"
```

### Task 6: Full verification and delivery audit

**Files:**
- Verify all files named above.

- [ ] **Step 1: Run the complete test suite**

Run: `npm test`

Expected: all Vitest files pass with zero failures.

- [ ] **Step 2: Run the production build**

Run: `npm run build`

Expected: Vite exits with code 0 and writes the production bundle to `dist/`.

- [ ] **Step 3: Inspect repository hygiene and whitespace**

Run: `git diff --check && git status --short`

Expected: no whitespace errors; only intended changes or a clean worktree after task commits. `.superpowers/` must not appear because it is ignored.

- [ ] **Step 4: Check acceptance criteria against evidence**

Confirm from tests and rendered structure that:

- scores are restricted to integer values one through five;
- every rating references a catalog vehicle;
- refresh persistence uses `byd-demo:ratings:v1`;
- summary and ordered list update in the same render cycle after save;
- empty and storage-error states are explicit;
- footer deletion covers rating data;
- keyboard-accessible native radios and labelled form controls are present;
- no network client or backend dependency was added.

- [ ] **Step 5: Commit any verification-only correction, if one was required**

If verification required a code correction, first add a failing regression test, apply the minimal fix, rerun the focused and full checks, then commit only those correction files with a message describing the corrected behavior. If no correction was required, do not create an empty commit.
