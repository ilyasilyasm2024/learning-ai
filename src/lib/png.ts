// A small, readable PNG decoder that follows RFC 2083 step by step.
// It keeps every intermediate result so the docs can show each stage.

export const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10]

export type Chunk = {
  type: string
  offset: number // where the chunk starts in the file (its length field)
  length: number
  data: Uint8Array
  crc: number
  crcOk: boolean
}

export type Header = {
  width: number
  height: number
  bitDepth: number
  colorType: number
  compression: number
  filter: number
  interlace: number
}

export type Scanline = {
  pass: number // 0 when the image is not interlaced, 1..7 for Adam7
  y: number // row inside its pass
  filterType: number
  filtered: Uint8Array // bytes as stored (after inflate)
  raw: Uint8Array // bytes after undoing the filter
}

export type DecodedPng = {
  bytes: Uint8Array
  signatureOk: boolean
  chunks: Chunk[]
  header: Header
  palette?: Uint8Array
  paletteAlpha?: Uint8Array
  compressed: Uint8Array // all IDAT data glued together (one zlib stream)
  inflated: Uint8Array
  bytesPerPixel: number
  scanlines: Scanline[]
  rgba: Uint8ClampedArray // final pixels, 4 bytes each
}

export const COLOR_TYPES: Record<number, { name: string; channels: number }> = {
  0: { name: 'Grayscale', channels: 1 },
  2: { name: 'RGB', channels: 3 },
  3: { name: 'Palette (index)', channels: 1 },
  4: { name: 'Grayscale + Alpha', channels: 2 },
  6: { name: 'RGBA', channels: 4 },
}

export const FILTER_NAMES = ['None', 'Sub', 'Up', 'Average', 'Paeth']

// Adam7 passes: [xStart, yStart, xStep, yStep]
const ADAM7 = [
  [0, 0, 8, 8],
  [4, 0, 8, 8],
  [0, 4, 4, 8],
  [2, 0, 4, 4],
  [0, 2, 2, 4],
  [1, 0, 2, 2],
  [0, 1, 1, 2],
]

// CRC-32 as described in RFC 2083 section 3.4
const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function readU32(bytes: Uint8Array, at: number) {
  return ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0
}

export function readChunks(bytes: Uint8Array): Chunk[] {
  const chunks: Chunk[] = []
  let at = 8
  while (at + 12 <= bytes.length) {
    const length = readU32(bytes, at)
    const typeBytes = bytes.subarray(at + 4, at + 8)
    const type = String.fromCharCode(...typeBytes)
    const data = bytes.subarray(at + 8, at + 8 + length)
    const crc = readU32(bytes, at + 8 + length)
    const crcOk = crc32(bytes.subarray(at + 4, at + 8 + length)) === crc
    chunks.push({ type, offset: at, length, data, crc, crcOk })
    at += 12 + length
    if (type === 'IEND') break
  }
  return chunks
}

export function readHeader(data: Uint8Array): Header {
  return {
    width: readU32(data, 0),
    height: readU32(data, 4),
    bitDepth: data[8],
    colorType: data[9],
    compression: data[10],
    filter: data[11],
    interlace: data[12],
  }
}

