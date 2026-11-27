import type { ReactNode } from 'react'

const icons = { info: 'ℹ️', tip: '💡', warning: '⚠️', question: '❓' }

type Props = {
  type?: keyof typeof icons
  title?: string
  children: ReactNode
}

export function Callout({ type = 'info', title, children }: Props) {
  return (
    <div className={`callout callout-${type}`}>
      <div className="callout-title">
        {icons[type]} {title}
      </div>
      <div>{children}</div>
    </div>
  )
}
