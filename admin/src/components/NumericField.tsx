import { useId, useState } from 'react'
import './NumericField.css'

/** Applies on Enter or Aplică, so a half-typed number never moves the picture. */
export default function NumericField({ label, value, min, max, integer = false, onApply }: {
  label: string, value: number, min: number, max: number, integer?: boolean, onApply: (value: number) => void
}) {
  const id = useId()
  const [text, setText] = useState(String(Number(value.toFixed(6))))
  const [previous, setPrevious] = useState(value)
  const [error, setError] = useState('')
  if (previous !== value) {
    setPrevious(value)
    setText(String(Number(value.toFixed(6))))
    setError('')
  }
  function apply() {
    const next = text.trim() ? Number(text.replace(',', '.')) : NaN
    if (!Number.isFinite(next) || next < min || next > max || integer && !Number.isInteger(next)) {
      setError(`Introdu ${integer ? 'un număr întreg' : 'un număr'} între ${min} și ${max}.`)
      return
    }
    setError('')
    onApply(next)
  }
  return <div className="form-field">
    <label htmlFor={id}>{label}</label>
    <div className="number-input">
      <input id={id} type="number" min={min} max={max} step={integer ? 1 : 'any'} value={text}
        aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => setText(event.currentTarget.value)}
        onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); apply() } }} />
      <button type="button" onClick={apply} aria-label={`Aplică ${label}`}>Aplică</button>
    </div>
    {error && <p className="field-error" id={`${id}-error`} role="alert">{error}</p>}
  </div>
}
