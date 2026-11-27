type Props = {
  src: string
  caption?: string
  width?: number | string
}

// Put image files in /public and reference them as "/my-image.png"
export function Figure({ src, caption, width = '100%' }: Props) {
  return (
    <figure className="figure">
      <img src={src} alt={caption ?? ''} style={{ width }} />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}
