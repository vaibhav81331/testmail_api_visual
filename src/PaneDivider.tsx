import { useRef } from 'react'

// The visual width is clamped by CSS when the screen shrinks.
export function PaneDivider() {
  const dragOffset = useRef(0)
  function resize(node: HTMLDivElement, requested: number | null) {
    const shell = node.closest<HTMLElement>('.workspace')!
    if (requested === null) {
      shell.style.removeProperty('--preferred')
      localStorage.removeItem('tm_width')
    } else {
      const width = Math.round(Math.max(320, Math.min(requested, 620, shell.clientWidth - node.parentElement!.getBoundingClientRect().left - 410)))
      shell.style.setProperty('--preferred', width + 'px')
      localStorage.tm_width = String(width)
    }
    node.setAttribute('aria-valuenow', String(node.parentElement!.clientWidth))
  }
  return <div className="resizeBar" role="separator" tabIndex={0} aria-label="Resize inbox" aria-orientation="vertical"
    aria-valuemin={320} aria-valuemax={620} aria-valuenow={Number(localStorage.tm_width) || 386}
    title="Drag to resize · Double-click to reset"
    onDoubleClick={e => resize(e.currentTarget, null)}
    onKeyDown={e => {
      if (!['ArrowLeft','ArrowRight','Home'].includes(e.key)) return
      e.preventDefault()
      resize(e.currentTarget, e.key === 'Home' ? null : e.currentTarget.parentElement!.clientWidth + (e.key === 'ArrowRight' ? 16 : -16))
    }}
    onPointerDown={e => {
      if (e.button !== 0) return
      const el = e.currentTarget
      dragOffset.current = e.clientX - el.parentElement!.clientWidth
      el.setPointerCapture(e.pointerId)
    }}
    onPointerMove={e => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) resize(e.currentTarget, e.clientX - dragOffset.current)
    }} />
}
