import { useEffect, useMemo, useRef, useState } from 'react'
import { COLOR_TYPES, FILTER_NAMES, decodePng, type Chunk, type DecodedPng } from '../lib/png'

type Props = {
  /** PNG in /public. Default: the tiny 3×2 example from the lesson. */
  src?: string
  /** Which tab opens first */
  start?: Step
}

type Step = 'bytes' | 'chunks' | 'ihdr' | 'inflate' | 'filters' | 'draw'

const STEPS: [Step, string][] = [
  ['bytes', '1. Bytes'],
  ['chunks', '2. Chunks'],
  ['ihdr', '3. IHDR'],
  ['inflate', '4. Inflate'],
  ['filters', '5. Filters'],
  ['draw', '6. Rsem'],
]

const MAX_HEX = 1024
const MAX_ROWS = 16
const MAX_ROW_BYTES = 36

type Role = 'sig' | 'len' | 'type' | 'data' | 'crc'

const SIGNATURE_NOTES = [
  "137: bit lwel 1 — ila chi système 7yed had l'bit (7-bit), ghadi ybano l'mochkil",
  "'P' (80)",
  "'N' (78)",
  "'G' (71)",
  'CR (13): ila t7awlo CRLF → LF, l\'fichier ghadi yban mkherbe9',
  'LF (10): kifach CR, bach nktachfo t7wil lines',
  '26 (Ctrl-Z): kaywe99ef `type` f DOS',
  'LF (10): test akhor dyal t7wil lines',
]

const IHDR_FIELDS: [number, number, string][] = [
  [0, 4, 'Width (l3ard)'],
  [4, 4, 'Height (tol)'],
  [8, 1, 'Bit depth'],
  [9, 1, 'Color type'],
  [10, 1, 'Compression method'],
  [11, 1, 'Filter method'],
  [12, 1, 'Interlace method'],
]

const hex = (b: number) => b.toString(16).padStart(2, '0')

function chunkKind(type: string) {
  const bit = (i: number) => (type.charCodeAt(i) & 32 ? 1 : 0)
  return [
    bit(0) ? 'ancillary (optionnel)' : 'critical (daroury)',
    bit(1) ? 'private' : 'public',
    bit(3) ? 'safe-to-copy' : 'unsafe-to-copy',
  ].join(' · ')
}

function describeByte(png: DecodedPng, index: number): { role: Role; note: string; chunk?: number } {
  if (index < 8) return { role: 'sig', note: `Signature byte ${index + 1}/8 — ${SIGNATURE_NOTES[index]}` }
  const c = png.chunks.findIndex((ch) => index >= ch.offset && index < ch.offset + 12 + ch.length)
  if (c === -1) return { role: 'data', note: 'Bytes zaydin mor IEND' }
  const ch: Chunk = png.chunks[c]
  const rel = index - ch.offset
  if (rel < 4) return { role: 'len', chunk: c, note: `${ch.type} · Length (4 bytes, big-endian) = ${ch.length}` }
  if (rel < 8)
    return { role: 'type', chunk: c, note: `${ch.type} · Type: '${ch.type[rel - 4]}' (ASCII ${ch.type.charCodeAt(rel - 4)})` }
  if (rel < 8 + ch.length) {
    const d = rel - 8
    if (ch.type === 'IHDR') {
      const field = IHDR_FIELDS.find(([start, size]) => d >= start && d < start + size)
      return { role: 'data', chunk: c, note: `IHDR · ${field?.[2]}` }
    }
    if (ch.type === 'IDAT') {
      const total = png.chunks.filter((x) => x.type === 'IDAT')
      const note = total.length > 1 ? '' : d < 2 ? ' — zlib header' : d >= ch.length - 4 ? ' — Adler-32 checksum dyal zlib' : ''
      return { role: 'data', chunk: c, note: `IDAT · byte ${d} dyal data compressée${note}` }
    }
    return { role: 'data', chunk: c, note: `${ch.type} · data byte ${d}` }
  }
  return { role: 'crc', chunk: c, note: `${ch.type} · CRC-32 (3la type + data) ${ch.crcOk ? '✅ s7i7' : '❌ ghalat'}` }
}

