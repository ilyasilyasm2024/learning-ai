// Shows an image as 3 stacked grids of numbers (R in front, then G, then B):
// the H × W × 3 "tensor" a model receives.

type Props = {
  /** pixels[y][x] = [R, G, B]. Default: the 3×2 image from the PNG lesson */
  pixels?: number[][][]
  caption?: string
}

const DEFAULT_PIXELS = [
  [[255, 0, 0], [0, 255, 0], [0, 0, 255]],
  [[10, 20, 30], [20, 40, 60], [30, 60, 90]],
]

const NAMES = ['R', 'G', 'B']
const STROKES = ['#ff6b6b', '#51cf66', '#4dabf7']
const CELL = 48
const DX = 44 // how far each layer moves right
const DY = 38 // and up

export function TensorStack({ pixels = DEFAULT_PIXELS, caption }: Props) {
  const H = pixels.length
  const W = pixels[0].length
  const left = 40
  const top = 20 + 2 * DY
  const width = left + W * CELL + 2 * DX + 70
  const height = top + H * CELL + 50

  const layer = (c: number) => {
    const ox = left + c * DX
    const oy = top - c * DY
    return (
      <g key={c}>
        {pixels.flatMap((row, y) =>
          row.map((p, x) => {
            const v = p[c]
            const fill = c === 0 ? `rgb(${v},0,0)` : c === 1 ? `rgb(0,${v},0)` : `rgb(0,0,${v})`
            return (
              <g key={`${x}-${y}`}>
                <rect x={ox + x * CELL} y={oy + y * CELL} width={CELL} height={CELL} fill={fill} stroke={STROKES[c]} strokeWidth={1} />
                <text x={ox + x * CELL + CELL / 2} y={oy + y * CELL + CELL / 2 + 5} className="svg-num">
                  {v}
                </text>
              </g>
            )
          }),
        )}
        {/* bottom-right corner: the only spot the next layer doesn't cover */}
        <text x={ox + W * CELL + 6} y={oy + H * CELL - 4} fill={STROKES[c]} fontSize={13} fontWeight={700}>
          {NAMES[c]} (c={c})
        </text>
      </g>
    )
  }

  return (
    <figure className="figure">
      <svg viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: width, width: '100%' }}>
        {[2, 1, 0].map(layer)}
        {/* dimension labels on the front layer */}
        <text x={left + (W * CELL) / 2} y={top + H * CELL + 22} className="svg-dim">
          W = {W} (l3ard)
        </text>
        <text x={left - 12} y={top + (H * CELL) / 2} className="svg-dim" transform={`rotate(-90 ${left - 12} ${top + (H * CELL) / 2})`}>
          H = {H} (tol)
        </text>
      </svg>
      <figcaption>
        {caption ?? `Tswira ${W}×${H} = 3 grilles (R, G, B) fo9 ba3dhom → ${H} × ${W} × 3 = ${H * W * 3} ra9m`}
      </figcaption>
    </figure>
  )
}
