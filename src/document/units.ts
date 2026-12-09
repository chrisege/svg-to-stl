/** @file Converts between display units and the model's millimeter coordinates. */
export const units = {
  in: { millimeters: 25.4, decimals: 3, step: 0.01 },
  mm: { millimeters: 1, decimals: 2, step: 0.1 },
  cm: { millimeters: 10, decimals: 3, step: 0.01 },
}

export type Unit = keyof typeof units

export function displayLength(millimeters: number, unit: Unit) {
  return Number((millimeters / units[unit].millimeters).toFixed(units[unit].decimals)).toString()
}

export function toMillimeters(value: number, unit: Unit) {
  return value * units[unit].millimeters
}
