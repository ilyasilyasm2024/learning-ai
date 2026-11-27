import { useEffect, useRef, useState } from 'react'

type Mode = 'color' | 'gray' | 'R' | 'G' | 'B'

type Props = {
  /** Image in /public, e.g. "/cat.jpg". Without it, a small built-in drawing is used. */
  src?: string
  /** Grid size the image gets shrunk to (size × size pixels) */
  size?: number
}

type Pixel = [number, number, number]

// Draws a simple smiley so the tool works without any image file
export function drawDefault(ctx: CanvasRenderingContext2D, size: number) {
  const s = size
  ctx.fillStyle = '#4a90d9'
  ctx.fillRect(0, 0, s, s)
  ctx.fillStyle = '#ffd43b'
  ctx.beginPath()
  ctx.arc(s / 2, s / 2, s * 0.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#222'
  ctx.fillRect(s * 0.32, s * 0.32, s * 0.1, s * 0.12)
  ctx.fillRect(s * 0.58, s * 0.32, s * 0.1, s * 0.12)
  ctx.strokeStyle = '#c0392b'
  ctx.lineWidth = Math.max(1, s * 0.06)
  ctx.beginPath()
  ctx.arc(s / 2, s / 2, s * 0.22, 0.15 * Math.PI, 0.85 * Math.PI)
  ctx.stroke()
}

export function toGray([r, g, b]: Pixel) {
  // Standard luminance formula: the eye is most sensitive to green
  return Math.round(0.299 * r + 0.587 * g + 0.114 * b)
}

function displayColor(p: Pixel, mode: Mode): string {
  const [r, g, b] = p
  switch (mode) {
    case 'gray': {
      const v = toGray(p)
      return `rgb(${v},${v},${v})`
    }
    case 'R':
      return `rgb(${r},0,0)`
    case 'G':
      return `rgb(0,${g},0)`
    case 'B':
      return `rgb(0,0,${b})`
    default:
      return `rgb(${r},${g},${b})`
  }
}

function displayValue(p: Pixel, mode: Mode): string {
  switch (mode) {
    case 'gray':
      return String(toGray(p))
    case 'R':
      return String(p[0])
    case 'G':
      return String(p[1])
    case 'B':
      return String(p[2])
    default:
      return ''
  }
}

export function PixelInspector({ src, size: initialSize = 16 }: Props) {
  const [size, setSize] = useState(initialSize)
  const [mode, setMode] = useState<Mode>('color')
  const [showNumbers, setShowNumbers] = useState(false)
  const [pixels, setPixels] = useState<Pixel[][]>([])
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null)
  const [imageUrl, setImageUrl] = useState<string | undefined>(src)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!

    const read = () => {
      const data = ctx.getImageData(0, 0, size, size).data
      const grid: Pixel[][] = []
      for (let y = 0; y < size; y++) {
        const row: Pixel[] = []
        for (let x = 0; x < size; x++) {
          const i = (y * size + x) * 4
          row.push([data[i], data[i + 1], data[i + 2]])
        }
        grid.push(row)
      }
      setPixels(grid)
    }

    if (!imageUrl) {
      drawDefault(ctx, size)
      read()
      return
    }
    const img = new Image()
    img.onload = () => {
      ctx.clearRect(0, 0, size, size)
      ctx.drawImage(img, 0, 0, size, size)
      read()
    }
    img.src = imageUrl
  }, [imageUrl, size])

  const onUpload = (file?: File) => {
    if (file) setImageUrl(URL.createObjectURL(file))
  }

  const cell = Math.max(8, Math.floor(480 / size))
  const numbersFit = cell >= 22 && mode !== 'color'
  const hovered = hover && pixels[hover.y]?.[hover.x]

  return (
    <div className="tool">
      <canvas ref={canvasRef} hidden />

      <div className="tool-controls">
        <label>
          L'7ejm: {size}×{size}
          <input
            type="range"
            min={4}
            max={64}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          />
        </label>
        <div className="segmented">
          {(['color', 'gray', 'R', 'G', 'B'] as Mode[]).map((m) => (
            <button key={m} className={m === mode ? 'active' : ''} onClick={() => setMode(m)}>
              {m}
            </button>
          ))}
        </div>
        <label>
          <input
            type="checkbox"
            checked={showNumbers}
            disabled={!numbersFit}
            onChange={(e) => setShowNumbers(e.target.checked)}
          />{' '}
          Werri l'ar9am
        </label>
        <label className="upload">
          Uploadi tswira
          <input type="file" accept="image/*" onChange={(e) => onUpload(e.target.files?.[0])} />
        </label>
      </div>

      <div
        className="pixel-grid"
        style={{ gridTemplateColumns: `repeat(${size}, ${cell}px)` }}
        onMouseLeave={() => setHover(null)}
      >
        {pixels.flatMap((row, y) =>
          row.map((p, x) => (
            <div
              key={`${x}-${y}`}
              className="pixel"
              style={{
                width: cell,
                height: cell,
                background: displayColor(p, mode),
                color: toGray(p) > 128 && mode === 'gray' ? '#000' : '#fff',
              }}
              onMouseEnter={() => setHover({ x, y })}
            >
              {showNumbers && numbersFit ? displayValue(p, mode) : ''}
            </div>
          )),
        )}
      </div>

      <div className="tool-readout">
        {hovered ? (
          <>
            pixel ({hover!.x}, {hover!.y}) → R={hovered[0]} G={hovered[1]} B={hovered[2]} · gray=
            {toGray(hovered)}
          </>
        ) : (
          <>Douz b la souris 3la chi pixel bach tchouf l'ar9am dyalo. Ga3 l'ar9am f had tswira: {size}×{size}×3 = {size * size * 3}</>
        )}
      </div>
    </div>
  )
}
