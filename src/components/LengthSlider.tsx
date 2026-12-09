/** @file Presents a physical size on a slider using the editor's selected unit. */
import { displayLength, type Unit } from '@/document/units'

interface LengthSliderProps {
  label: string
  value: number
  min: number
  max: number
  unit: Unit
  onChange: (value: number) => void
}

export default function LengthSlider({ label, value, min, max, unit, onChange }: LengthSliderProps) {
  const display = `${displayLength(value, unit)} ${unit}`
  return (
    <label className="length-slider">
      <span>{label}</span><output>{display}</output>
      <input type="range" min={min} max={max} step={0.025} value={value} aria-label={label}
        aria-valuetext={display} onChange={event => onChange(event.target.valueAsNumber)} />
    </label>
  )
}