// IDAT data is a zlib stream; the browser can inflate it for us
async function inflate(compressed: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([compressed as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

export function paeth(a: number, b: number, c: number) {
  const p = a + b - c
  const pa = Math.abs(p - a)
  const pb = Math.abs(p - b)
  const pc = Math.abs(p - c)
  if (pa <= pb && pa <= pc) return a
  if (pb <= pc) return b
  return c
}

// Undo one scanline's filter (RFC 2083 chapter 6). `prior` is the previous raw row.
export function unfilter(type: number, line: Uint8Array, prior: Uint8Array, bpp: number) {
  const raw = new Uint8Array(line.length)
  for (let x = 0; x < line.length; x++) {
    const a = x >= bpp ? raw[x - bpp] : 0 // left
    const b = prior[x] ?? 0 // above
    const c = x >= bpp ? (prior[x - bpp] ?? 0) : 0 // upper left
    let predictor = 0
    if (type === 1) predictor = a
    else if (type === 2) predictor = b
    else if (type === 3) predictor = Math.floor((a + b) / 2)
    else if (type === 4) predictor = paeth(a, b, c)
    raw[x] = (line[x] + predictor) & 0xff
  }
  return raw
}

// Read sample number `i` of a raw row, scaled to 0..255
function sample(row: Uint8Array, i: number, bitDepth: number, keepIndex: boolean) {
  if (bitDepth === 8) return row[i]
  if (bitDepth === 16) return row[i * 2] // keep the high byte
  const perByte = 8 / bitDepth
  const byte = row[Math.floor(i / perByte)]
  const shift = 8 - bitDepth * ((i % perByte) + 1)
  const value = (byte >> shift) & ((1 << bitDepth) - 1)
  return keepIndex ? value : Math.round((value * 255) / ((1 << bitDepth) - 1))
}

export async function decodePng(bytes: Uint8Array): Promise<DecodedPng> {
  const signatureOk = PNG_SIGNATURE.every((v, i) => bytes[i] === v)
  if (!signatureOk) throw new Error("Had l'fichier ma bdach b signature dyal PNG.")

  const chunks = readChunks(bytes)
  const ihdr = chunks.find((c) => c.type === 'IHDR')
  if (!ihdr) throw new Error("Ma l9inach IHDR chunk.")
  const header = readHeader(ihdr.data)

  const colorInfo = COLOR_TYPES[header.colorType]
  if (!colorInfo) throw new Error(`Color type ${header.colorType} ma kaynch f RFC.`)

  const palette = chunks.find((c) => c.type === 'PLTE')?.data
  const paletteAlpha = header.colorType === 3 ? chunks.find((c) => c.type === 'tRNS')?.data : undefined

  const idats = chunks.filter((c) => c.type === 'IDAT')
  const compressed = new Uint8Array(idats.reduce((n, c) => n + c.length, 0))
  let at = 0
  for (const c of idats) {
    compressed.set(c.data, at)
    at += c.length
  }
  const inflated = await inflate(compressed)

  const bitsPerPixel = colorInfo.channels * header.bitDepth
  const bytesPerPixel = Math.max(1, Math.ceil(bitsPerPixel / 8))
  const passes = header.interlace === 1 ? ADAM7 : [[0, 0, 1, 1]]
  const rgba = new Uint8ClampedArray(header.width * header.height * 4)
  const scanlines: Scanline[] = []

  let pos = 0
  passes.forEach(([x0, y0, dx, dy], p) => {
    const passWidth = Math.ceil((header.width - x0) / dx)
    const passHeight = Math.ceil((header.height - y0) / dy)
    if (passWidth <= 0 || passHeight <= 0) return // empty pass: no bytes at all
    const rowBytes = Math.ceil((passWidth * bitsPerPixel) / 8)
    let prior = new Uint8Array(rowBytes)

    for (let y = 0; y < passHeight; y++) {
      const filterType = inflated[pos]
      const filtered = inflated.subarray(pos + 1, pos + 1 + rowBytes)
      pos += 1 + rowBytes
      const raw = unfilter(filterType, filtered, prior, bytesPerPixel)
      scanlines.push({ pass: header.interlace === 1 ? p + 1 : 0, y, filterType, filtered, raw })
      prior = raw

      for (let x = 0; x < passWidth; x++) {
        const out = ((y0 + y * dy) * header.width + (x0 + x * dx)) * 4
        const s = (k: number) => sample(raw, x * colorInfo.channels + k, header.bitDepth, header.colorType === 3)
        let r: number, g: number, b: number, a = 255
        switch (header.colorType) {
          case 0:
            r = g = b = s(0)
            break
          case 2:
            ;[r, g, b] = [s(0), s(1), s(2)]
            break
          case 3: {
            const index = s(0)
            ;[r, g, b] = [palette?.[index * 3] ?? 0, palette?.[index * 3 + 1] ?? 0, palette?.[index * 3 + 2] ?? 0]
            a = paletteAlpha?.[index] ?? 255
            break
          }
          case 4:
            r = g = b = s(0)
            a = s(1)
            break
          default:
            ;[r, g, b, a] = [s(0), s(1), s(2), s(3)]
        }
        rgba.set([r, g, b, a], out)
      }
    }
  })

  return {
    bytes,
    signatureOk,
    chunks,
    header,
    palette,
    paletteAlpha,
    compressed,
    inflated,
    bytesPerPixel,
    scanlines,
    rgba,
  }
}
