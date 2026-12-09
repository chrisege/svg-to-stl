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
  return (
    <label className="length-field">
      <span>{label}</span>
      <span className="length-control">
        <Input
          type="number"
          inputMode="decimal"
          min={min / units[unit].millimeters}
          max={max / units[unit].millimeters}
          step="any"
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
          onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur() }}
        />
        <span className="length-unit" aria-hidden="true">{unit}</span>
      </span>
    </label>
  )
}
