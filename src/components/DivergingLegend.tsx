import { DIVERGING } from '../lib/colors'

// Color key for diverging maps: what red, gray and blue mean
export function DivergingLegend({ maxAbs, negLabel = 'sale (−)', posLabel = 'mouja (+)' }: { maxAbs: number; negLabel?: string; posLabel?: string }) {
  const v = Number(maxAbs.toFixed(2))
  return (
    <div className="div-legend">
      <span>
        −{v} {negLabel}
      </span>
      <div
        className="div-legend-bar"
        style={{ background: `linear-gradient(to right, ${DIVERGING.neg}, ${DIVERGING.mid}, ${DIVERGING.pos})` }}
      />
      <span>
        +{v} {posLabel}
      </span>
      <span className="div-legend-zero">gray = 0 (walo)</span>
    </div>
  )
}
