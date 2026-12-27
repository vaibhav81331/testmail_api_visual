import { sender } from './mail'
import type { Email } from './types'

const marks: Record<string, React.ReactNode> = {
  github: <svg viewBox="0 0 24 24" fill="white"><path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.24c-3.34.73-4.04-1.41-4.04-1.41-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.31-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.25 2.87.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.81 1.1.81 2.23v3.3c0 .32.22.69.83.58A12 12 0 0 0 12 .5Z"/></svg>,
  stripe: <b>s</b>,
  figma: <svg viewBox="0 0 20 30"><path fill="#f24e1e" d="M10 0H5a5 5 0 0 0 0 10h5Z"/><path fill="#ff7262" d="M10 0h5a5 5 0 0 1 0 10h-5Z"/><path fill="#a259ff" d="M10 10H5a5 5 0 0 0 0 10h5Z"/><circle fill="#1abcfe" cx="15" cy="15" r="5"/><path fill="#0acf83" d="M10 20H5a5 5 0 1 0 5 5Z"/></svg>,
  vercel: <svg viewBox="0 0 24 24"><path fill="white" d="M1 21 12 2 23 21Z"/></svg>,
  linear: <svg viewBox="0 0 32 32"><defs><clipPath id="round"><circle cx="16" cy="16" r="15"/></clipPath></defs><g clipPath="url(#round)" stroke="white" strokeWidth="3"><path d="m0 18 14 14M0 11 21 32M0 4 28 32"/><path fill="white" d="M0 -3 35 32V-3Z"/></g></svg>,
  notion: <b>N</b>,
  slack: <svg viewBox="0 0 32 32">{['#36c5f0','#2eb67d','#ecb22e','#e01e5a'].map((color,i) => <g key={color} fill={color} transform={`rotate(${90*i} 16 16)`}><rect x="1" y="9" width="14" height="6" rx="3"/><circle cx="12" cy="4" r="3"/></g>)}</svg>,
}

export function Avatar({ email, demo }: { email: Email, demo: boolean }) {
  const { name } = sender(email.from)
  const tones = ['blue', 'violet', 'green', 'orange', 'rose', 'cyan']
  const brand = demo ? name.toLowerCase() : 'initial ' + tones[name.charCodeAt(0) % tones.length]
  if (brand === 'inboxflow') return <img className="avatar" src="/favicon.svg" alt="" />
  return <span aria-hidden="true" className={`avatar ${brand}`}>{marks[brand] || name[0].toUpperCase()}</span>
}
