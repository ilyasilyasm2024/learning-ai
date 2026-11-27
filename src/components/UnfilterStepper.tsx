import { useState } from 'react'
import { FILTER_NAMES, paeth } from '../lib/png'

type Props = {
  /** The real pixel bytes of this row (what we want to get back) */
  raw: number[]
  /** The row above, already decoded */
  prior: number[]
  bpp?: number
  type?: number
  /** Let the reader switch filter type */
  selectable?: boolean
}

function predictorOf(type: number, a: number, b: number, c: number) {
  return [0, a, b, Math.floor((a + b) / 2), paeth(a, b, c)][type]
}

const FORMULAS = ['0', 'a', 'b', '⌊(a + b) / 2⌋', 'Paeth(a, b, c)']

// Walks through decoding one scanline, byte by byte, highlighting the neighbors used
export function UnfilterStepper({ raw, prior, bpp = 3, type: initialType = 1, selectable }: Props) {
  const [type, setType] = useState(initialType)
  const [x, setX] = useState(0)
  const n = raw.length

  // What the encoder stored (the decoder only sees this row and the prior row)
  const filtered = raw.map((v, i) => {
    const a = i >= bpp ? raw[i - bpp] : 0
    const c = i >= bpp ? prior[i - bpp] : 0
    return (v - predictorOf(type, a, prior[i], c) + 256) & 0xff
  })

  const a = x >= bpp ? raw[x - bpp] : 0
  const b = prior[x]
  const c = x >= bpp ? prior[x - bpp] : 0
  const p = predictorOf(type, a, b, c)
  const used = { a: [1, 3, 4].includes(type), b: [2, 3, 4].includes(type), c: type === 4 }

  const cell = (key: string, value: number | string, cls: string, tag?: string) => (
    <div key={key} className={`step-cell ${cls}`}>
      {tag && <span className="step-tag">{tag}</span>}
      {value}
    </div>
  )

  return (
    <div className="tool">
      <div className="tool-controls">
        {selectable && (
          <div className="segmented">
            {FILTER_NAMES.map((name, t) => (
              <button key={name} className={t === type ? 'active' : ''} onClick={() => setType(t)}>
                {t} · {name}
              </button>
            ))}
          </div>
        )}
        <div className="segmented">
          <button onClick={() => setX(0)}>⏮</button>
          <button onClick={() => setX(Math.max(0, x - 1))}>◀ 9bel</button>
          <button onClick={() => setX(Math.min(n - 1, x + 1))}>Mn ba3d ▶</button>
        </div>
        <span className="tool-readout">
          byte x = {x} / {n - 1} · bpp = {bpp}
        </span>
      </div>

      <div className="stepper-rows" style={{ gridTemplateColumns: `11rem repeat(${n}, 3rem)` }}>
        <div className="step-label">Ster li fo9 (Prior)</div>
        {prior.map((v, i) =>
          cell(`p${i}`, v, `${i === x && used.b ? 'hl-b' : ''} ${i === x - bpp && used.c ? 'hl-c' : ''}`, i === x && used.b ? 'b' : i === x - bpp && used.c ? 'c' : undefined),
        )}

        <div className="step-label">Mkhzen f l'fichier</div>
        {filtered.map((v, i) => cell(`f${i}`, v, i === x ? 'hl-x' : '', i === x ? 'x' : undefined))}

        <div className="step-label">Raw (l'pixels)</div>
        {raw.map((v, i) =>
          i < x
            ? cell(`r${i}`, v, i === x - bpp && used.a ? 'hl-a' : 'done', i === x - bpp && used.a ? 'a' : undefined)
            : i === x
              ? cell(`r${i}`, v, 'hl-out')
              : cell(`r${i}`, '?', 'todo'),
        )}
      </div>

      <div className="stepper-eq">
        <div>
          Filter <b>{FILTER_NAMES[type]}</b>: predictor = {FORMULAS[type]}
          {used.a && <> · a = {a}{x < bpp && ' (ma kayn 7ta pixel 3la lisr → 0)'}</>}
          {used.b && <> · b = {b}</>}
          {used.c && <> · c = {c}</>}
        </div>
        <div className="stepper-main">
          Raw[{x}] = Mkhzen[{x}] + predictor = {filtered[x]} + {p} = {filtered[x] + p}
          {filtered[x] + p > 255 && <> → mod 256 = {(filtered[x] + p) & 0xff}</>}
        </div>
      </div>
    </div>
  )
}
