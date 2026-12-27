import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { copy, type Notify } from './mail'

type Props = {
  value: string
  label: string
  notify: Notify
  className?: string
  text?: string
  title?: string
  shortcut?: string
}

export function CopyButton({ value, label, notify, className = 'icon', text, title, shortcut }: Props) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(timer)
  }, [copied])
  const name = title || 'Copy ' + label.toLowerCase()
  return <button className={`${className} ${copied ? 'copied' : ''}`} title={name} aria-label={name}
    onClick={async () => setCopied(await copy(value, label, notify))}>
    {copied ? <Check /> : <Copy />}
    {text && <span>{copied ? 'Copied' : text}</span>}
    {shortcut && <kbd>{shortcut}</kbd>}
  </button>
}
