import { useState } from 'react'

type Layout = 'HWC' | 'CHW'
type DType = 'uint8' | 'float32'

type Props = {
  /** pixels[y][x] = [R, G, B]. Default: the 3×2 image from the PNG lesson */
  pixels?: number[][][]
}

const DEFAULT_PIXELS = [
  [[255, 0, 0], [0, 255, 0], [0, 0, 255]],
  [[10, 20, 30], [20, 40, 60], [30, 60, 90]],
]

const CHANNELS = ['R', 'G', 'B']
const CHANNEL_COLORS = ['#ff6b6b', '#51cf66', '#4dabf7']

type Cell = { x: number; y: number; c: number }

// Bytes of a float32 as stored in memory (little-endian, like x86 and ARM)
function float32Bytes(value: number) {
  const view = new DataView(new ArrayBuffer(4))
  view.setFloat32(0, value, true)
  return Array.from(new Uint8Array(view.buffer), (b) => b.toString(16).padStart(2, '0')).join(' ')
}

export function MemoryLayout({ pixels = DEFAULT_PIXELS }: Props) {
  const [layout, setLayout] = useState<Layout>('HWC')
  const [dtype, setDtype] = useState<DType>('uint8')
  const [hover, setHover] = useState<Cell | null>(null)
  const [hoverPixelOnly, setHoverPixelOnly] = useState(false)

  const H = pixels.length
  const W = pixels[0].length
  const C = 3
  const size = dtype === 'uint8' ? 1 : 4

  const indexOf = ({ x, y, c }: Cell) => (layout === 'HWC' ? (y * W + x) * C + c : c * H * W + y * W + x)

  // Memory order: walk the index from 0 to H*W*C and find which (x, y, c) lives there
  const memory: Cell[] = []
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) for (let c = 0; c < C; c++) memory[indexOf({ x, y, c })] = { x, y, c }

  const valueOf = ({ x, y, c }: Cell) => pixels[y][x][c]
  const shown = (cell: Cell) => (dtype === 'uint8' ? String(valueOf(cell)) : (valueOf(cell) / 255).toFixed(3))
  const isHot = (cell: Cell) =>
    hover !== null && cell.x === hover.x && cell.y === hover.y && (hoverPixelOnly || cell.c === hover.c)

  const formula = (cell: Cell) => {
    const i = indexOf(cell)
    const { x, y, c } = cell
    const index =
      layout === 'HWC'
        ? `(y·W + x)·C + c = (${y}·${W} + ${x})·${C} + ${c} = ${i}`
        : `c·H·W + y·W + x = ${c}·${H}·${W} + ${y}·${W} + ${x} = ${i}`
    return `${index} → adresse = début + ${i} × ${size} = début + ${i * size}`
  }

  return (
    <div className="tool">
      <div className="tool-controls">
        <div className="segmented">
          {(['HWC', 'CHW'] as Layout[]).map((l) => (
            <button key={l} className={l === layout ? 'active' : ''} onClick={() => setLayout(l)}>
              {l} {l === 'HWC' ? '(numpy, PNG)' : '(PyTorch)'}
            </button>
          ))}
        </div>
        <div className="segmented">
          {(['uint8', 'float32'] as DType[]).map((d) => (
            <button key={d} className={d === dtype ? 'active' : ''} onClick={() => setDtype(d)}>
              {d} ({d === 'uint8' ? '1 byte' : '4 bytes'})
            </button>
          ))}
        </div>
      </div>

      <div className="memory-layout">
        <div>
          <div className="tool-readout">Tswira ({W}×{H})</div>
          <div className="pixel-grid" style={{ gridTemplateColumns: `repeat(${W}, 64px)` }}>
            {pixels.flatMap((row, y) =>
              row.map(([r, g, b], x) => (
                <div
                  key={`${x}-${y}`}
                  className={`pixel mem-pixel ${hover && hover.x === x && hover.y === y ? 'hot' : ''}`}
                  style={{ width: 64, height: 64, background: `rgb(${r},${g},${b})` }}
                  onMouseEnter={() => {
                    setHover({ x, y, c: 0 })
                    setHoverPixelOnly(true)
                  }}
                  onMouseLeave={() => setHover(null)}
                >
                  ({x},{y})
                </div>
              )),
            )}
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="tool-readout">
            Memory: {H * W * C} ra9m × {size} byte = {H * W * C * size} bytes, mtab3in
          </div>
          <div className="memory">
            {memory.map((cell, i) => (
              <div
                key={i}
                className={`mem-cell ${isHot(cell) ? 'hot' : ''}`}
                style={{ borderTopColor: CHANNEL_COLORS[cell.c] }}
                onMouseEnter={() => {
                  setHover(cell)
                  setHoverPixelOnly(false)
                }}
                onMouseLeave={() => setHover(null)}
              >
                <span className="mem-addr">+{i * size}</span>
                <span className="mem-value">{shown(cell)}</span>
                <span className="mem-tag">
                  {CHANNELS[cell.c]}
                  <sub>
                    {cell.x},{cell.y}
                  </sub>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="tool-readout">
        {hover && !hoverPixelOnly ? (
          <>
            pixel ({hover.x}, {hover.y}) channel {CHANNELS[hover.c]} = {shown(hover)}
            {dtype === 'float32' && ` (bytes f memory: ${float32Bytes(valueOf(hover) / 255)})`}
            <br />
            index = {formula(hover)}
          </>
        ) : hover ? (
          <>
            pixel ({hover.x}, {hover.y}) = [{pixels[hover.y][hover.x].join(', ')}] · les 3 channels dyalo{' '}
            {layout === 'HWC' ? 'mtab3in f memory' : `mfr9in: kol wa7ed f channel dyalo (b3ad ${H * W} ra9m)`}
          </>
        ) : (
          <>Douz b la souris 3la chi pixel wla 3la chi khana f memory.</>
        )}
      </div>
    </div>
  )
}
