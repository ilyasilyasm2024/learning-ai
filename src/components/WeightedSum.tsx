import { useState } from 'react'

// inputs × weights → Σ → output. The gray formula is one; later, so is a neuron.

type Input = { label: string; value: number; color?: string }

type Props = {
  inputs: Input[]
  weights: number[]
  bias?: number
  outputLabel?: string
  /** Paint the output box as a gray pixel of that value */
  grayOutput?: boolean
  /** Let the reader change the input values */
  editable?: boolean
  digits?: number
}

export function WeightedSum({ inputs, weights, bias = 0, outputLabel = 'out', grayOutput, editable, digits = 1 }: Props) {
  const [values, setValues] = useState(inputs.map((i) => i.value))
  const products = values.map((v, i) => v * weights[i])
  const total = products.reduce((s, p) => s + p, 0) + bias

  const n = inputs.length
  const rowH = 80
  const height = n * rowH + 20
  const sx = 340 // Σ position
  const sy = height / 2
  const ox = 490

  return (
    <div className="tool">
      <svg viewBox={`0 0 600 ${height}`} style={{ width: '100%', maxWidth: 600, display: 'block', margin: '0 auto' }}>
        <defs>
          <marker id="ws-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#8a93a6" />
          </marker>
        </defs>
        {inputs.map((input, i) => {
          const y = 10 + rowH / 2 + i * rowH
          const color = input.color ?? '#8a93a6'
          return (
            <g key={i}>
              <line x1={88} y1={y} x2={sx - 30} y2={sy} stroke={color} strokeWidth={2} markerEnd="url(#ws-arrow)" />
              <circle cx={60} cy={y} r={28} fill="var(--bg)" stroke={color} strokeWidth={2.5} />
              <text x={60} y={y - 4} className="svg-label" fill={color}>
                {input.label}
              </text>
              <text x={60} y={y + 13} className="svg-value">
                {values[i]}
              </text>
              {/* label 40% of the way to Σ: above lines going down, below lines going up */}
              <text x={88 + (sx - 118) * 0.4} y={y + (sy - y) * 0.4 + (y > sy ? 22 : -10)} className="svg-weight">
                × {weights[i]}
                <tspan className="svg-product"> = {products[i].toFixed(digits)}</tspan>
              </text>
            </g>
          )
        })}
        <circle cx={sx} cy={sy} r={28} fill="var(--bg)" stroke="#e0a526" strokeWidth={2.5} />
        <text x={sx} y={sy + 9} className="svg-sigma">
          Σ
        </text>
        <line x1={sx + 30} y1={sy} x2={ox - 4} y2={sy} stroke="#8a93a6" strokeWidth={2} markerEnd="url(#ws-arrow)" />
        {bias !== 0 && (
          <text x={sx + 60} y={sy - 10} className="svg-weight">
            + {bias}
          </text>
        )}
        <rect
          x={ox}
          y={sy - 32}
          width={84}
          height={64}
          rx={6}
          fill={grayOutput ? `rgb(${Math.round(total)},${Math.round(total)},${Math.round(total)})` : 'var(--bg)'}
          stroke="#d8dce6"
          strokeWidth={2}
        />
        <text x={ox + 42} y={sy - 40} className="svg-label" fill="#d8dce6">
          {outputLabel}
        </text>
        <text x={ox + 42} y={sy + 6} className="svg-num">
          {total.toFixed(digits)}
        </text>
      </svg>

      <div className="stepper-eq">
        <div className="stepper-main">
          {values.map((v, i) => `${weights[i]}×${v}`).join(' + ')}
          {bias !== 0 && ` + ${bias}`} = {total.toFixed(digits)}
          {grayOutput && <> ≈ {Math.round(total)}</>}
        </div>
      </div>

      {editable && (
        <div className="tool-controls" style={{ marginTop: '0.8rem', marginBottom: 0 }}>
          {inputs.map((input, i) => (
            <label key={i}>
              {input.label}
              <input
                type="number"
                min={0}
                max={255}
                value={values[i]}
                className="num-input"
                onChange={(e) => setValues(values.map((v, j) => (j === i ? Math.max(0, Math.min(255, Number(e.target.value))) : v)))}
              />
            </label>
          ))}
          <span className="tool-readout">Bdel l'ar9am w chouf natija</span>
        </div>
      )}
    </div>
  )
}
