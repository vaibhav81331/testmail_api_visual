import { Archive, CircleAlert, MailPlus, Plug, RefreshCw } from 'lucide-react'
import { Address } from './Controls'
import type { Notify } from './mail'

type Props = {
  namespace: string
  domain: string
  tag: string
  demo: boolean
  error: string
  loading: boolean
  synced?: number
  seconds: number
  hasArchive: boolean
  openArchive: () => void
  simulate: () => void
  sync: () => void
  connect: () => void
  edit: () => void
  notify: Notify
}

export function EmptyInbox({
  namespace, domain, tag, demo, error, loading, synced, seconds, hasArchive,
  openArchive, simulate, sync, connect, edit, notify,
}: Props) {
  const checking = !demo && loading && !synced && !error
  const title = error ? 'Couldn’t check your inbox' : checking ? 'Checking your inbox…' :
    hasArchive ? 'You’re all caught up' : 'Your inbox is empty'
  const description = error || (checking ? 'Looking for messages across all tags.' :
    demo ? 'Try a test delivery or connect your Testmail inbox to receive real messages.' :
    'Send a test email to the address below. Mail from every tag will appear here.')

  return <main className="emptyInbox">
    <div className="waiting">
      <img src="/mailbox.webp" alt="" />
      <h1>{title}</h1>
      <p className={error ? 'error' : ''} role={error ? 'alert' : undefined}>{description}</p>
      {error ? <div className="row emptyActions">
        <button className="primary" onClick={connect}><CircleAlert />Check settings</button>
        <button className="secondary" disabled={loading} onClick={sync}><RefreshCw />Retry</button>
      </div> : demo ? <div className="row emptyActions">
        <button className="primary" onClick={simulate}><MailPlus />Simulate email</button>
        <button className="secondary" onClick={connect}><Plug />Connect inbox</button>
      </div> : !checking && <>
        <Address namespace={namespace} domain={domain} tag={tag} notify={notify} edit={edit} />
        {seconds ? <div className="row autoRefresh">
          <RefreshCw className={loading ? 'spin' : ''} />
          Checking for mail every {seconds} seconds
        </div> : <button className="row autoRefresh textAction" disabled={loading} onClick={sync}>
          <RefreshCw className={loading ? 'spin' : ''} />
          {loading ? 'Checking for mail…' : 'Refresh to check for new mail'}
        </button>}
      </>}
      {hasArchive ? <button className="row textAction" onClick={openArchive}><Archive />View archive</button> :
        demo && <button className="textAction" onClick={sync}>Restore sample mail</button>}
    </div>
  </main>
}
