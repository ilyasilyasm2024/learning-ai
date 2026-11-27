// R grid + G grid + B grid = the color image, cell by cell.

type Props = {
  /** pixels[y][x] = [R, G, B]. Default: the 3×2 image from the PNG lesson */
  pixels?: number[][][]
}

const DEFAULT_PIXELS = [
  [[255, 0, 0], [0, 255, 0], [0, 0, 255]],
  [[10, 20, 30], [20, 40, 60], [30, 60, 90]],
]

const NAMES = ['R', 'G', 'B']

function tint(v: number, c: number) {
  return c === 0 ? `rgb(${v},0,0)` : c === 1 ? `rgb(0,${v},0)` : `rgb(0,0,${v})`
}

export function ChannelSum({ pixels = DEFAULT_PIXELS }: Props) {
  const W = pixels[0].length

  const grid = (content: (p: number[]) => { bg: string; text: string }, wide = false) => (
    <div className="pixel-grid" style={{ gridTemplateColumns: `repeat(${W}, ${wide ? 86 : 46}px)` }}>
      {pixels.flatMap((row, y) =>
        row.map((p, x) => {
          const { bg, text } = content(p)
          return (
            <div key={`${x}-${y}`} className="pixel sum-cell" style={{ width: wide ? 86 : 46, height: 46, background: bg }}>
              {text}
            </div>
          )
        }),
      )}
    </div>
  )

  return (
    <figure className="figure">
      <div className="channel-sum">
        {[0, 1, 2].map((c) => (
          <div key={c} className="channel-sum-part">
            <div>
              {grid((p) => ({ bg: tint(p[c], c), text: String(p[c]) }))}
              <div className="tool-readout">Channel {NAMES[c]}</div>
            </div>
            <span className="channel-sum-op">{c < 2 ? '+' : '='}</span>
          </div>
        ))}
        <div>
          {grid((p) => ({ bg: `rgb(${p.join(',')})`, text: `(${p.join(',')})` }), true)}
          <div className="tool-readout">Tswira (R, G, B)</div>
        </div>
      </div>
      <figcaption>Kol channel kaymchi l lampto, w f kol khana kanjem3o: (R,0,0) + (0,G,0) + (0,0,B) = (R,G,B)</figcaption>
    </figure>
  )
}
