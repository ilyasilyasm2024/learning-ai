import { useState } from 'react'
import { diverging, rgb } from '../lib/colors'
import { DivergingLegend } from './DivergingLegend'

type Props = {
  /** Gray values 0..255 of one row of pixels */
  values?: number[]
}

// One row of pixels and the difference between neighbors: an edge is where it jumps
export function EdgeRow({ values: initial = [30, 30, 30, 30, 30, 200, 200, 200, 200, 200] }: Props) {
  const [text, setText] = useState(initial.join(' '))
  const values = text
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((n) => Math.max(0, Math.min(255, Number(n) || 0)))
  const diffs = values.slice(1).map((v, i) => v - values[i])
  const maxAbs = Math.max(1, ...diffs.map(Math.abs))
  const biggest = diffs.findIndex((d) => Math.abs(d) === maxAbs)

  const CELL = 52
  return (
    <div className="tool">
      <div className="filter-inputs">
        <label>
          Ster dyal pixels (gray 0..255), bdel l'ar9am:
          <input value={text} onChange={(e) => setText(e.target.value)} />
        </label>
      </div>

      <div className="edge-row">
        <div className="step-label edge-label">Pixels</div>
        {values.map((v, i) => (
          <div key={i} className="step-cell edge-pixel" style={{ width: CELL, background: `rgb(${v},${v},${v})` }}>
            {v}
          </div>
        ))}
      </div>
      <div className="edge-row">
        <div className="step-label edge-label">Far9 m3a jaro (limn − lisr)</div>
        {/* half-cell shift: each difference sits between the two pixels it compares */}
        <div style={{ width: CELL / 2 - 2 }} />
        {diffs.map((d, i) => (
          <div
            key={i}
            className={`step-cell edge-pixel ${i === biggest && d !== 0 ? 'edge-max' : ''}`}
            style={{ width: CELL, background: rgb(diverging(d, maxAbs)) }}
          >
            {d > 0 ? `+${d}` : d}
          </div>
        ))}
      </div>

      <DivergingLegend maxAbs={maxAbs} negLabel="kayghma9" posLabel="kayduwa" />
      <p className="tool-readout">
        Fin l'far9 kbir (⬛→⬜ wla ⬜→⬛), kayn <b>7aj</b>. Fin l'far9 0, l'pixels b7al b7al: walo.
      </p>
    </div>
  )
}
