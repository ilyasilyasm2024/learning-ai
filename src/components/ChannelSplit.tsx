import { useEffect, useRef, useState } from 'react'
import { drawDefault, toGray } from './PixelInspector'

type Props = {
  /** Image in /public. Without it, the built-in smiley is used. */
  src?: string
  /** Grid size the image gets shrunk to */
  size?: number
}

type Pixel = [number, number, number]

const PANELS = [
  { id: 'color', label: 'Tswira l2asliya' },
  { id: 'R', label: 'Channel R (7mer)' },
  { id: 'G', label: 'Channel G (khder)' },
  { id: 'B', label: 'Channel B (zre9)' },
  { id: 'sum', label: 'R + G + B mlwnin' },
  { id: 'gray', label: 'Gray (bla lwan)' },
] as const

type PanelId = (typeof PANELS)[number]['id']

// The number stored in this panel for one pixel
function panelNumber(p: Pixel, id: PanelId) {
  return id === 'R' ? p[0] : id === 'G' ? p[1] : id === 'B' ? p[2] : toGray(p)
}

// How to show that number on screen. Same data, two ways:
// gray = the number goes to all 3 lamps, tinted = only to that channel's lamp
function panelValue(p: Pixel, id: PanelId, tinted: boolean): Pixel {
  if (id === 'color') return p
  if (id === 'sum') {
    // Add the 3 tinted channel images pixel by pixel: (R,0,0) + (0,G,0) + (0,0,B)
    const [r, g, b] = [panelValue(p, 'R', true), panelValue(p, 'G', true), panelValue(p, 'B', true)]
    return [r[0] + g[0] + b[0], r[1] + g[1] + b[1], r[2] + g[2] + b[2]]
  }
  const v = panelNumber(p, id)
  if (!tinted || id === 'gray') return [v, v, v]
  return id === 'R' ? [v, 0, 0] : id === 'G' ? [0, v, 0] : [0, 0, v]
}

function Panel({ pixels, id, size, tinted, onHover }: { pixels: Pixel[][]; id: PanelId; size: number; tinted: boolean; onHover: (h: { x: number; y: number } | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    canvas.width = size
    canvas.height = size
    const image = new ImageData(size, size)
    pixels.forEach((row, y) =>
      row.forEach((p, x) => image.data.set([...panelValue(p, id, tinted), 255], (y * size + x) * 4)),
    )
    canvas.getContext('2d')!.putImageData(image, 0, 0)
  }, [pixels, id, size, tinted])

  return (
    <canvas
      ref={ref}
      className="channel-canvas"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const x = Math.floor(((e.clientX - rect.left) / rect.width) * size)
        const y = Math.floor(((e.clientY - rect.top) / rect.height) * size)
        onHover({ x: Math.min(size - 1, x), y: Math.min(size - 1, y) })
      }}
      onMouseLeave={() => onHover(null)}
    />
  )
}

// "(  0,   0,  43)": padded so the 3 places line up, and you see which lamp each number feeds
function formatPixel(p: Pixel) {
  return `(${p.map((v) => String(v).padStart(3)).join(', ')})`
}

export function ChannelSplit({ src, size = 24 }: Props) {
  const [pixels, setPixels] = useState<Pixel[][]>([])
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null)
  const [imageUrl, setImageUrl] = useState<string | undefined>(src)
  const [tinted, setTinted] = useState(false)

  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    const read = () => {
      const data = ctx.getImageData(0, 0, size, size).data
      setPixels(
        Array.from({ length: size }, (_, y) =>
          Array.from({ length: size }, (_, x) => {
            const i = (y * size + x) * 4
            return [data[i], data[i + 1], data[i + 2]] as Pixel
          }),
        ),
      )
    }
    if (!imageUrl) {
      drawDefault(ctx, size)
      read()
      return
    }
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, 0, 0, size, size)
      read()
    }
    img.src = imageUrl
  }, [imageUrl, size])

  const p = hover && pixels[hover.y]?.[hover.x]

  return (
    <div className="tool">
      <div className="tool-controls">
        <div className="segmented">
          <button className={!tinted ? 'active' : ''} onClick={() => setTinted(false)}>
            Gray (ra9m bo7do)
          </button>
          <button className={tinted ? 'active' : ''} onClick={() => setTinted(true)}>
            Mlwn (lampa dyal channel)
          </button>
        </div>
        <label className="upload">
          Uploadi tswira
          <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && setImageUrl(URL.createObjectURL(e.target.files[0]))} />
        </label>
      </div>

      <div className="channel-panels">
        {PANELS.map(({ id, label }) => (
          <figure key={id} className="channel-panel">
            {pixels.length > 0 && <Panel pixels={pixels} id={id} size={size} tinted={tinted} onHover={setHover} />}
            <figcaption>{label}</figcaption>
            <div className="channel-value">
              {p ? formatPixel(panelValue(p, id, true)) : '\u00a0'}
            </div>
          </figure>
        ))}
      </div>

      <div className="tool-readout">
        {p ? (
          <>
            pixel ({hover!.x}, {hover!.y}): gray = 0.299×{p[0]} + 0.587×{p[1]} + 0.114×{p[2]} ={' '}
            {(0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]).toFixed(2)} ≈ {toGray(p)}
          </>
        ) : (
          <>Douz b la souris 3la ay tswira: ghadi tchouf nafs l'pixel f les 5.</>
        )}
      </div>
    </div>
  )
}
