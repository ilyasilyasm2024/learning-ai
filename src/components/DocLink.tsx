import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { findDoc } from '../docs'

type Props = {
  /** Page slug: the file name without number, e.g. "png" for 02-png.mdx */
  to: string
  /** Link text. Default: the page title */
  children?: ReactNode
}

// Link to another page of our docs. Shows the page title by default.
export function DocLink({ to, children }: Props) {
  const doc = findDoc(to)
  if (!doc) return <span className="error">[page "{to}" ma kaynach]</span>
  return <Link to={`/${doc.slug}`}>{children ?? doc.title}</Link>
}

type SeeAlsoProps = {
  to: string
  children: ReactNode
}

// A box that sends the reader to another page for the details
export function SeeAlso({ to, children }: SeeAlsoProps) {
  return (
    <div className="callout callout-see">
      <div className="callout-title">📖 Bghiti tfham ktar?</div>
      <div>{children}</div>
      <div className="see-link">
        → <DocLink to={to} />
      </div>
    </div>
  )
}
