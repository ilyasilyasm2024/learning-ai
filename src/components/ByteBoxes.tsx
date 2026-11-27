// Draws a run of bytes as colored blocks: what each part of a file is, and how big.
// Use it for file layouts, chunk structure, header fields...

const COLORS: Record<string, string> = {
  sig: '#9b5de5',
  len: '#e0a526',
  type: '#2ec4d6',
  data: '#7d8597',
  crc: '#ef5d5d',
  zlib: '#f78c3b',
  pixels: '#51cf66',
}

type Box = {
  label: string
  /** How many bytes; also sets the block width */
  size?: number
  /** Bytes in hex, e.g. "89 50 4e 47" */
  bytes?: string
  /** Short meaning shown under the block */
  detail?: string
  /** sig | len | type | data | crc | zlib | pixels, or any CSS color */
  color?: string
}

type Props = {
  boxes: Box[]
  caption?: string
  /** Hide the "N bytes" line, e.g. when sizes vary */
  hideSize?: boolean
}

export function ByteBoxes({ boxes, caption, hideSize }: Props) {
  const total = boxes.reduce((n, b) => n + (b.size ?? 1), 0)
  return (
    <figure className="figure">
      <div className="byte-boxes">
        {boxes.map((b, i) => {
          const color = COLORS[b.color ?? 'data'] ?? b.color
          return (
            <div
              key={i}
              className="byte-box"
              style={{ flex: `${Math.max(1, Math.log2((b.size ?? 1) + 1))} 1 0`, borderColor: color }}
            >
              <div className="byte-box-label" style={{ background: color }}>
                {b.label}
              </div>
              {b.bytes && <code className="byte-box-bytes">{b.bytes}</code>}
              {!hideSize && b.size !== undefined && (
                <div className="byte-box-size">
                  {b.size} byte{b.size === 1 ? '' : 's'}
                </div>
              )}
              {b.detail && <div className="byte-box-detail">{b.detail}</div>}
            </div>
          )
        })}
      </div>
      {!hideSize && <div className="byte-box-total">Majmou3: {total} bytes</div>}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}
