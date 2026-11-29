/**
 * Controlled numeric input supporting temporary blank edits and range validation.
 * Prevents cursor jumping or forced zeros while typing household counts or distances.
 */
import { useEffect, useState } from 'react'

interface NumberFieldProps {
  id: string
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
}

export function NumberField({ id, label, value, min, max, step, onChange }: NumberFieldProps) {
  const [text, setText] = useState(() => String(value))
  const parsed = text.trim() === '' ? null : Number(text)
  const [editing, setEditing] = useState(false)
  const invalid = parsed !== null && (!Number.isFinite(parsed) || parsed < min || parsed > max)
  const hintId = `${id}-hint`

  useEffect(() => {
    if (!editing) {
      // oxlint-disable-next-line react/set-state-in-effect
      setText(String(value))
    }
  }, [editing, value])

  const commit = (nextText: string) => {
    setText(nextText)
    if (nextText.trim() === '') return
    const nextValue = Number(nextText)
    if (!Number.isFinite(nextValue) || nextValue < min || nextValue > max) return
    onChange(nextValue)
  }

  return (
    <label htmlFor={id}>
      {label}
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={text}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? hintId : undefined}
        onFocus={() => setEditing(true)}
        onChange={event => commit(event.target.value)}
        onBlur={() => {
          setEditing(false)
          if (text.trim() === '' || invalid) setText(String(value))
        }}
      />
      {invalid && (
        <span id={hintId} className="field-hint error" role="alert">
          Enter a value between {min} and {max}.
        </span>
      )}
    </label>
  )
}
