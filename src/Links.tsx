import { Copy, Link2 } from 'lucide-react'
import { copy, type Notify } from './mail'

export function Links({ links, notify }: { links: string[], notify: Notify }) {
  if (!links.length) return null
  return <details className="links">
    <summary><Link2 />{links.length} {links.length === 1 ? 'link' : 'links'}</summary>
    {links.map(url => <div className="row" key={url}>
      <div><strong>{new URL(url).host}</strong><p>{url}</p></div>
      <button className="icon end" title="Copy link" onClick={() => copy(url, 'Link', notify)}><Copy /></button>
    </div>)}
  </details>
}
