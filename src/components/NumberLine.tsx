// Two number lines and arrows between them: shows how a formula moves each value.
// The mapping is linear: top.min → bottom.min and top.max → bottom.max.

type Axis = { min: number; max: number; label: string }

type Props = {
  top: Axis
  bottom: Axis
  values: number[]
  caption?: string
  digits?: number
}

const COLORS = ['#ff6b6b', '#e0a526', '#51cf66', '#4dabf7', '#9b5de5']

export function NumberLine({ top, bottom, values, caption, digits = 2 }: Props) {
  const x0 = 70
  const x1 = 580
  const yTop = 50
  const yBottom = 150
  // Both axes share the same pixel span, so a value sits at the same x on both
  const at = (v: number) => x0 + ((v - top.min) / (top.max - top.min)) * (x1 - x0)
  const mapped = (v: number) => bottom.min + ((v - top.min) / (top.max - top.min)) * (bottom.max - bottom.min)
  const fmt = (v: number) => String(Number(v.toFixed(digits)))

  const axis = (y: number, a: Axis) => (
    <g>
      <line x1={x0} y1={y} x2={x1} y2={y} stroke="#8a93a6" strokeWidth={2} />
      <text x={x0 - 12} y={y + 5} className="svg-dim" textAnchor="end">
        {a.label}
      </text>
      {[x0, x1].map((x) => (
        <line key={x} x1={x} y1={y - 6} x2={x} y2={y + 6} stroke="#8a93a6" strokeWidth={2} />
      ))}
    </g>
  )

  return (
    <figure className="figure">
      <svg viewBox="0 0 640 200" style={{ width: '100%', maxWidth: 640 }}>
        {axis(yTop, top)}
        {axis(yBottom, bottom)}
        <text x={x0} y={yTop - 14} className="svg-tick">{fmt(top.min)}</text>
        <text x={x1} y={yTop - 14} className="svg-tick">{fmt(top.max)}</text>
        <text x={x0} y={yBottom + 26} className="svg-tick">{fmt(bottom.min)}</text>
        <text x={x1} y={yBottom + 26} className="svg-tick">{fmt(bottom.max)}</text>
        {values.map((v, i) => {
          const color = COLORS[i % COLORS.length]
          const x = at(v)
          return (
            <g key={i}>
              <line x1={x} y1={yTop} x2={x} y2={yBottom} stroke={color} strokeWidth={1.5} strokeDasharray="4 3" />
              <circle cx={x} cy={yTop} r={5} fill={color} />
              <circle cx={x} cy={yBottom} r={5} fill={color} />
              {v !== top.min && v !== top.max && (
                <>
                  <text x={x} y={yTop - 14} className="svg-tick" fill={color}>{fmt(v)}</text>
                  <text x={x} y={yBottom + 26} className="svg-tick" fill={color}>{fmt(mapped(v))}</text>
                </>
              )}
            </g>
          )
        })}
      </svg>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}
