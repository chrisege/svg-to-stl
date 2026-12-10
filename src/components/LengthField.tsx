/** @file Edits a physical length while allowing unfinished numeric input and unit switching. */
import { useEffect, useState } from 'react'
import { Input } from './ui/input'
import { displayLength, toMillimeters, type Unit, units } from '@/document/units'

interface LengthFieldProps {
  label: string
  value: number
  unit: Unit
  min?: number
  max?: number
  onChange: (value: number) => void
}

export default function LengthField({ label, value, unit, min = 0, max = 500, onChange }: LengthFieldProps) {
  const [draft, setDraft] = useState<string | null>(null)
  useEffect(() => setDraft(null), [unit])
  useEffect(() => {
    if (draft && Math.abs(toMillimeters(Number(draft), unit) - value) > 0.000001) setDraft(null)
  }, [value])
  // Native spinners use min as their step origin. Align it to the current fractional inch.
  const inches = Number(displayLength(value, 'in'))
  const minimum = min / units[unit].millimeters
  const stepOrigin = inches - Math.floor((inches - minimum) * 10 + 1e-8) / 10
  return (
    <label className="length-field">
      <span>{label}</span>
      <span className="length-control">
        <Input
          type="number"
          inputMode="decimal"
          min={unit === 'in' ? Number(stepOrigin.toFixed(3)) : minimum}
          max={max / units[unit].millimeters}
          step={unit === 'in' ? 0.1 : 'any'}
          value={draft ?? displayLength(value, unit)}
          onChange={event => {
            const raw = event.currentTarget.value
            setDraft(raw)
            if (raw === '') return
            const mm = toMillimeters(Number(raw), unit)
            if (Number.isFinite(mm) && mm >= min && mm <= max) onChange(mm)
          }}
          onBlur={event => {
            const raw = event.currentTarget.value
            if (draft !== null && raw !== '') {
              const mm = toMillimeters(Number(raw), unit)
              if (Number.isFinite(mm)) onChange(Math.max(min, Math.min(max, mm)))
            }
            setDraft(null)
          }}
          onKeyDown={event => {
            if (event.key === 'Enter') event.currentTarget.blur()
            if (unit !== 'in' || !['ArrowUp', 'ArrowDown'].includes(event.key)) return
            event.preventDefault()
            const delta = event.key === 'ArrowUp' ? 2.54 : -2.54
            setDraft(null)
            onChange(Math.max(min, Math.min(max, value + delta)))
          }}
        />
        <span className="length-unit" aria-hidden="true">{unit}</span>
      </span>
    </label>
  )
}
