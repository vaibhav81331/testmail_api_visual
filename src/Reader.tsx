import { useEffect, useState, type ReactNode } from 'react'
import {
  Archive, ArchiveRestore, ArrowLeft, Braces, ChevronDown, ChevronLeft, ChevronRight, Clock3, Copy, Download, Eye, FileText,
  KeyRound, Link2, Mail, MailOpen, Maximize2, Minimize2, Monitor, Paperclip, Smartphone, Star,
} from 'lucide-react'
import { Avatar } from './Avatar'
import { CopyButton } from './CopyButton'
import { Links } from './Links'
import type { Item } from './QuickAccess'
import { copy, download, expiresAt, sender, shortTime, type Notify } from './mail'

type ReaderProps = {
  item: Item
  arrivals: ReactNode
  demo: boolean
  now: number
  color: string
  index: number
  total: number
  read: boolean
  archived: boolean
  archive: () => void
  starred: boolean
  toggleStar: () => void
  toggleRead: () => void
  move: (index: number) => void
  notify: Notify
  back: () => void
  single: boolean
  expand: () => void
  expanded: boolean
  connect: () => void
}

function Countdown({ until }: { until: number }) {
  const [seconds, setSeconds] = useState(() => Math.ceil((until - Date.now()) / 1000))
  const running = seconds > 0
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setSeconds(Math.ceil((until - Date.now()) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [until, running])
  const min = Math.floor(seconds / 60)
  return <span className="row countdown" title="Estimated from the delivery time and the duration in this message">
    <Clock3 />{running ? `~${min}:${String(seconds % 60).padStart(2, '0')} left` : 'Likely expired'}
  </span>
}

function Highlight({ item, notify }: Pick<ReaderProps, 'item' | 'notify'>) {
  const { email, code, quickLink } = item
  const value = code || quickLink
  if (!value) return null
  const expiry = expiresAt(email)
  const label = code ? 'Code' : 'Link'
  return <section className={'highlight ' + (code ? 'verification' : 'url')}>
    <div className="row kind">{code ? <><KeyRound />Verification code</> : <><Link2 />Email link</>}</div>
    {code ? <strong className="digits" data-length={code.length}>
      {Array.from(code, (digit, i) => <span key={i}>{digit}</span>)}
    </strong> : <strong className="hostname truncate" title={value}>{new URL(value).hostname}</strong>}
    {!code && <span className="linkPath truncate" title={value}>{new URL(value).pathname}</span>}
    <div className="row copyLine">
      <CopyButton value={value} label={label} notify={notify} text={'Copy ' + label.toLowerCase()} className="primary" shortcut="C" />
      {expiry && <Countdown until={expiry} />}
    </div>
  </section>
}

const tabs = [
  { id: 'html', label: 'Preview', Icon: Eye },
  { id: 'text', label: 'Plain text', Icon: FileText },
  { id: 'json', label: 'JSON', Icon: Braces },
]

export default function Reader({
  item, arrivals, demo, now, color, index, total, read, archived, archive, starred, toggleStar, toggleRead, move, notify, back, single, expand, expanded, connect,
}: ReaderProps) {
  const { email, links } = item
  const [view, setView] = useState(email.html ? 'html' : 'text')
  const [details, setDetails] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [images, setImages] = useState(false)
  const { name, address } = sender(email.from)
  const date = new Date(email.timestamp)
  const content = view === 'html' ? email.html : view === 'text' ? email.text : JSON.stringify(email, null, 2)
  const welcome = demo && email.id === 'welcome'
  // Automatically previewing the newest email must not contact the sender.
  const policy = `default-src 'none'; style-src 'unsafe-inline'; img-src data: ${images ? 'https:' : ''}; base-uri 'none'`
  return <main className="reader" aria-label={email.subject || 'Message'}>
    {arrivals}
    <div className="message">
      <div className="row subjectLine">
        {single && <button className="icon back" title="Back to list" onClick={back}><ArrowLeft /></button>}
        <h1>{email.subject || '(No subject)'}</h1>
        <div className="row end tools">
          <button className="icon" title={starred ? 'Remove star' : 'Star email'} onClick={toggleStar}><Star className={starred ? 'gold' : ''} /></button>
          <button className="icon" title={read ? 'Mark as unread' : 'Mark as read'} onClick={toggleRead}>{read ? <Mail /> : <MailOpen />}</button>
          <button className="icon" title={archived ? 'Restore to inbox' : 'Archive email'} onClick={archive}>
            {archived ? <ArchiveRestore /> : <Archive />}</button>
          {!single && <button className="icon" title={expanded ? 'Exit full view' : 'Full view'} onClick={expand}>{expanded ? <Minimize2 /> : <Maximize2 />}</button>}
        </div>
      </div>
      <div className="row byline">
        <Avatar email={email} demo={demo} />
        <div className="identity">
          <div className="row"><b className="truncate">{name}</b><span className="truncate sender-address">&lt;{address}&gt;</span></div>
          <button className="row recipient" onClick={() => setDetails(!details)} aria-expanded={details} title="Message details">
            <span className="truncate">To: {email.to}</span><ChevronDown />
          </button>
        </div>
        <time className="end" title={date.toLocaleString()}>{shortTime(email.timestamp, now)}</time>
      </div>
      {details && <div className="details">
        <div>From: {email.from}</div>
        <button className="row" title="Copy recipient" onClick={() => copy(email.to, 'Recipient', notify)}>To: {email.to}<Copy /></button>
        <div>Received: {date.toLocaleString()}</div>
        <div>ID: {email.id}</div>
      </div>}
      <Highlight item={item} notify={notify} />
      <Links links={links} notify={notify} />
      {email.attachments?.map((file, i) => {
        const valid = /^https?:\/\//i.test(file.downloadUrl) || (demo && file.downloadUrl.startsWith('data:text/plain,'))
        return <a key={i} className="file row" href={valid ? file.downloadUrl : undefined} rel="noreferrer" target="_blank" download={file.filename}>
          <Paperclip />{file.filename} · {valid ? (file.size / 1024).toFixed(1) + ' KB' : 'Unavailable'}
        </a>
      })}
      <div className="tabs row">
        <div className="row segmented">
        {tabs.map(({ id, label, Icon }) => id === 'html' && !email.html ? null :
          <button className="row" aria-pressed={view === id} key={id} onClick={() => setView(id)}><Icon />{label}</button>)}
        </div>
        <div className="row end inspect">
        {view === 'html' && <button className="icon device" aria-pressed={mobile}
          title={mobile ? 'Desktop preview' : 'Mobile preview'} onClick={() => setMobile(!mobile)}>
          {mobile ? <Monitor /> : <Smartphone />}</button>}
        <CopyButton key={view} className="row copyBody" title="Copy view" value={content || ''} label={view === 'html' ? 'HTML' : view === 'text' ? 'Text' : 'JSON'} text="Copy" notify={notify} />
        </div>
      </div>
      <div className={mobile && view === 'html' ? 'mailCanvas mobile' : 'mailCanvas'}>
      {view === 'html' ? demo && email.id !== 'stripe' ?
        <article className={welcome ? 'welcome' : 'bodyCopy'}>
          {welcome && <img src="/flight.webp" alt="Paper airplane flying above the clouds" />}
          <div>
            {email.text?.split('\n\n').map(p => <p key={p}>{p}</p>)}
            {welcome && <button className="primary" onClick={connect}>Connect inbox <ChevronRight /></button>}
          </div>
        </article> :
        <>
          {!demo && !images && /<img\b/i.test(email.html || '') && <button className="imageLoad" onClick={() => setImages(true)}>Load remote images</button>}
          <iframe title="HTML email content" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer"
            srcDoc={`<meta http-equiv="Content-Security-Policy" content="${policy}"><base target="_blank"><style>body{font:15px/1.6 system-ui;color:#252932;margin:20px;overflow-wrap:anywhere}img{max-width:100%;height:auto}</style>${email.html}`} />
        </> : <pre className={view}>{content || '(No text body)'}</pre>}
      </div>
    </div>
    <footer className="row readerFoot">
      <button className="row download" title="Download email as JSON" onClick={() => download(email, 'message')}><Download />Download</button>
      {email.tag && <span className={'row rowTag ' + color}><span className="truncate">{email.tag}</span></span>}
      <div className="row end">
        <button className="icon" title="Previous email" disabled={index <= 0} onClick={() => move(index - 1)}><ChevronLeft /></button>
        <span>{index + 1} of {total}</span>
        <button className="icon" title="Next email" disabled={index >= total - 1} onClick={() => move(index + 1)}><ChevronRight /></button>
      </div>
    </footer>
  </main>
}
