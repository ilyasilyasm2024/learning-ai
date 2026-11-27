import { useState } from 'react'
import { diverging, grayCss, rgb } from '../lib/colors'
import { KERNELS, at, conv2d, convAt, fmtWeight, outputSize, sumsToZero, type Grid } from '../lib/conv'
import { DivergingLegend } from './DivergingLegend'

type Props = {
  /** Gray image, values 0..1 (normalized). Default: a bright 3×3 square on black, 7×7 */
  image?: Grid
  /** Kernel id from KERNELS */
  kernel?: string
  /** Show padding and stride controls */
  advanced?: boolean
}

const SQUARE: Grid = Array.from({ length: 7 }, (_, y) =>
  Array.from({ length: 7 }, (_, x) => (x >= 2 && x <= 4 && y >= 2 && y <= 4 ? 1 : 0)),
)

const CELL = 40

// Slides a 3×3 kernel over a small image, one position at a time
export function ConvStepper({ image = SQUARE, kernel: kernelId = 'sobel-x', advanced }: Props) {
  const [kid, setKid] = useState(kernelId)
  const [pad, setPad] = useState(0)
  const [stride, setStride] = useState(1)
  const [step, setStep] = useState(0)

  const kernel = KERNELS.find((k) => k.id === kid)!
  const k = kernel.weights.length
  const H = image.length
  const W = image[0].length
  const outH = outputSize(H, k, pad, stride)
  const outW = outputSize(W, k, pad, stride)
  const total = outH * outW
  const s = Math.min(step, total - 1)
  const oy = Math.floor(s / outW)
  const ox = s % outW
  // window top-left in image coordinates (can be -1 with padding)
  const wy = oy * stride - pad
  const wx = ox * stride - pad

  const out = conv2d(image, kernel.weights, pad, stride)
  const signed = sumsToZero(kernel.weights)
  const maxAbs = Math.max(1e-9, ...out.flat().map(Math.abs))
  const outColor = (v: number) => (signed ? rgb(diverging(v, maxAbs)) : grayCss(v))

  const reset = (fn: () => void) => {
    fn()
    setStep(0)
  }

  const inWin = (y: number, x: number) => y >= wy && y < wy + k && x >= wx && x < wx + k

  return (
    <div className="tool">
      <div className="tool-controls">
        <select className="select" value={kid} onChange={(e) => reset(() => setKid(e.target.value))}>
          {KERNELS.map((kk) => (
            <option key={kk.id} value={kk.id}>
              {kk.name}
            </option>
          ))}
        </select>
        {advanced && (
          <>
            <div className="segmented">
              {[0, 1].map((p) => (
                <button key={p} className={p === pad ? 'active' : ''} onClick={() => reset(() => setPad(p))}>
                  padding {p}
                </button>
              ))}
            </div>
            <div className="segmented">
              {[1, 2].map((st) => (
                <button key={st} className={st === stride ? 'active' : ''} onClick={() => reset(() => setStride(st))}>
                  stride {st}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="segmented">
          <button onClick={() => setStep(0)}>⏮</button>
          <button onClick={() => setStep(Math.max(0, s - 1))}>◀ 9bel</button>
          <button onClick={() => setStep(Math.min(total - 1, s + 1))}>Mn ba3d ▶</button>
          <button onClick={() => setStep(total - 1)}>⏭</button>
        </div>
      </div>

      <div className="conv-layout">
        <div className="conv-channel">
          <div className="tool-readout">
            Input {H}×{W}
            {pad > 0 && ' + padding (0)'}
          </div>
          <div className="pixel-grid" style={{ gridTemplateColumns: `repeat(${W + 2 * pad}, ${CELL}px)` }}>
            {Array.from({ length: H + 2 * pad }, (_, py) =>
              Array.from({ length: W + 2 * pad }, (_, px) => {
                const y = py - pad
                const x = px - pad
                const isPad = y < 0 || y >= H || x < 0 || x >= W
                const v = at(image, y, x)
                return (
                  <div
                    key={`${px}-${py}`}
                    className={`pixel conv-cell ${inWin(y, x) ? 'in-window' : ''} ${isPad ? 'pad-cell' : ''}`}
                    style={{ width: CELL, height: CELL, background: isPad ? 'var(--bg)' : grayCss(v), outlineColor: '#e0a526', ...(v > 0.5 && { color: '#000', textShadow: 'none' }) }}
                  >
                    {fmtWeight(v)}
                  </div>
                )
              }),
            )}
          </div>
        </div>

        <div className="conv-channel">
          <div className="tool-readout">Kernel (poids)</div>
          <div className="pixel-grid" style={{ gridTemplateColumns: `repeat(${k}, ${CELL}px)` }}>
            {kernel.weights.flat().map((w, i) => (
              <div key={i} className={`pixel conv-cell kernel-cell ${w > 0 ? 'w-pos' : w < 0 ? 'w-neg' : ''}`} style={{ width: CELL, height: CELL }}>
                {fmtWeight(w)}
              </div>
            ))}
          </div>
          <div className="tool-readout" style={{ marginTop: '0.6rem' }}>
            Darb (pixel × poids)
          </div>
          <div className="pixel-grid" style={{ gridTemplateColumns: `repeat(${k}, ${CELL}px)` }}>
            {kernel.weights.flatMap((row, dy) =>
              row.map((w, dx) => {
                const p = w * at(image, wy + dy, wx + dx)
                return (
                  <div key={`${dx}-${dy}`} className="pixel conv-cell kernel-cell" style={{ width: CELL, height: CELL, color: p > 0 ? '#3987e5' : p < 0 ? '#e66767' : 'var(--muted)' }}>
                    {fmtWeight(p)}
                  </div>
                )
              }),
            )}
          </div>
        </div>

        <div className="conv-channel">
          <div className="tool-readout">
            Output {outH}×{outW}
          </div>
          <div className="pixel-grid" style={{ gridTemplateColumns: `repeat(${outW}, ${CELL}px)` }}>
            {out.flatMap((row, y) =>
              row.map((v, x) => {
                const i = y * outW + x
                const done = i <= s
                return (
                  <div
                    key={`${x}-${y}`}
                    className={`pixel conv-cell ${i === s ? 'in-window' : ''}`}
                    title={done ? `output (${x}, ${y}) = ${fmtWeight(v)}` : undefined}
                    style={{ width: CELL, height: CELL, background: done ? outColor(v) : 'var(--bg)', outlineColor: '#e0a526', color: done ? '#fff' : 'var(--muted)' }}
                  >
                    {done ? fmtWeight(v) : '?'}
                  </div>
                )
              }),
            )}
          </div>
          {signed && <DivergingLegend maxAbs={maxAbs} />}
        </div>
      </div>

      <div className="stepper-eq">
        <div>{kernel.note}</div>
        <div className="stepper-main">
          output ({ox}, {oy}) = Σ (pixel × poids) = {fmtWeight(convAt(image, kernel.weights, wy, wx))}
          <span className="tool-readout">
            {' '}
            · khatwa {s + 1} / {total}
          </span>
        </div>
      </div>
    </div>
  )
}
