// 2D convolution the way deep learning does it (no kernel flip, a.k.a. cross-correlation).
// Kept simple and readable: plain loops, zero padding.

export type Grid = number[][]

export type Kernel = {
  id: string
  name: string
  weights: Grid
  /** What it does, in one line */
  note: string
}

export const KERNELS: Kernel[] = [
  { id: 'identity', name: 'Walo (identity)', weights: [[0, 0, 0], [0, 1, 0], [0, 0, 0]], note: 'Kay3ti nafs tswira: ghir l\'pixel l\'west' },
  { id: 'blur', name: 'Tbrwi (blur)', weights: [[1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9], [1 / 9, 1 / 9, 1 / 9]], note: 'Moyenne dyal 9 pixels: kaynssa l\'tafasil' },
  { id: 'sobel-x', name: '7wash 3moudiya (Sobel x)', weights: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], note: 'Limn na9es lisr: kayl9a fin kaytbdel dow mn lisr l limn' },
  { id: 'sobel-y', name: '7wash ofo9iya (Sobel y)', weights: [[-1, -2, -1], [0, 0, 0], [1, 2, 1]], note: 'Te7t na9es fo9: kayl9a fin kaytbdel dow mn fo9 l te7t' },
  { id: 'sharpen', name: 'Twdi7 (sharpen)', weights: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]], note: 'Kayzid l\'far9 bin pixel w jiranou' },
]

export function outputSize(n: number, k: number, pad: number, stride: number) {
  return Math.floor((n + 2 * pad - k) / stride) + 1
}

/** Value at (y, x) of the padded image: outside the image is 0 */
export function at(img: Grid, y: number, x: number) {
  return img[y]?.[x] ?? 0
}

/** One output value: the window whose top-left corner sits at (y0, x0) in image coordinates */
export function convAt(img: Grid, kernel: Grid, y0: number, x0: number) {
  let sum = 0
  kernel.forEach((row, dy) => row.forEach((w, dx) => (sum += w * at(img, y0 + dy, x0 + dx))))
  return sum
}

export function conv2d(img: Grid, kernel: Grid, pad = 0, stride = 1): Grid {
  const k = kernel.length
  const outH = outputSize(img.length, k, pad, stride)
  const outW = outputSize(img[0].length, k, pad, stride)
  return Array.from({ length: outH }, (_, oy) =>
    Array.from({ length: outW }, (_, ox) => convAt(img, kernel, oy * stride - pad, ox * stride - pad)),
  )
}

/** Kernels whose weights add up to 0 answer "how much change?", so their output can be negative */
export const sumsToZero = (kernel: Grid) => Math.abs(kernel.flat().reduce((s, w) => s + w, 0)) < 1e-9

/** Short display for a weight: 1/9 instead of 0.111… */
export function fmtWeight(w: number) {
  if (Math.abs(w - 1 / 9) < 1e-9) return '1/9'
  return String(Number(w.toFixed(2)))
}
