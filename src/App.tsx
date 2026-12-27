import { type CSSProperties, useEffect, useEffectEvent, useMemo, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import {
  Check, ChevronRight, CircleAlert, RefreshCw, Moon, PanelRight, Settings as Gear,
  Sun, Volume2, VolumeX, X, Zap, Inbox, Star, KeyRound, Link2, Menu,
} from 'lucide-react'
import { folders } from './folders'
import { CopyButton } from './CopyButton'
import { Sidebar } from './Sidebar'
import { Address, EditTag, Modal } from './Controls'
import { defaults, deliveryTag, sender, type Filter, bodyText, cached, codeFor, linksFor, copy, download, type Notify } from './mail'
import { Filters } from './Filters'
import { QuickAccess } from './QuickAccess'
import { EmptyInbox } from './EmptyInbox'
import { MessageList } from './MessageList'
import Reader from './Reader'
import { useMailbox } from './useMailbox'

const keys = [
  ['J / K', 'Preview next or previous'], ['Enter', 'Open preview and mark read'],
  ['↑ ↓', 'Open previous or next email'], ['E', 'Archive or restore email'], ['C', 'Copy code or link'], ['S', 'Toggle star'], ['N', 'Open newest arrival'],
  ['/', 'Search this folder'], ['Ctrl / ⌘ K', 'Quick copy across all mail'],
  ['Esc', 'Close or exit full view'], ['?', 'Keyboard shortcuts'],
]
const smallScreen = matchMedia('(max-width: 820px)')
function subscribe(listener: () => void) {
  smallScreen.addEventListener('change', listener)
  return () => smallScreen.removeEventListener('change', listener)
}

const colors = ['blue', 'violet', 'green', 'orange', 'rose', 'cyan']
const toggle = (ids: string[], id: string) => ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id]

export default function App() {
  const [namespace, setNamespace] = useState('')
  const [problem, setProblem] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/status', {cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)])})
      .then(async response => {
        if (!response.ok) throw Error()
        const data = await response.json()
        if (controller.signal.aborted) return
        if (data.apiKeyConfigured && data.namespace) setNamespace(data.namespace)
        else setProblem('Set TESTMAIL_API_KEY and TESTMAIL_NAMESPACE in Cloudflare.')
      }).catch(() => {
        if (!controller.signal.aborted) setProblem('Could not connect to the inbox.')
      })
    return () => controller.abort()
  }, [])
  const [dark, setDark] = useState(localStorage.tm_theme === 'dark')
  const [sound, setSound] = useState(() => cached('tm_sound', true))
  const [seconds, setSeconds] = useState(() => cached('tm_seconds', 10))
  const [settings, setSettings] = useState(false)
  const [toast, setToast] = useState<{ message: string, error: boolean }>()
  const [manual, setManual] = useState<{label:string, value:string}>()


  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(undefined), 2700)
    return () => clearTimeout(timer)
  }, [toast])

  const notify: Notify = (message, error = false, value) => {
    if (value !== undefined) setManual({ label: message, value })
    else setToast({ message, error })
  }
  function toggleTheme() {
    setDark(!dark)
    localStorage.tm_theme = dark ? 'light' : 'dark'
  }
  function toggleSound() {
    setSound(!sound)
    localStorage.tm_sound = String(!sound)
    notify(sound ? 'Notifications muted' : 'Sound notifications on')
  }
  return <div className={dark ? 'app dark' : 'app'}>
    {!namespace ? <main className="emptyInbox" style={{minHeight:'100dvh'}}>
      <div className="waiting"><img src="/mailbox.webp" alt="" /><h1>InboxFlow</h1>
        <p>{problem || 'Connecting to Testmail…'}</p>
        {problem && <button className="textAction" onClick={() => location.reload()}>Retry</button>}
      </div></main> : <Workspace namespace={namespace} seconds={seconds} sound={sound} notify={notify}
      connect={() => setSettings(true)} dark={dark} toggleTheme={toggleTheme} toggleSound={toggleSound} />}
    {settings && <Modal title="Inbox settings" close={() => setSettings(false)}>
      <p>Cloudflare connects to Testmail using namespace <b>{namespace}</b>. Manage credentials in your Worker secrets.</p>
      <form onSubmit={event => {event.preventDefault(); setSettings(false)}}>
        <label>Auto-refresh<select value={seconds} onChange={event => {
          setSeconds(Number(event.target.value))
          localStorage.tm_seconds = event.target.value
        }}>
          {[5,10,30,60,0].map(n => <option key={n} value={n}>{n ? 'Every '+n+' seconds' : 'Manual only'}</option>)}
        </select></label>
        <footer className="row"><button className="primary end">Done</button></footer>
      </form>
    </Modal>}
    {manual && <Modal title={`Copy ${manual.label.toLowerCase()}`} close={() => setManual(undefined)}>
      <p>Your browser blocked clipboard access. Press Ctrl+C or ⌘C to copy the selected text, or touch and hold to copy.</p>
      <textarea autoFocus aria-label="Copy manually" readOnly value={manual.value} onFocus={event => event.target.select()}
        />
      <button className="primary end" onClick={() => setManual(undefined)}>Done</button>
    </Modal>}
    {toast && <div role="status" className="row toast">{toast.error ? <CircleAlert /> : <Check />}{toast.message}</div>}
  </div>
}

