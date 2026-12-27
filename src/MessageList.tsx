import { useRef, useState, type ReactNode } from 'react'
import {
  Archive, ArchiveRestore, ArrowDownWideNarrow, ArrowUpWideNarrow, Check, CheckSquare, Download, Ellipsis, Mail, MailOpen, Paperclip, RefreshCw,
  Search, SlidersHorizontal, Star, Trash2, X,
} from 'lucide-react'
import { PaneDivider } from './PaneDivider'
import type { Item } from './QuickAccess'
import { elapsed } from './mail'
import type { Notify } from './mail'
import { sender } from './mail'
import { CopyButton } from './CopyButton'
import { Avatar } from './Avatar'

type Props = {
  folder: number
  readFilter: string
  unseen: number
  readChange: (status: string) => void
  reverse: () => void
  oldest: boolean
  bulk: (ids: string[], action: 'read' | 'unread' | 'star' | 'unstar' | 'archive') => void
  title: string
  demo: boolean
  now: number
  items: Item[]
  current?: string
  open: (id: string) => void
  seen: Set<string>
  starred: Set<string>
  arrivals: ReactNode
  color: (tag: string) => string
  toggleStar: (id: string) => void
  tag: string
  setTag: (tag: string) => void
  query: string
  search: (text: string) => void
  filters: () => void
  activeFilter: boolean
  clearFilters: () => void
  clear: () => void
  markRead: () => void
  download: () => void
  loading: boolean
  error: string
  refresh: () => void
  connect: () => void
  empty: boolean
  notify: Notify
  synced?: number
  simulate: () => void
}

function Match({ text, query }: { text: string, query: string }) {
  const term = query.trim().toLowerCase()
  const start = text.toLowerCase().indexOf(term)
  if (!term || start < 0) return text
  const end = start + term.length
  return <>{text.slice(0,start)}<mark>{text.slice(start,end)}</mark>{text.slice(end)}</>
}