function BytesTab({ png }: { png: DecodedPng }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const shown = png.bytes.subarray(0, MAX_HEX)
  const info = useMemo(() => Array.from(shown, (_, i) => describeByte(png, i)), [png, shown])

  return (
    <>
      <div className="legend">
        <span className="hex-sig">signature</span>
        <span className="hex-len">length</span>
        <span className="hex-type">type</span>
        <span className="hex-data">data</span>
        <span className="hex-crc">CRC</span>
      </div>
      <div className="hex" onMouseLeave={() => setHovered(null)}>
        {Array.from(shown, (b, i) => (
          <span
            key={i}
            className={`hex-${info[i].role} ${hovered !== null && info[hovered].chunk === info[i].chunk && info[i].chunk !== undefined ? 'same-chunk' : ''} ${hovered === i ? 'hovered' : ''}`}
            onMouseEnter={() => setHovered(i)}
          >
            {hex(b)}
          </span>
        ))}
      </div>
      <div className="tool-readout">
        {hovered !== null ? (
          <>
            byte #{hovered} = 0x{hex(png.bytes[hovered])} = {png.bytes[hovered]} · {info[hovered].note}
          </>
        ) : (
          <>
            Douz b la souris 3la ay byte. L'fichier fih {png.bytes.length} bytes
            {png.bytes.length > MAX_HEX && ` (kanwerriw ghir ${MAX_HEX} lwlin)`}.
          </>
        )}
      </div>
    </>
  )
}

