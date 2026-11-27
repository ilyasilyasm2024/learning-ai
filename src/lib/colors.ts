// Diverging scale for values around 0 (dark theme): negative = red, 0 = neutral gray, positive = blue.
// Poles and midpoint follow the dataviz palette (red ↔ blue, gray midpoint).

const NEG = [0xe6, 0x67, 0x67]
const MID = [0x38, 0x38, 0x35]
const POS = [0x39, 0x87, 0xe5]

export const DIVERGING = { neg: '#e66767', mid: '#383835', pos: '#3987e5' }

export function diverging(v: number, maxAbs: number): [number, number, number] {
  const t = maxAbs === 0 ? 0 : Math.min(1, Math.abs(v) / maxAbs)
  const pole = v < 0 ? NEG : POS
  return [0, 1, 2].map((i) => Math.round(MID[i] + (pole[i] - MID[i]) * t)) as [number, number, number]
}

export const rgb = ([r, g, b]: number[]) => `rgb(${r},${g},${b})`

/** 0..1 gray value → css color (clamped) */
export function grayCss(v: number) {
  const n = Math.round(Math.max(0, Math.min(1, v)) * 255)
  return `rgb(${n},${n},${n})`
}
