import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, Eye, EyeOff, Mail, Plug, X, Shuffle } from 'lucide-react'
import { CopyButton } from './CopyButton'
import { requestMail, type Account, type Notify } from './mail'

export function Modal({ title, close, children }: { title: string, close: () => void, children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector('textarea')?.select()
    el.querySelector<HTMLInputElement>('.search input')?.focus()
    return () => el.close()
  }, [])
  return <dialog ref={dialog} aria-label={title} onCancel={close}
    onClick={event => { if (event.target === dialog.current) close() }}>
    <div className="modal">
      <div className="row"><h2>{title}</h2><button className="icon end" title="Close" onClick={close}><X /></button></div>
      {children}
    </div>
  </dialog>
}

type SettingsProps = {
  account: Account
  save: (account: Account, seconds: number) => void
  seconds: number
  close: () => void
}
export function Settings({ account, seconds, save, close }: SettingsProps) {
  const [namespace, setNamespace] = useState(account.namespace)
  const [apiKey, setKey] = useState(account.apiKey)
  const [interval, setInterval] = useState(seconds)
  const [visible, setVisible] = useState(false)
  const [status, setStatus] = useState('')
  const [controller] = useState(() => new AbortController())
  const testing = status === 'testing'
  const values = { namespace: namespace.trim(), apiKey: apiKey.trim() }
  const valid = !!(values.namespace && values.apiKey)

  async function test() {
    setStatus('testing')
    try {
      await requestMail(values, controller.signal, true)
      setStatus('success')
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Connection failed')
    }
  }

  return <Modal title={account.apiKey ? 'Inbox settings' : 'Connect your inbox'} close={() => { controller.abort(); close() }}>
    <p>Find your namespace and API key in your <a href="https://testmail.app/console" target="_blank" rel="noreferrer">Testmail dashboard</a>. Your key and emails are stored in this browser.</p>
    <form onSubmit={event => { event.preventDefault(); if (valid && !testing) save(values, interval) }}>
      <label>Namespace<input required disabled={testing} placeholder="e.g. 15ey7" value={namespace}
        onChange={e => { setNamespace(e.target.value.trim()); setStatus('') }} /></label>
      <label htmlFor="key">API key</label>
      <div className="password">
        <input id="key" required autoComplete="off" disabled={testing} type={visible ? 'text' : 'password'} placeholder="Enter your API key" value={apiKey}
          onChange={e => { setKey(e.target.value.trim()); setStatus('') }} />
        <button type="button" className="icon" title={visible ? 'Hide API key' : 'Show API key'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff /> : <Eye />}</button>
      </div>
      <label>Auto-refresh<select value={interval} onChange={e => setInterval(Number(e.target.value))}>
        {[5, 10, 30, 60, 0].map(s => <option key={s} value={s}>{s ? `Every ${s} seconds` : 'Manual only'}</option>)}
      </select></label>
      {status && !testing && <p role="status" className={status === 'success' ? 'success' : 'error'}>
        {status === 'success' ? 'Connection verified' : status}</p>}
      <footer className="row">
        <button type="button" className="secondary" disabled={!valid || testing} onClick={test}><Plug />{testing ? 'Testing…' : 'Test connection'}</button>
        <button className="primary end" disabled={!valid || testing}>{account.apiKey ? 'Save settings' : 'Connect inbox'}</button>
      </footer>
    </form>
    {account.apiKey && <details className="disconnect">
      <summary>Disconnect inbox</summary>
      <p>This removes the saved API key and returns to the demo. Cached messages stay in this browser for when you reconnect.</p>
      <button className="secondary" disabled={testing} onClick={() => save({ namespace: '', apiKey: '' }, seconds)}>Remove API key</button>
    </details>}
  </Modal>
}

export function Address({ domain, namespace, tag, notify, edit }: { domain: string, namespace: string, tag: string, notify: Notify, edit: () => void }) {
  const address = `${namespace}.${tag}@${domain}`
  return <div className="address row">
    <button title="Change address tag" className="row" onClick={edit}>
      <Mail /><span className="truncate">{namespace}.<b>{tag}</b>@{domain}</span><ChevronDown />
    </button>
    <CopyButton key={address} className="primary" title="Copy inbox address" value={address} label={domain === 'inbox.example' ? 'Sample address' : 'Address'} text="Copy address" notify={notify} />
  </div>
}

export function EditTag({ domain, namespace, tag, tags, close, change }: {
  domain: string, namespace: string, tag: string, tags: string[], close: () => void, change: (value: string, focus: boolean) => void
}) {
  const [value, setValue] = useState(tag)
  const [focus, setFocus] = useState(false)
  return <Modal title="Inbox address" close={close}>
    <p>Use a different tag for each test. {domain === 'inbox.example' ? 'This sample address can’t receive mail. Connect Testmail to use a live address.' : 'Messages sent to these addresses arrive in the same inbox.'}</p>
    <form onSubmit={event => { event.preventDefault(); if (value) change(value, focus) }}>
      <label htmlFor="addressTag">Address tag</label>
      <div className="password">
        <input id="addressTag" value={value} required maxLength={50} placeholder="e.g. signup"
        onChange={e => setValue(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))} />
        <button type="button" className="icon" title="Generate random tag" onClick={() => setValue('test-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(36).padStart(6,'0').slice(0,6))}><Shuffle /></button>
      </div>
      <div className="row choices">{tags.map(t => <button key={t} type="button" aria-pressed={t === value}
        onClick={() => setValue(t)}>{t}</button>)}</div>
      <label className="focusTag"><input type="checkbox" checked={focus} onChange={e => setFocus(e.target.checked)} />
        Show only mail for this tag
      </label>
      <p>{namespace}.<strong>{value || '[tag]'}</strong>@{domain}</p>
      <footer className="row"><button type="button" className="secondary" onClick={close}>Cancel</button>
        <button className="primary end" disabled={!value}><Check />Use address</button></footer>
    </form>
  </Modal>
}
