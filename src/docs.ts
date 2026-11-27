import type { MDXContent } from 'mdx/types'

export type DocMeta = {
  title: string
  section?: string
}

export type Doc = DocMeta & {
  slug: string
  Component: MDXContent
}

type DocModule = { default: MDXContent; meta?: DocMeta }

// Every .mdx file in src/content becomes a page.
// File names control the order: 00-welcome.mdx, 01-..., 02-...
// The number is dropped from the URL (02-png.mdx → #/png) so links survive reordering.
const modules = import.meta.glob<DocModule>('./content/*.mdx', { eager: true })

export const docs: Doc[] = Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, mod]) => {
    const slug = path.replace('./content/', '').replace('.mdx', '').replace(/^\d+-/, '')
    return {
      slug,
      title: mod.meta?.title ?? slug,
      section: mod.meta?.section,
      Component: mod.default,
    }
  })

export const findDoc = (slug: string) => docs.find((d) => d.slug === slug)