export function MessageList(props: Props) {
  const { title, items, query, demo, current, loading, error, arrivals, tag } = props
  const [compact, setCompact] = useState(localStorage.tm_density === 'compact')
  const noMatches = !!(query || props.activeFilter)
  const emptyHeading = noMatches ? 'No matching emails' : props.readFilter === 'unread' ? 'You’re all caught up' :
    ['No messages yet','No mail in the last 15 minutes','No starred emails','No verification codes','No emails with links','No attachments','Your archive is empty'][props.folder]
  const actions = useRef<HTMLDivElement>(null)
  const [selection, select] = useState<string[] | null>(null)
  const selected = new Set(selection)
  const ids = items.filter(m => selected.has(m.email.id)).map(m => m.email.id)
  const allRead = ids.every(id => props.seen.has(id))
  const allStarred = ids.every(id => props.starred.has(id))
  function run(action: Parameters<Props['bulk']>[1]) {
    props.bulk(ids,action)
    select(null)
  }
  return <section className="inbox" aria-label="Message list">
    <PaneDivider />
    <div className="list-head">
      <div className="row">
        <h2 className="truncate">{title}</h2>
        <span className="badge">{items.length}</span>
        <button className="icon end" title="Select emails" aria-pressed={!!selection} onClick={() => select(selection ? null : [])}><CheckSquare /></button>
        <button className="icon refresh" onClick={props.refresh} disabled={loading}
          title={demo && props.empty ? 'Restore sample emails' : 'Refresh inbox'}>
          <RefreshCw className={loading ? 'spin' : ''}/>
        </button>
        <button className="icon menu" title="Inbox actions" popoverTarget="inbox-actions" onClick={e => {
          if (!actions.current) return
          const { right, bottom } = e.currentTarget.getBoundingClientRect()
          actions.current.style.top = bottom + 4 + 'px'
          actions.current.style.left = Math.max(8, right - 220) + 'px'
        }}><Ellipsis /></button>
        <div id="inbox-actions" popover="auto" className="actions" ref={actions} onClick={() => actions.current?.hidePopover()}>
          {demo && <button onClick={props.simulate}><MailOpen />Simulate new email</button>}
          <button onClick={() => { localStorage.tm_density = compact ? 'normal' : 'compact'; setCompact(!compact) }}>
            <SlidersHorizontal />Compact rows {compact && <Check className="end" />}
          </button>
          <button disabled={!items.length} onClick={props.markRead}><MailOpen />Mark results as read</button>
          <button disabled={!items.length} onClick={props.download}><Download />Export results as JSON</button>
          <button disabled={props.empty} className="error" onClick={props.clear}><Trash2 />Clear local inbox</button>
        </div>
      </div>
      <div className="row searchRow">
        <div className="search row">
          <Search />
          <input id="mail-search" type="text" placeholder="Search emails" aria-label="Search emails" value={query}
            onKeyDown={event => {
              if (event.key === 'Enter' && items.length) {event.currentTarget.blur(); props.open(items[0].email.id)}
            }}
            onChange={e => { select(null); props.search(e.target.value) }} />
          {query ? <button className="icon" title="Clear search" onClick={() => props.search('')}><X /></button> : <kbd>/</kbd>}
        </div>
        <button className="icon filter" title="Filter and sort" aria-pressed={props.activeFilter} onClick={props.filters}><SlidersHorizontal /></button>
      </div>
      {selection ? <div className="row selection">
        <input type="checkbox" aria-label="Select all results" checked={ids.length > 0 && ids.length === items.length}
          onChange={e => select(e.target.checked ? items.map(item => item.email.id) : [])} />
        <b>{ids.length} selected</b>
        <button className="icon end" disabled={!ids.length} title={allRead ? 'Mark selected unread' : 'Mark selected read'}
          onClick={() => run(allRead ? 'unread' : 'read')}>{allRead ? <Mail /> : <MailOpen />}</button>
        <button className="icon" disabled={!ids.length} title={allStarred ? 'Unstar selected' : 'Star selected'}
          onClick={() => run(allStarred ? 'unstar' : 'star')}><Star /></button>
        <button className="icon" disabled={!ids.length} title={props.folder === 6 ? 'Restore selected' : 'Archive selected'}
          onClick={() => run('archive')}>{props.folder === 6 ? <ArchiveRestore/> : <Archive />}</button>
        <button className="icon" id="cancel-selection" title="Cancel selection" onClick={() => select(null)}><X /></button>
      </div> : <div className="row listTabs">
        <div className="row segmented">
          <button aria-pressed={props.readFilter === 'any'} onClick={() => props.readChange('any')}>All</button>
          {props.readFilter === 'read' && <button aria-pressed="true" onClick={() => props.readChange('any')}>Read</button>}
          <button aria-pressed={props.readFilter === 'unread'} aria-label="Unread"
            onClick={() => props.readChange('unread')}>Unread <span>{props.unseen}</span></button>
        </div>
        <button className="row end sort" title={props.oldest ? 'Show newest first' : 'Show oldest first'} onClick={props.reverse}>
          {props.oldest ? <ArrowUpWideNarrow/> : <ArrowDownWideNarrow/>}{props.oldest ? 'Oldest' : 'Newest'}
        </button>
      </div>}
      {tag && <button className="row filterTag" title="Remove tag filter" onClick={() => props.setTag('')}>
        <span className="truncate">{tag}</span><X />
      </button>}
      {error && <button role="alert" className="error alert" onClick={props.connect}>{error} · Check settings</button>}
    </div>
    {arrivals}
    <div className={'messages' + (compact ? ' compact' : '')}>
      {items.map(({ email, code, quickLink }) => {
        const unread = !props.seen.has(email.id)
        const starred = props.starred.has(email.id)
        const name = sender(email.from).name
        const checked = selected.has(email.id)
        return <article className={`record${unread ? ' fresh' : ''}`} aria-current={selection ? checked : current === email.id} data-id={email.id} key={email.id}>
          {selection && <input type="checkbox" aria-label={'Select ' + name} checked={checked}
            onChange={() => select(checked ? selection.filter(id => id !== email.id) : [...selection,email.id])} />}
          <button className="openMail" title={email.from} onClick={() => selection ? select(checked ? selection.filter(id => id !== email.id) : [...selection,email.id]) : props.open(email.id)}>
            {!selection && <Avatar email={email} demo={demo} />}
            <span className="recordText">
              <span className="row recordTop"><b className="truncate"><Match text={name} query={query} /></b>
                {unread && <span className="unread" aria-label="Unread" />}
                <time className="end" title={new Date(email.timestamp).toLocaleString()}>{elapsed(email.timestamp, props.now)}</time>
              </span>
              <span className="truncate subject"><Match text={email.subject || '(No subject)'} query={query} /></span>
            </span>
          </button>
          <div className="row rowTools">
            {code && <CopyButton value={code} label="Code" title={`Copy ${name} code`} className="row pill code" text={code} notify={props.notify} />}
            {quickLink && <CopyButton value={quickLink} label="Link" title={`Copy ${name} link`} className="row pill" text="Copy link" notify={props.notify} />}
            {email.tag && <button className={`row rowTag ${props.color(email.tag)}`} title={'Filter by ' + email.tag} onClick={() => props.setTag(email.tag)}>
              <span className="truncate">{email.tag}</span></button>}
            {!!email.attachments?.length && <Paperclip />}
            <button className="icon end favorite" title={starred ? 'Unstar' : 'Star'} onClick={() => props.toggleStar(email.id)}>
              <Star className={starred ? 'gold' : ''} />
            </button>
          </div>
        </article>
      })}
      {!items.length && <div className="empty resultsEmpty">
        <MailOpen />
        <b>{loading && !props.synced && !error ? 'Checking inbox…' : emptyHeading}</b>
        {tag && !query && <p>Waiting for mail tagged <strong>{tag}</strong>.</p>}
        <button className="secondary" onClick={props.clearFilters}>{noMatches ? 'Clear filters' : 'View inbox'}</button>
      </div>}
    </div>
    <div className="syncLine row">
      <span className={'statusDot ' + (error ? 'failed' : props.synced ? 'live' : '')} />
      <span className="truncate">{demo ? 'Sample mail' : error ? 'Sync failed' : props.synced ? 'Synced ' + elapsed(props.synced, props.now) : loading ? 'Syncing…' : 'Offline'}</span>
      {demo ? <button className="end" onClick={props.simulate}><MailOpen />Simulate email</button> :
        <button className="end" onClick={props.connect}>Sync settings</button>}
    </div>
  </section>
}