type WorkspaceProps = {
  namespace: string, seconds: number, sound: boolean, notify: Notify, connect: () => void,
  dark: boolean, toggleTheme: () => void, toggleSound: () => void
}

function Workspace({ namespace, seconds, sound, notify, connect, dark, toggleTheme, toggleSound }: WorkspaceProps) {
  const box = useMailbox(namespace, seconds, sound, notify)
  const { emails, demo, read, setRead, stars, setStars, arrivals, setArrivals } = box
  const domain = demo ? 'inbox.example' : 'inbox.testmail.app'
  const [addressTag, setAddressTag] = useState(() => localStorage.getItem('tm_tag_' + namespace) || 'test')
  const [modal, setModal] = useState<'address' | 'clear' | 'quick' | 'filters' | 'keys' | 'more' | null>(null)
  const [collapsed, setCollapsed] = useState(localStorage.tm_collapsed === 'true')
  const [folder, setFolder] = useState(0)
  const [requested, setFilters] = useState(defaults)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string>()
  const [expanded, setExpanded] = useState(false)
  const [listOnly, setListOnly] = useState(localStorage.tm_layout === 'list')
  const narrow = useSyncExternalStore(subscribe, () => smallScreen.matches)
  const single = narrow || listOnly
  const [now, setNow] = useState(() => Date.now())

  const items = useMemo(() => emails.map(message => {
    const tag = deliveryTag(message, namespace, domain)
    const email = message.tag === tag ? message : {...message,tag}
    const text = bodyText(email)
    return {
      email, code: codeFor(email, text), ...linksFor(email),
    }
  }), [emails, namespace, domain])
  const archived = new Set(box.archive)
  // Count before applying search, read status, or other filters. Archive is a separate mailbox.
  const tags = new Map<string, number>()
  for (const { email } of items) {
    if (archived.has(email.id) !== (folder === 6)) continue
    tags.set(email.tag, (tags.get(email.tag) || 0) + 1)
  }
  if (tags.size === 1 && tags.has('')) tags.clear()
  const addressTags = [...new Set(items.filter(({email}) => !archived.has(email.id))
    .map(({email}) => email.tag).filter(Boolean))]
  // An explicit new-address watch may precede the first matching delivery.
  // Never add an unsent address to the detected options.
  const filters = {...requested, tags: requested.tags.filter(name => tags.has(name) || name === requested.watch)}
  if (filters.tags.length !== requested.tags.length || (requested.watch && tags.has(requested.watch))) {
    setFilters({...filters, watch:''})
  }
  const palette = new Map<string,string>()
  for (const { email } of items.toReversed()) {
    if (email.tag && !palette.has(email.tag)) palette.set(email.tag, colors[palette.size % colors.length])
  }
  const color = (name: string) => palette.get(name) || 'blue'
  const seen = new Set(read)
  const unread = emails.filter(email => !seen.has(email.id) && !archived.has(email.id)).length
  useEffect(() => {
    document.title = (unread ? '(' + unread + ') ' : '') + 'InboxFlow — Testmail inbox'
  }, [unread])
  const starred = new Set(stars)
  const q = query.trim().toLowerCase()
  const foldersFor = items.map(({email, code, links}) => {
    const kept = !archived.has(email.id)
    return [kept, kept && now - email.timestamp < 900000, kept && starred.has(email.id),
      kept && !!code, kept && links.length > 0, kept && !!email.attachments?.length, !kept]
  })
  const counts = folders.map((_,i) => foldersFor.filter(row => row[i]).length)
  const matches = items.filter(({email, code}, i) => {
    if (!foldersFor[i][folder]) return false
    const opened = email.id === selected
    if (filters.tags.length && !filters.tags.includes(email.tag)) return false
    if (filters.age && now - email.timestamp > filters.age * 60000 && !opened) return false
    return !q || [email.subject, email.from, email.to, email.tag, email.text, email.html, code]
      .some(s => s?.toLowerCase().includes(q))
  })
  const unseen = matches.filter(({email}) => !seen.has(email.id)).length
  const filtered = matches.filter(({email}) =>
    filters.read === 'any' || (filters.read === 'read' ? seen.has(email.id) : !seen.has(email.id) || email.id === selected))
  const ordered = filters.oldest ? filtered.toReversed() : filtered
  const position = ordered.findIndex(item => item.email.id === selected)
  const index = Math.max(0, position)
  const item = ordered[index]
  const current = item?.email
  const emptyInbox = folder === 0 && !counts[0] && !filters.watch
  const visible = !!current && (!single || position !== -1)
  const title = folders[folder].name
  const activeFilter = !!(filters.tags.length || filters.age || filters.read === 'read')
  const newIds = arrivals.filter(id => !seen.has(id))

  function resetSelection() {
    setSelected(undefined)
    setExpanded(false)
    document.querySelector('.messages')?.scrollTo(0, 0)
  }
  function selectFolder(n: number) {
    resetSelection()
    setFolder(n)
    setFilters(defaults)
    setQuery('')
    setModal(null)
  }
  function changeFilters(next: Filter) {
    resetSelection()
    setFilters(next)
    setModal(null)
  }
  function choose(id: string, preview = false) {
    if (!preview) {
      setArrivals(ids => ids.filter(value => value !== id))
      if (!seen.has(id)) setRead(previous => [...previous, id])
    }
    setSelected(id)
    requestAnimationFrame(() => {
      document.querySelector('.record[aria-current="true"]')?.scrollIntoView({ block: 'nearest' })
    })
  }
  function bulk(ids: string[], action: 'archive' | 'read' | 'unread' | 'star' | 'unstar') {
    const include = (old: string[]) => [...new Set([...old,...ids])]
    const changed = new Set(ids)
    const remove = (old: string[]) => old.filter(id => !changed.has(id))
    const count = ids.length + (ids.length === 1 ? ' email' : ' emails')
    if (action === 'archive') {
      box.setArchive(folder === 6 ? remove : include)
      setArrivals(remove)
      notify(count + (folder === 6 ? ' restored' : ' archived'))
      if (current && ids.includes(current.id)) {
        const rest = ordered.filter(entry => !changed.has(entry.email.id))
        setSelected(single ? undefined : rest[Math.min(index,rest.length-1)]?.email.id)
        setExpanded(false)
      }
    } else if (action === 'read' || action === 'unread') {
      setRead(action === 'read' ? include : remove)
      if (action === 'read') setArrivals(remove)
      if (filters.read !== 'any') resetSelection()
      notify(count + ' marked as ' + action)
    } else {
      setStars(action === 'star' ? include : remove)
      notify(count + (action === 'star' ? ' starred' : ' unstarred'))
    }
  }
  function star(id: string) {
    setStars(toggle(stars, id))
    if (folder === 2 && current?.id === id) resetSelection()
  }
  function changeTag(tag: string, focus: boolean) {
    if (focus) {
      selectFolder(0)
      setFilters({...defaults,tags:[tag],watch:tag})
    }
    setAddressTag(tag)
    localStorage.setItem('tm_tag_' + namespace, tag)
    setModal(null)
    notify('Inbox address updated')
  }
  function back() {
    setExpanded(false)
    if (single) setSelected(undefined)
  }
  function move(n: number) {
    if (ordered[n]) choose(ordered[n].email.id)
  }
  function jumpToNew() {
    if (!newIds.length) return
    selectFolder(0)
    choose(newIds[0])
    setArrivals([])
  }
  const keydown = useEffectEvent((e: KeyboardEvent) => {
    if (document.querySelector('dialog[open], :popover-open')) return
    const search = document.querySelector<HTMLInputElement>('#mail-search')
    const key = e.key.toLowerCase()
    if (e.key === 'Escape') {
      if (search && document.activeElement === search) { setQuery(''); search.blur() }
      else if (expanded || (single && visible)) back()
      else if (document.querySelector('.selection')) document.getElementById('cancel-selection')?.click()
      else if (activeFilter || filters.read === 'unread' || q) selectFolder(folder)
      return
    }
    if ((e.metaKey || e.ctrlKey) && key === 'k') {
      e.preventDefault()
      setModal('quick')
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.target === search || document.querySelector('.selection')) return
    if (key === '/') {
      e.preventDefault()
      // Focus before the next keydown so fast typists keep the first character.
      if (expanded || (single && visible)) flushSync(back)
      search?.focus()
    } else if (key === '?') setModal('keys')
    else if (key === 'n') jumpToNew()
    else if (current) {
      if (key === 'j' || key === 'k') {
        const next = !visible ? 0 : index + (key === 'j' ? 1 : -1)
        if (ordered[next]) {
          if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
          choose(ordered[next].email.id, true)
        }
      }
      if (key === 'enter' && document.activeElement === document.body) choose(current.id)
      if (visible && key === 'e' && !e.repeat) bulk([current.id], 'archive')
      if (key === 'arrowup' || key === 'arrowdown') {
        e.preventDefault()
        move(!visible ? 0 : index + (key === 'arrowup' ? -1 : 1))
      }
      if (visible && key === 's') star(current.id)
      if (visible && key === 'c') {
        const value = item.code || item.quickLink
        if (value) copy(value, item.code ? 'Code' : 'Link', notify)
      }
    }
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => keydown(event)
    const timer = setInterval(() => setNow(Date.now()), 30000)
    document.addEventListener('keydown', listener)
    return () => {
      clearInterval(timer)
      document.removeEventListener('keydown', listener)
    }
  }, [])

  const width = Number(localStorage.tm_width)
  const nowReading = visible && (expanded || single)
  const latest = newIds.length ? items.find(m => m.email.id === newIds[0]) : undefined
  const latestValue = latest?.code || latest?.quickLink
  const notice = latest && <div role="status" className="arrivals row">
    <button className="row" onClick={jumpToNew} title="Open newest email">
      <span className="truncate">{newIds.length === 1 ? 'New from ' + sender(latest.email.from).name : newIds.length + ' new emails'}</span>
      <ChevronRight />
    </button>
    {latestValue && <CopyButton key={latest.email.id} label={latest.code ? 'Code' : 'Link'} value={latestValue}
      className="row pill" text={latest.code || 'Copy link'} title={latest.code ? 'Copy newest code' : 'Copy newest link'} notify={notify} />}
    <button className="icon end" title="Dismiss new mail" onClick={() => setArrivals([])}><X /></button>
  </div>
  const utilities = <div className="utilities row end">
        <button className="icon" title={sound ? 'Mute notifications' : 'Enable sound'} onClick={toggleSound}>{sound ? <Volume2 /> : <VolumeX />}</button>
        <button className="icon" title={dark ? 'Light mode' : 'Dark mode'} onClick={toggleTheme}>{dark ? <Sun /> : <Moon />}</button>
        {!narrow && !emptyInbox && <button className="icon" title={listOnly ? 'Use split view' : 'Use list view'} aria-pressed={!listOnly} onClick={() => {
          localStorage.tm_layout = listOnly ? 'split' : 'list'
          setListOnly(!listOnly)
          setSelected(undefined)
          setExpanded(false)
        }}><PanelRight /></button>}
        <button className="icon" title="Settings" onClick={() => { setModal(null); connect() }}><Gear /></button>
      </div>
  const sidebar = <Sidebar demo={demo} namespace={namespace} collapsed={collapsed}
    collapse={() => { localStorage.tm_collapsed = String(!collapsed); setCollapsed(!collapsed) }}
    connect={() => { setModal(null); connect() }} quick={() => setModal('quick')} shortcuts={() => setModal('keys')}
    edit={() => setModal('filters')} folder={folder} counts={counts} select={selectFolder}
    tags={tags} selected={filters.tags} color={color} setTags={names => {
      changeFilters({...filters,tags:names,watch:''})
    }} />
  return <div className={`workspace${single || !current ? ' single' : ''}${nowReading ? ' focus' : ''}${collapsed ? ' collapsed' : ''}`}
    style={width ? {'--preferred': width + 'px'} as CSSProperties : undefined}>
    {!narrow && sidebar}
    <header className="row">
      {narrow && <button className="icon" title="Open mailbox" onClick={() => setModal('more')}><Menu /></button>}
      {emptyInbox ? <div className="row emptyHeading"><h2>Inbox</h2>
        {!demo && <button className="icon" title="Refresh inbox" disabled={box.loading} onClick={box.sync}>
          <RefreshCw className={box.loading ? 'spin' : ''} /></button>}
      </div> : <Address domain={domain} namespace={namespace} tag={addressTag} notify={notify} edit={() => setModal('address')} />}
      {!narrow && utilities}
    </header>
    {narrow && <div className="dock">
      {[Inbox,KeyRound,Link2,Star].map((Icon, i) => {
        const n = [0,3,4,2][i]
        return <button key={n} aria-pressed={folder === n} onClick={() => selectFolder(n)}><Icon />{folders[n].name}</button>
      })}
      <button onClick={() => setModal('quick')}><Zap />Quick copy</button>
    </div>}
    {modal === 'more' && <Modal title="Mailbox" close={() => setModal(null)}>{sidebar}{utilities}</Modal>}
    {emptyInbox ? <EmptyInbox namespace={namespace} domain={domain} tag={addressTag} demo={demo}
      hasArchive={!!counts[6]} openArchive={() => selectFolder(6)} seconds={seconds}
      loading={box.loading} synced={box.synced} error={box.error} sync={box.sync}
      notify={notify} connect={connect} edit={() => setModal('address')} simulate={box.sync} /> :
    <MessageList key={JSON.stringify([folder,filters])} folder={folder} readFilter={filters.read} unseen={unseen}
      readChange={read => changeFilters({...filters,read})}
      oldest={filters.oldest} reverse={() => changeFilters({...filters,oldest:!filters.oldest})}
      bulk={bulk} title={title} items={ordered} demo={demo} current={visible ? current.id : undefined} now={now}
      seen={seen} starred={starred} color={color} open={choose} toggleStar={star} notify={notify}
      tag={filters.tags.map(name => name || 'Untagged').join(', ')}
      setTag={tag => changeFilters({ ...filters, tags:tag ? [tag] : [], watch:'' })} activeFilter={activeFilter}
      filters={() => setModal('filters')} clearFilters={() => selectFolder(0)}
      query={query} search={text => { resetSelection(); setQuery(text) }}
      download={() => download(ordered.map(m => m.email), namespace)} clear={() => setModal('clear')}
      markRead={() => {
        setRead([...new Set([...read, ...ordered.map(m => m.email.id)])])
        resetSelection()
        notify('Messages marked as read')
      }}
      loading={box.loading} error={box.error} synced={box.synced} refresh={box.sync}
      connect={connect} empty={!emails.length} simulate={box.sync}
      arrivals={!nowReading && notice} />}
    {visible && <Reader key={current.id} arrivals={nowReading && notice} item={item} demo={demo} color={color(current.tag)} now={now}
      index={index} total={ordered.length} move={move} notify={notify} connect={connect}
      starred={starred.has(current.id)} read={seen.has(current.id)}
      toggleStar={() => star(current.id)}
      toggleRead={() => {
        setRead(toggle(read, current.id))
        setArrivals(ids => ids.filter(id => id !== current.id))
        if (filters.read !== 'any') resetSelection()
      }}
      back={back} single={single} archived={folder === 6} archive={() => bulk([current.id],'archive')}
      expanded={expanded} expand={() => {
        if (!expanded) choose(current.id)
        setExpanded(!expanded)
      }} />}
    {modal === 'filters' && <Filters value={filters} tags={tags} color={color} change={changeFilters} close={() => setModal(null)} />}
    {modal === 'quick' && <QuickAccess items={items} demo={demo} now={now} notify={notify}
      open={id => { selectFolder(archived.has(id) ? 6 : 0); choose(id) }} close={() => setModal(null)} />}
    {modal === 'keys' && <Modal title="Keyboard shortcuts" close={() => setModal(null)}>
      {keys.map(([key, action]) => <div className="row keyRow" key={key}>{action}<kbd className="end">{key}</kbd></div>)}
    </Modal>}
    {modal === 'address' && <EditTag domain={domain} namespace={namespace} tag={addressTag} tags={addressTags} change={changeTag} close={() => setModal(null)} />}
    {modal === 'clear' && <Modal title="Clear local inbox?" close={() => setModal(null)}>
      <p>{demo ? 'Refresh to restore the sample messages.' : 'This removes all cached messages, archive status, stars and read history for this namespace. Mail on Testmail will return on the next sync.'}</p>
      <footer className="row">
        <button className="secondary" onClick={() => setModal(null)}>Cancel</button>
        <button className="primary danger end" onClick={() => { box.clear(); selectFolder(0) }}>Clear inbox</button>
      </footer>
    </Modal>}
  </div>
}
