import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { cached, save, type Notify } from './mail'
import { playNewEmailSound } from './emailSound'
import type { Email } from './types'

export function useMailbox(namespace: string, seconds: number, sound: boolean, notify: Notify) {
  const [emails, setEmails] = useState<Email[]>([])
  const [read, setRead] = useState<string[]>(() => cached('tm_read_' + namespace, []))
  const [stars, setStars] = useState<string[]>(() => cached('tm_stars_' + namespace, []))
  const [archive, setArchive] = useState<string[]>(() => cached('tm_archive_' + namespace, []))
  const [loading, setLoading] = useState(true)
  const [synced, setSynced] = useState<number>()
  const [error, setError] = useState('')
  const [arrivals, setArrivals] = useState<string[]>([])
  const [revision, setRevision] = useState(0)
  const pending = useRef<AbortController | null>(null)

  useEffect(() => {
    save('tm_read_' + namespace, read)
  }, [namespace, read])

  useEffect(() => {
    save('tm_stars_' + namespace, stars)
  }, [namespace, stars])

  useEffect(() => {
    save('tm_archive_' + namespace, archive)
  }, [namespace, archive])

  const refresh = useEffectEvent(async () => {
    if (pending.current) return
    const controller = new AbortController()
    pending.current = controller
    setLoading(true)
    try {
      const response = await fetch('/api/mail', {
        cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)])
      })
      const data = await response.json()
      if (!response.ok || data.result !== 'success' || !Array.isArray(data.emails)) {
        throw Error(data.message || 'Unable to load Testmail messages.')
      }
      const incoming: Email[] = data.emails
      if (controller.signal.aborted) return
      const latest = incoming.slice().sort((a, b) => b.timestamp - a.timestamp)
      setEmails(latest)
      if (synced) {
        const previous = new Set(emails.map(email => email.id))
        const fresh = latest.filter(email => !previous.has(email.id))
        const active = new Set(latest.map(email => email.id))
        setArrivals(ids => [...fresh.map(email => email.id), ...ids.filter(id => active.has(id))])
        if (sound && fresh.length) playNewEmailSound()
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
    const timer = setTimeout(refresh, 0)
    const interval = seconds ? setInterval(refresh, seconds * 1000) : undefined
    return () => {
      clearTimeout(timer)
      clearInterval(interval)
      pending.current?.abort()
      pending.current = null
    }
  }, [namespace, seconds, revision])

  function clear() {
    pending.current?.abort()
    pending.current = null
    setLoading(false)
    setEmails([])
    setArrivals([])
    setRead([])
    setStars([])
    setArchive([])
    localStorage.removeItem('tm_saved_emails_' + namespace)
    notify('Local inbox cleared')
  }

  function sync() {
    setRevision(n => n + 1)
  }

  return { archive, setArchive, arrivals, setArrivals, demo: false, emails, read, setRead, stars, setStars, loading, synced, error, clear, sync }
}
