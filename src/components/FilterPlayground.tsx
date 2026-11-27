import { useState } from 'react'
import { FILTER_NAMES, paeth } from '../lib/png'

type Props = {
  /** Previous row (raw bytes) */
  above?: number[]
  /** Current row (raw bytes) */
  row?: number[]
  /** Bytes per pixel */
  bpp?: number
}

const parse = (text: string) =>
  text
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((n) => Math.max(0, Math.min(255, Number(n) || 0)))

// Applies a filter in the encoding direction: Filtered(x) = Raw(x) - predictor
function filterRow(type: number, raw: number[], prior: number[], bpp: number) {
  return raw.map((value, x) => {
    const a = x >= bpp ? raw[x - bpp] : 0
    const b = prior[x] ?? 0
    const c = x >= bpp ? (prior[x - bpp] ?? 0) : 0
    const predictor = [0, a, b, Math.floor((a + b) / 2), paeth(a, b, c)][type]
    return { value: (value - predictor + 256) & 0xff, predictor }
  })
}

export function FilterPlayground({
  above = [100, 100, 100, 110, 110, 110, 120, 120, 120, 130, 130, 130],
  row = [102, 102, 102, 112, 112, 112, 122, 122, 122, 132, 132, 132],
  bpp = 3,
}: Props) {
  const [aboveText, setAboveText] = useState(above.join(' '))
  const [rowText, setRowText] = useState(row.join(' '))
  const prior = parse(aboveText)
  const raw = parse(rowText)

  return (
    <div className="tool">
      <div className="filter-inputs">
        <label>
          Ster li fo9 (Prior)
          <input value={aboveText} onChange={(e) => setAboveText(e.target.value)} />
        </label>
        <label>
          Ster l7ali (Raw)
          <input value={rowText} onChange={(e) => setRowText(e.target.value)} />
        </label>
        <span className="tool-readout">bpp = {bpp}</span>
      </div>
      <table className="data-table">
        <thead>
          <tr>
            <th>Filter</th>
            <th>Natija (li kattkhzen)</th>
            <th>Sum |x|</th>
          </tr>
        </thead>
        <tbody>
          {FILTER_NAMES.map((name, type) => {
            const out = filterRow(type, raw, prior, bpp)
            // Values near 0 or 255 are "small" (255 = -1), which compresses well
            const cost = out.reduce((s, o) => s + Math.min(o.value, 256 - o.value), 0)
            return (
              <tr key={name}>
                <th>
                  {type} · {name}
                </th>
                <td>
                  <code>{out.map((o) => o.value).join(' ')}</code>
                </td>
                <td>{cost}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="tool-readout">
        Kol ma kan "Sum |x|" sghir, kol ma kanu l'ar9am 9rab l 0 w t3awdo bzaf, w deflate kay-compressihom 7sen.
        (255 = -1, so kat7seb sghira.)
      </p>
    </div>
  )
}
