import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { cached, requestMail, save, type Account, type Notify } from './mail'
import { demoDelivery, demoEmails } from './demo'
import { playNewEmailSound } from './emailSound'
import type { Email } from './types'

const demoRead = ['stripe', 'welcome', 'vercel', 'linear', 'slack', 'github-2', 'figma-2']
const demoStars = ['stripe', 'linear']

export function useMailbox(account: Account, seconds: number, sound: boolean, notify: Notify) {
  const { namespace, apiKey } = account
  const key = 'tm_saved_emails_' + namespace
  const [demo] = useState(() => !apiKey && (!namespace || !cached<Email[]>(key, []).length))
  const [emails, setEmails] = useState(() => demo ? demoEmails(Date.now()) : cached<Email[]>(key, []))
  const [read, setRead] = useState<string[]>(() => demo
    ? demoRead
    : cached('tm_read_' + namespace, []))
  const [stars, setStars] = useState<string[]>(() => demo ? demoStars : cached('tm_stars_' + namespace, []))
  const [archive, setArchive] = useState<string[]>(() => demo ? [] : cached('tm_archive_' + namespace, []))
  const [loading, setLoading] = useState(!!apiKey)
  const [synced, setSynced] = useState<number>()
  const [error, setError] = useState('')
  const [arrivals, setArrivals] = useState<string[]>([])
  const [revision, setRevision] = useState(0)
  const pending = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!demo) save('tm_read_' + namespace, read)
  }, [demo, namespace, read])

  useEffect(() => {
    if (!demo) save('tm_stars_' + namespace, stars)
  }, [demo, namespace, stars])

  useEffect(() => {
    if (!demo) save('tm_archive_' + namespace, archive)
  }, [demo, namespace, archive])

  const refresh = useEffectEvent(async () => {
    if (pending.current || !apiKey) return
    const controller = new AbortController()
    pending.current = controller
    setLoading(true)
    try {
      const incoming = await requestMail(account, controller.signal)
      if (controller.signal.aborted) return
      const merged = new Map(emails.map(email => [email.id, email]))
      incoming.forEach(email => merged.set(email.id, email))
      const count = merged.size - emails.length
      const latest = [...merged.values()].sort((a, b) => b.timestamp - a.timestamp).slice(0, 1000)
      setEmails(latest)
      if (!save(key, latest)) notify('Browser storage full. New mail is only available until reload.', true)
      if (count && synced) {
        const previous = new Set(emails.map(email => email.id))
        const fresh = latest.filter(email => !previous.has(email.id))
        setArrivals(ids => [...fresh.map(email => email.id), ...ids].slice(0,1000))
        if (sound) playNewEmailSound()
      }
      setSynced(Date.now())
      setError('')
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Sync failed')
    } finally {
      if (pending.current === controller) {
        pending.current = null
        setLoading(false)
      }
    }
  })

  useEffect(() => {
    if (!apiKey) return
    const timer = setTimeout(refresh, 0)
    const interval = seconds ? setInterval(refresh, seconds * 1000) : undefined
    return () => {
      clearTimeout(timer)
      clearInterval(interval)
      pending.current?.abort()
      pending.current = null
    }
  }, [apiKey, namespace, seconds, revision])

  function clear() {
    pending.current?.abort()
    pending.current = null
    setLoading(false)
    setEmails([])
    setArrivals([])
    setRead([])
    setStars([])
    setArchive([])
    if (!demo) localStorage.removeItem(key)
    notify('Local inbox cleared')
  }

  function simulate(tag: string) {
    if (!demo) return
    const email = demoDelivery(tag)
    setEmails(previous => [email, ...previous].slice(0, 1000))
    setArrivals(previous => [email.id, ...previous])
    if (sound) playNewEmailSound()
  }

  function sync() {
    if (demo) {
      if (!emails.length) {
        setRead(demoRead)
        setStars(demoStars)
        setEmails(demoEmails(Date.now()))
        notify('Sample emails restored')
      } else {
        notify('Demo inbox is up to date')
      }
    } else {
      setRevision(n => n + 1)
    }
  }

  return { archive, setArchive, arrivals, setArrivals, demo, emails, read, setRead, stars, setStars, loading, synced, error, clear, sync, simulate }
}
