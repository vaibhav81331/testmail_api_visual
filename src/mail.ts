import type { ApiResponse, Email } from './types'

export type Account = { namespace: string, apiKey: string }
export type Notify = (message: string, error?: boolean, manualCopy?: string) => void

export function cached<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export async function requestMail({ namespace, apiKey }: Account, signal: AbortSignal, test = false) {
  const params = new URLSearchParams({ namespace, apikey: apiKey })
  if (test) params.set('limit', '1')
  const response = await fetch(`https://api.testmail.app/api/json?${params}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
  })
  if (!response.ok) throw Error(`Testmail returned HTTP ${response.status}. Check your credentials.`)
  const data: ApiResponse = await response.json()
  if (data.result !== 'success') throw Error(data.message || 'Check your Testmail credentials.')
  return data.emails || []
}

export function sender(from: string) {
  const parts = from?.match(/^(.*?)\s*<([^>]+)>/)
  const address = parts?.[2] || from || ''
  const name = parts?.[1].replace(/^"|"$/g, '') || address.split('@')[0] || 'Unknown sender'
  return { name, address }
}

export function bodyText(email: Email) {
  if (email.text?.trim()) return email.text
  const template = document.createElement('template')
  template.innerHTML = email.html || ''
  template.content.querySelectorAll('style, script, title, head').forEach(node => node.remove())
  template.content.querySelectorAll('p, br, div, li, td, h1, h2, h3').forEach(node => node.after(' '))
  return template.content.textContent || ''
}

export function codeFor(email: Email, body = bodyText(email)) {
  const text = `${email.subject} ${body}`
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\b20\d{2}[-/]\d{1,2}[-/]\d{1,2}\b/g, '')
  const match = text.match(/\b(?:code|otp|verification|confirm|passcode|pin|password)\b\D{0,45}\b(\d{3}[ -]\d{3}|\d{4,8})\b/i)
  if (match) return match[1].replace(/[ -]/g, '')
  return text.match(/\b(\d{4,8})\b\D{0,36}\b(?:code|otp|passcode|pin)\b/i)?.[1]
    || text.trim().match(/^(\d{6})\b/)?.[1]
    || body.match(/^\s*(\d{6})\s*$/m)?.[1]
}

export function expiresAt(email: Email) {
  const match = bodyText(email).match(/\b(?:expires? in|valid for|expires? after)\s+(\d+)\s*(seconds?|minutes?|mins?|hours?|hrs?)\b/i)
  if (!match) return
  const unit = match[2].toLowerCase()[0]
  return email.timestamp + Number(match[1]) * (unit === 'h' ? 3600000 : unit === 'm' ? 60000 : 1000)
}

export function download(emails: Email[] | Email, namespace: string) {
  const blob = new Blob([JSON.stringify(emails, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `testmail-${namespace}-${Date.now()}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export async function copy(value: string, label: string, notify: Notify) {
  try {
    await navigator.clipboard.writeText(value)
    notify(`${label} copied`)
    return true
  } catch {
    notify(label, true, value)
    return false
  }
}

export function shortTime(timestamp: number, now: number) {
  const date = new Date(timestamp)
  const today = new Date(now)
  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  }
  today.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Yesterday'
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// Inspect the markup in an inert template so external resources stay unloaded.
export function linksFor(email: Email) {
  const links = new Map<string, number>()
  function add(href: string, label = '') {
    if (!/^https?:\/\//i.test(href)) return
    try {
      const url = new URL(href)
      if (url.username || url.password) return
      const description = label + ' ' + url.pathname
      const rank = /unsubscribe|opt.out|privacy|terms|preferences/i.test(description) ? -1
        : /sign.?in|log.?in|magic|verif|activate|invitation|invite|confirm|reset|accept|auth/i.test(description) ? 2 : 0
      if (rank !== 0 || !links.has(url.href)) links.set(url.href, rank)
    } catch { /* Ignore incomplete URLs in wrapped messages. */ }
  }
  if (email.html) {
    const template = document.createElement('template')
    template.innerHTML = email.html
    template.content.querySelectorAll('a[href]').forEach(a => add(a.getAttribute('href')?.trim() || '', a.textContent || ''))
  }
  for (const url of email.text?.match(/https?:\/\/[^\s<>"\]]+/gi) || []) add(url.replace(/[.,;)]+$/, ''))
  const sorted = [...links.keys()].sort((a,b) => links.get(b)! - links.get(a)!)
  return { links: sorted, quickLink: sorted.find(url => links.get(url)! >= 0) }
}

export function elapsed(timestamp: number, now: number) {
  const minutes = Math.floor((now - timestamp) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return minutes + 'm ago'
  if (minutes < 1440) return Math.floor(minutes / 60) + 'h ago'
  return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// Some deliveries and older cached messages only carry a recipient address.
export function deliveryTag(email: Email, namespace: string, domain: string) {
  const supplied = email.tag?.trim()
  if (supplied) return supplied
  const prefix = namespace.toLowerCase() + '.'
  const addresses = email.to?.match(/[^\s<>,"]+@[^\s<>,"]+/g) ?? []
  for (const candidate of addresses) {
    const [local,host] = candidate.split('@')
    if (host?.toLowerCase() === domain && local.toLowerCase().startsWith(prefix)) {
      return local.slice(prefix.length)
    }
  }
  return ''
}

export const defaults = { tags: [] as string[], watch: '', read: 'any', age: 0, oldest: false }
export type Filter = typeof defaults
