import { useEffect, useRef, useState } from 'react'
import { diverging } from '../lib/colors'
import { KERNELS, conv2d, fmtWeight, sumsToZero, type Grid } from '../lib/conv'
import { DivergingLegend } from './DivergingLegend'

type Props = {
  /** Image in /public. Default: a drawn test picture (rectangle + circle) */
  src?: string
  /** Kernel ids to show side by side. Default: one map with a kernel picker */
  kernels?: string[]
  /** Let the reader type their own 3×3 kernel */
  editable?: boolean
  size?: number
}

// Test picture: straight vertical/horizontal edges (rectangle) and round ones (circle).
// Black background, so the zero padding doesn't add fake edges around the border.
function drawTest(ctx: CanvasRenderingContext2D, s: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, s, s)
  ctx.fillStyle = '#f0f0f0'
  ctx.fillRect(s * 0.1, s * 0.15, s * 0.35, s * 0.55)
  ctx.fillStyle = '#a0a0a0'
  ctx.beginPath()
  ctx.arc(s * 0.7, s * 0.6, s * 0.2, 0, Math.PI * 2)
  ctx.fill()
}

function loadGray(src: string | undefined, size: number): Promise<Grid> {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const read = () => {
    const d = ctx.getImageData(0, 0, size, size).data
    // gray = 0.299 R + 0.587 G + 0.114 B, normalized to 0..1
    return Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => {
        const i = (y * size + x) * 4
        return (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255
      }),
    )
  }
  if (!src) {
    drawTest(ctx, size)
    return Promise.resolve(read())
  }
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      ctx.drawImage(img, 0, 0, size, size)
      resolve(read())
    }
    img.src = src
  })
}

type MapProps = { grid: Grid; signed: boolean; maxAbs: number; label: string; onHover: (p: { x: number; y: number } | null) => void }

function MapCanvas({ grid, signed, maxAbs, label, onHover }: MapProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const h = grid.length
  const w = grid[0]?.length ?? 0
  useEffect(() => {
    if (!w) return
    const canvas = ref.current!
    canvas.width = w
    canvas.height = h
    const img = new ImageData(w, h)
    grid.forEach((row, y) =>
      row.forEach((v, x) => {
        const c = signed ? diverging(v, maxAbs) : [0, 0, 0].map(() => Math.round(Math.max(0, Math.min(1, v)) * 255))
        img.data.set([c[0], c[1], c[2], 255], (y * w + x) * 4)
      }),
    )
    canvas.getContext('2d')!.putImageData(img, 0, 0)
  }, [grid, signed, maxAbs, w, h])

  return (
    <figure className="lab-map">
      <canvas
        ref={ref}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          onHover({ x: Math.min(w - 1, Math.floor(((e.clientX - r.left) / r.width) * w)), y: Math.min(h - 1, Math.floor(((e.clientY - r.top) / r.height) * h)) })
        }}
        onMouseLeave={() => onHover(null)}
      />
      <figcaption>{label}</figcaption>
    </figure>
  )
}

export function KernelLab({ src, kernels, editable, size = 64 }: Props) {
  const [image, setImage] = useState<Grid>([])
  const [imageUrl, setImageUrl] = useState(src)
  const [picked, setPicked] = useState('sobel-x')
  const [custom, setCustom] = useState<Grid>([[0, -1, 0], [-1, 4, -1], [0, -1, 0]])
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    loadGray(imageUrl, size).then(setImage)
  }, [imageUrl, size])

  const shown = editable
    ? [{ id: 'custom', name: 'Kernel dyalek', weights: custom }]
    : (kernels ?? [picked]).map((id) => KERNELS.find((k) => k.id === id)!)

  // padding 1 keeps the output the same size as the input
  const maps = image.length ? shown.map((k) => ({ k, grid: conv2d(image, k.weights, 1, 1) })) : []
  const anySigned = maps.some(({ k }) => sumsToZero(k.weights))
  const maxAbs = Math.max(1e-9, ...maps.filter(({ k }) => sumsToZero(k.weights)).flatMap(({ grid }) => grid.flat().map(Math.abs)))

  return (
    <div className="tool">
      <div className="tool-controls">
        {!kernels && !editable && (
          <select className="select" value={picked} onChange={(e) => setPicked(e.target.value)}>
            {KERNELS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </select>
        )}
        <label className="upload">
          Uploadi tswira
          <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && setImageUrl(URL.createObjectURL(e.target.files[0]))} />
        </label>
      </div>

      {editable && (
        <div className="tool-controls">
          <span className="tool-readout">Kernel dyalek (bdel l'ar9am):</span>
          <div className="kernel-edit">
            {custom.flatMap((row, y) =>
              row.map((w, x) => (
                <input
                  key={`${x}-${y}`}
                  type="number"
                  step="0.5"
                  className="num-input"
                  value={w}
                  onChange={(e) => setCustom(custom.map((r, yy) => r.map((v, xx) => (yy === y && xx === x ? Number(e.target.value) : v))))}
                />
              )),
            )}
          </div>
        </div>
      )}

      <div className="lab-maps">
        {image.length > 0 && <MapCanvas grid={image} signed={false} maxAbs={1} label="Input (gray)" onHover={setHover} />}
        {maps.map(({ k, grid }) => (
          <MapCanvas key={k.id} grid={grid} signed={sumsToZero(k.weights)} maxAbs={maxAbs} label={k.name} onHover={setHover} />
        ))}
      </div>

      {anySigned && <DivergingLegend maxAbs={maxAbs} />}

      <div className="tool-readout" style={{ textAlign: 'center' }}>
        {hover && image.length ? (
          <>
            pixel ({hover.x}, {hover.y}): input = {fmtWeight(image[hover.y][hover.x])}
            {maps.map(({ k, grid }) => (
              <span key={k.id}>
                {' '}
                · {k.name.split(' (')[0]} = {fmtWeight(grid[hover.y][hover.x])}
              </span>
            ))}
          </>
        ) : (
          <>Douz b la souris 3la ay tswira bach tchouf l'ar9am f nafs l'blasa.</>
        )}
      </div>
    </div>
  )
}

