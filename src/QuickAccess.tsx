import { useEffect, useRef, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Copy, KeyRound, Link2, Search } from 'lucide-react'
import { Avatar } from './Avatar'
import { Modal } from './Controls'
import { elapsed, copy, sender, type Notify } from './mail'
import type { Email } from './types'

export type Item = {
  email: Email
  code?: string
  links: string[]
  quickLink?: string
}

type Props = { items: Item[], now: number, demo: boolean, open: (id: string) => void, notify: Notify, close: () => void }

export function QuickAccess({ items, now, demo, open, notify, close }: Props) {
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const [kind, setKind] = useState('All')
  const [active, setActive] = useState(0)
  const results = items.flatMap(({ email, code, quickLink }) => {
    const actions = []
    if (code) actions.push({ email, label: 'Code', value: code })
    if (quickLink) actions.push({ email, label: 'Link', value: quickLink })
    return actions
  }).filter(({ email, label, value }) => (kind === 'All' || kind === label + 's') && [email.from, email.subject, email.to, email.tag, label, value]
    .some(s => s?.toLowerCase().includes(query.trim().toLowerCase())))
  const index = Math.min(active, results.length - 1)
  const selected = results[index]
  useEffect(() => {
    document.getElementById('pick-' + index)?.scrollIntoView({block:'nearest'})
  }, [index])

  function choose(i: number) {
    const result = results[i]
    if (!result) return
    close()
    copy(result.value, result.label, notify)
  }

  return <Modal title="Quick copy" close={close}>
    <div className="search row">
      <Search />
      <input ref={input} aria-label="Find codes and links" placeholder="Search sender, code or link" value={query}
        onChange={e => { setQuery(e.target.value); setActive(0) }}
        onKeyDown={e => {
          if (!selected) return
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((index + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
          } else if (e.key === 'Enter') {
            e.preventDefault()
            if (e.shiftKey) open(selected.email.id)
            else choose(index)
          }
        }} />
    </div>
    <div className="row segmented quickFilter">
      {['All','Codes','Links'].map(name => <button key={name} aria-pressed={kind === name}
        onClick={() => {setKind(name); setActive(0); input.current?.focus()}}>{name}</button>)}
    </div>
    <div className="picker">
      {results.map(({email, label, value}, i) =>
        <div key={email.id + label} id={'pick-' + i} className={`row pick ${i === index ? 'chosen' : ''}`}>
          <button className="row" title={'Copy ' + label.toLowerCase()} onClick={() => choose(i)}>
            <Avatar email={email} demo={demo} />
            <span className="truncate">
              <b className="truncate">{sender(email.from).name}</b>
              <span className="row">{label === 'Code' ? <KeyRound /> : <Link2 />}<span className="truncate">{value}</span></span>
            </span>
            <time className="end">{elapsed(email.timestamp, now)}</time><Copy />
          </button>
          <button className="icon" title="Open source email" onClick={() => open(email.id)}><ArrowUpRight /></button>
        </div>)}
      {!selected && <p>No matching codes or links</p>}
    </div>
    <div className="keyHelp row"><ArrowDownLeft /> Enter to copy · Shift + Enter to open email</div>
  </Modal>
}
