import { useState } from 'react'

// A 2×2 window slides over the 3 channels; each position gives one output number:
// 12 inputs × 12 weights, summed.

type Props = {
  /** pixels[y][x] = [R, G, B] in 0..255. Default: the 3×2 image from the PNG lesson */
  pixels?: number[][][]
  /** weights[c][dy][dx]. Default: a "red detector": +1 on R, −1 on G and B */
  weights?: number[][][]
}

const DEFAULT_PIXELS = [
  [[255, 0, 0], [0, 255, 0], [0, 0, 255]],
  [[10, 20, 30], [20, 40, 60], [30, 60, 90]],
]

const RED_DETECTOR = [
  [[1, 1], [1, 1]],
  [[-1, -1], [-1, -1]],
  [[-1, -1], [-1, -1]],
]

const NAMES = ['R', 'G', 'B']
const STROKES = ['#ff6b6b', '#51cf66', '#4dabf7']
const K = 2

function tint(v: number, c: number) {
  const n = Math.round(v * 255)
  return c === 0 ? `rgb(${n},0,0)` : c === 1 ? `rgb(0,${n},0)` : `rgb(0,0,${n})`
}

export function ConvWindow({ pixels = DEFAULT_PIXELS, weights = RED_DETECTOR }: Props) {
  const H = pixels.length
  const W = pixels[0].length
  const outW = W - K + 1
  const outH = H - K + 1
  const [pos, setPos] = useState(0)
  const px = pos % outW
  const py = Math.floor(pos / outW)

  // Normalized input, like t in the PyTorch code: t[c][y][x] in 0..1
  const t = [0, 1, 2].map((c) => pixels.map((row) => row.map((p) => p[c] / 255)))

  const outAt = (ox: number, oy: number) => {
    let s = 0
    for (let c = 0; c < 3; c++)
      for (let dy = 0; dy < K; dy++) for (let dx = 0; dx < K; dx++) s += weights[c][dy][dx] * t[c][oy + dy][ox + dx]
    return s
  }

  const inWindow = (x: number, y: number) => x >= px && x < px + K && y >= py && y < py + K

  return (
    <div className="tool">
      <div className="tool-controls">
        <div className="segmented">
          {Array.from({ length: outW * outH }, (_, i) => (
            <button key={i} className={i === pos ? 'active' : ''} onClick={() => setPos(i)}>
              Blasa {i + 1}
            </button>
          ))}
        </div>
        <span className="tool-readout">Bdel l'blasa dyal morba3 2×2</span>
      </div>

      <div className="conv-layout">
        {[0, 1, 2].map((c) => (
          <div key={c} className="conv-channel">
            <div className="tool-readout" style={{ color: STROKES[c] }}>
              Channel {NAMES[c]}
            </div>
            <div className="pixel-grid" style={{ gridTemplateColumns: `repeat(${W}, 48px)` }}>
              {t[c].flatMap((row, y) =>
                row.map((v, x) => (
                  <div
                    key={`${x}-${y}`}
                    className={`pixel conv-cell ${inWindow(x, y) ? 'in-window' : 'out-window'}`}
                    style={{ width: 48, height: 40, background: tint(v, c), outlineColor: STROKES[c] }}
                  >
                    {v.toFixed(2)}
                  </div>
                )),
              )}
            </div>
            <div className="conv-weights">
              poids:
              {weights[c].flat().map((w, i) => (
                <span key={i} className={w > 0 ? 'w-pos' : 'w-neg'}>
                  {w > 0 ? `+${w}` : w}
                </span>
              ))}
            </div>
          </div>
        ))}

        <div className="conv-channel">
          <div className="tool-readout">Output</div>
          <div className="pixel-grid" style={{ gridTemplateColumns: `repeat(${outW}, 64px)` }}>
            {Array.from({ length: outW * outH }, (_, i) => (
              <div key={i} className={`pixel conv-cell ${i === pos ? 'in-window' : 'out-window'}`} style={{ width: 64, height: 40, background: 'var(--bg)', outlineColor: '#e0a526' }}>
                {outAt(i % outW, Math.floor(i / outW)).toFixed(2)}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="stepper-eq">
        {[0, 1, 2].map((c) => {
          const terms = []
          let sub = 0
          for (let dy = 0; dy < K; dy++)
            for (let dx = 0; dx < K; dx++) {
              const v = t[c][py + dy][px + dx]
              sub += weights[c][dy][dx] * v
              const w = weights[c][dy][dx]
              const term = `${Math.abs(w)}×${v.toFixed(2)}`
              terms.push(terms.length === 0 ? (w < 0 ? `−${term}` : term) : w < 0 ? ` − ${term}` : ` + ${term}`)
            }
          return (
            <div key={c} style={{ color: STROKES[c] }}>
              {NAMES[c]}: {terms.join('')} = {sub.toFixed(2)}
            </div>
          )
        })}
        <div className="stepper-main">
          Output (blasa {pos + 1}) = R + G + B = {outAt(px, py).toFixed(2)}
        </div>
      </div>
    </div>
  )
}
