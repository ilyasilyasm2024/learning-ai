import { useState } from 'react'

// The 8×8 Adam7 pattern from RFC 2083 §2.6: which pass sends each pixel
const PATTERN = [
  [1, 6, 4, 6, 2, 6, 4, 6],
  [7, 7, 7, 7, 7, 7, 7, 7],
  [5, 6, 5, 6, 5, 6, 5, 6],
  [7, 7, 7, 7, 7, 7, 7, 7],
  [3, 6, 4, 6, 3, 6, 4, 6],
  [7, 7, 7, 7, 7, 7, 7, 7],
  [5, 6, 5, 6, 5, 6, 5, 6],
  [7, 7, 7, 7, 7, 7, 7, 7],
]

const PASS_COLORS = ['', '#ef5d5d', '#f78c3b', '#e0a526', '#51cf66', '#2ec4d6', '#4dabf7', '#9b5de5']

type Props = {
  /** How many 8×8 tiles per side */
  tiles?: number
}

export function Adam7Grid({ tiles = 2 }: Props) {
  const [pass, setPass] = useState(1)
  const size = 8 * tiles
  const known = PATTERN.flat().filter((p) => p <= pass).length

  return (
    <div className="tool">
      <div className="tool-controls">
        <label>
          Pass: {pass} / 7
          <input type="range" min={1} max={7} value={pass} onChange={(e) => setPass(Number(e.target.value))} />
        </label>
        <span className="tool-readout">
          Pixels li wslo: {known} / 64 f kol morba3 8×8 ({Math.round((known / 64) * 100)}%)
        </span>
      </div>
      <div className="pixel-grid" style={{ gridTemplateColumns: `repeat(${size}, 26px)` }}>
        {Array.from({ length: size * size }, (_, i) => {
          const p = PATTERN[Math.floor(i / size) % 8][(i % size) % 8]
          const arrived = p <= pass
          return (
            <div
              key={i}
              className="pixel"
              style={{
                width: 26,
                height: 26,
                background: arrived ? PASS_COLORS[p] : 'var(--bg)',
                opacity: arrived ? (p === pass ? 1 : 0.55) : 1,
                color: arrived ? '#000' : 'var(--muted)',
                fontSize: 11,
                fontWeight: p === pass ? 700 : 400,
              }}
            >
              {p}
            </div>
          )
        })}
      </div>
      <p className="tool-readout">
        Kol khana fiha ra9m dyal l'pass li katji fih. L'mlwnin wslo, w l'pass l7ali howa li dwi ktar.
      </p>
    </div>
  )
}
