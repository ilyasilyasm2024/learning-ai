import mermaid from 'mermaid'
import { useEffect, useState } from 'react'

mermaid.initialize({ startOnLoad: false, theme: 'dark', fontFamily: 'inherit' })

// Mermaid needs a unique, CSS-safe id for every render call
let renderCount = 0

type Props = {
  chart: string
  caption?: string
}

// Draw diagrams from text. Syntax: https://mermaid.js.org/intro/
export function Mermaid({ chart, caption }: Props) {
  const [svg, setSvg] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    mermaid
      .render(`mermaid-${++renderCount}`, chart.trim())
      .then((result) => {
        if (cancelled) return
        setSvg(result.svg)
        setError('')
      })
      .catch((e: Error) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [chart])

  return (
    <figure className="figure">
      {error ? (
        <pre className="error">{error}</pre>
      ) : (
        <div className="mermaid" dangerouslySetInnerHTML={{ __html: svg }} />
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}
