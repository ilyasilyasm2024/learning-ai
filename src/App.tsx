import { NavLink, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { mdxComponents } from './components'
import { docs } from './docs'

function Sidebar() {
  let lastSection: string | undefined
  return (
    <nav className="sidebar">
      <div className="brand">🧠 Start Learning AI</div>
      {docs.map((doc) => {
        const header =
          doc.section && doc.section !== lastSection ? (
            <div className="nav-section">{doc.section}</div>
          ) : null
        lastSection = doc.section
        return (
          <div key={doc.slug}>
            {header}
            <NavLink to={`/${doc.slug}`} className="nav-link">
              {doc.title}
            </NavLink>
          </div>
        )
      })}
    </nav>
  )
}

function DocPage() {
  const { slug } = useParams()
  const index = docs.findIndex((d) => d.slug === slug)
  if (index === -1) return <p>Had la page ma kaynach.</p>

  const { Component } = docs[index]
  const prev = docs[index - 1]
  const next = docs[index + 1]

  return (
    <article className="doc">
      <Component components={mdxComponents} />
      <footer className="pager">
        {prev ? <NavLink to={`/${prev.slug}`}>← {prev.title}</NavLink> : <span />}
        {next ? <NavLink to={`/${next.slug}`}>{next.title} →</NavLink> : <span />}
      </footer>
    </article>
  )
}

export default function App() {
  return (
    <div className="layout">
      <Sidebar />
      <main className="content">
        <Routes>
          <Route path="/" element={<Navigate to={`/${docs[0].slug}`} replace />} />
          <Route path="/:slug" element={<DocPage />} />
        </Routes>
      </main>
    </div>
  )
}
