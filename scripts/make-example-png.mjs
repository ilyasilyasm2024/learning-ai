// Builds the tiny PNG used in the "PNG" lesson, byte by byte.
// Usage: node scripts/make-example-png.mjs
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(typeAndData))
  return Buffer.concat([len, typeAndData, crc])
}

const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

// 3×2 pixels, 8-bit RGB (color type 2), no interlace
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(3, 0) // width
ihdr.writeUInt32BE(2, 4) // height
ihdr[8] = 8 // bit depth
ihdr[9] = 2 // color type: RGB
ihdr[10] = 0 // compression
ihdr[11] = 0 // filter method
ihdr[12] = 0 // interlace

// Row 0: red, green, blue — filter 0 (None)
// Row 1: (10,20,30) (20,40,60) (30,60,90) — filter 1 (Sub): each byte minus the byte 3 to its left
const scanlines = Buffer.from([
  0, 255, 0, 0, 0, 255, 0, 0, 0, 255,
  1, 10, 20, 30, 10, 20, 30, 10, 20, 30,
])

for (const [name, level] of [['tiny-stored', 0], ['tiny', 9]]) {
  const png = Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(scanlines, { level })),
    chunk('IEND', Buffer.alloc(0)),
  ])
  writeFileSync(new URL(`../public/examples/${name}.png`, import.meta.url), png)
  console.log(name, png.length, 'bytes')
  console.log(png.toString('hex').match(/../g).join(' '))
}