function ChunksTab({ png }: { png: DecodedPng }) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          <th>Offset</th>
          <th>Type</th>
          <th>Length</th>
          <th>CRC</th>
          <th>Naw3 (mn 7rouf kbar/sghar)</th>
        </tr>
      </thead>
      <tbody>
        {png.chunks.map((c) => (
          <tr key={c.offset}>
            <td>{c.offset}</td>
            <td>
              <code>{c.type}</code>
            </td>
            <td>{c.length}</td>
            <td>
              {c.crcOk ? '✅' : '❌'} <code>{c.crc.toString(16).padStart(8, '0')}</code>
            </td>
            <td>{chunkKind(c.type)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function IhdrTab({ png }: { png: DecodedPng }) {
  const h = png.header
  const rows: [string, number, string][] = [
    ['Width', h.width, 'pixels'],
    ['Height', h.height, 'pixels'],
    ['Bit depth', h.bitDepth, `${h.bitDepth} bits l kol sample`],
    ['Color type', h.colorType, COLOR_TYPES[h.colorType]?.name ?? '?'],
    ['Compression', h.compression, h.compression === 0 ? 'deflate (zlib)' : '?'],
    ['Filter method', h.filter, h.filter === 0 ? 'adaptive, 5 filter types' : '?'],
    ['Interlace', h.interlace, h.interlace === 1 ? 'Adam7 (7 passes)' : 'walo (ster b ster)'],
  ]
  return (
    <>
      <table className="data-table">
        <tbody>
          {rows.map(([name, value, meaning]) => (
            <tr key={name}>
              <th>{name}</th>
              <td>{value}</td>
              <td>{meaning}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="tool-readout">
        Channels: {COLOR_TYPES[h.colorType]?.channels} · bytes per pixel (bpp l filters): {png.bytesPerPixel}
        {png.palette && ` · Palette: ${png.palette.length / 3} couleurs`}
      </p>
    </>
  )
}

function InflateTab({ png }: { png: DecodedPng }) {
  const preview = (bytes: Uint8Array) =>
    Array.from(bytes.subarray(0, 64), hex).join(' ') + (bytes.length > 64 ? ' …' : '')
  return (
    <>
      <p>
        Lsse9na data dyal {png.chunks.filter((c) => c.type === 'IDAT').length} IDAT chunk(s) →{' '}
        <b>{png.compressed.length} bytes</b> compressés. Mn ba3d inflate (zlib) →{' '}
        <b>{png.inflated.length} bytes</b>.
      </p>
      <div className="tool-readout">Compressés:</div>
      <pre className="bytes">{preview(png.compressed)}</pre>
      <div className="tool-readout">Mn ba3d inflate:</div>
      <pre className="bytes">{preview(png.inflated)}</pre>
    </>
  )
}

function FiltersTab({ png }: { png: DecodedPng }) {
  const rows = png.scanlines.slice(0, MAX_ROWS)
  const fmt = (b: Uint8Array) =>
    Array.from(b.subarray(0, MAX_ROW_BYTES)).join(' ') + (b.length > MAX_ROW_BYTES ? ' …' : '')
  return (
    <>
      <table className="data-table scanlines">
        <thead>
          <tr>
            {png.header.interlace === 1 && <th>Pass</th>}
            <th>Ster</th>
            <th>Filter</th>
            <th>Bytes ki tkhzno (filtered)</th>
            <th>Bytes l7a9i9iyin (raw)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s, i) => (
            <tr key={i}>
              {png.header.interlace === 1 && <td>{s.pass}</td>}
              <td>{s.y}</td>
              <td>
                {s.filterType} · {FILTER_NAMES[s.filterType]}
              </td>
              <td>
                <code>{fmt(s.filtered)}</code>
              </td>
              <td>
                <code>{fmt(s.raw)}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {png.scanlines.length > MAX_ROWS && (
        <p className="tool-readout">… w {png.scanlines.length - MAX_ROWS} ster khrin</p>
      )}
    </>
  )
}

function DrawTab({ png }: { png: DecodedPng }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { width, height } = png.header
  useEffect(() => {
    const canvas = ref.current!
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(png.rgba), width, height), 0, 0)
  }, [png, width, height])

  const scale = Math.max(1, Math.floor(Math.min(480 / width, 320 / height)))
  return (
    <div style={{ textAlign: 'center' }}>
      <canvas
        ref={ref}
        className="checker"
        style={{ width: width * scale, height: height * scale, imageRendering: 'pixelated' }}
      />
      <p className="tool-readout">
        Had tswira rsemnaha b l'decoder dyalna (machi b &lt;img&gt;): {width}×{height} pixels, mkebbra ×{scale}
      </p>
    </div>
  )
}

export function PngExplorer({ src = '/examples/tiny-stored.png', start = 'bytes' }: Props) {
  const [step, setStep] = useState<Step>(start)
  const [png, setPng] = useState<DecodedPng | null>(null)
  const [error, setError] = useState('')

  const load = (bytes: Promise<ArrayBuffer>) => {
    setError('')
    bytes
      .then((buf) => decodePng(new Uint8Array(buf)))
      .then(setPng)
      .catch((e: Error) => {
        setPng(null)
        setError(e.message)
      })
  }

  useEffect(() => {
    load(fetch(src).then((r) => r.arrayBuffer()))
  }, [src])

  return (
    <div className="tool">
      <div className="tool-controls">
        <div className="segmented">
          {STEPS.map(([id, label]) => (
            <button key={id} className={id === step ? 'active' : ''} onClick={() => setStep(id)}>
              {label}
            </button>
          ))}
        </div>
        <label className="upload">
          Uploadi PNG dyalk
          <input type="file" accept="image/png" onChange={(e) => e.target.files?.[0] && load(e.target.files[0].arrayBuffer())} />
        </label>
      </div>

      {error && <pre className="error">{error}</pre>}
      {png && step === 'bytes' && <BytesTab png={png} />}
      {png && step === 'chunks' && <ChunksTab png={png} />}
      {png && step === 'ihdr' && <IhdrTab png={png} />}
      {png && step === 'inflate' && <InflateTab png={png} />}
      {png && step === 'filters' && <FiltersTab png={png} />}
      {png && step === 'draw' && <DrawTab png={png} />}
    </div>
  )
}
