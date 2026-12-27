import { Check, Layers, Tag } from 'lucide-react'

type Props = {
  counts: Map<string, number>
  selected: string[]
  color: (tag: string) => string
  change: (names: string[]) => void
}

export function TagChoices({counts, selected, color, change}: Props) {
  const all = selected.length === 0
  const names = Array.from(counts.keys())
  if (!names.length) return <p className="noTags">Tags will appear here as mail arrives.</p>
  function toggle(name: string) {
    const current = all ? names : selected
    const next = current.includes(name) ? current.filter(t => t !== name) : [...current,name]
    change(next.length === names.length ? [] : next)
  }
  return <div className="tagChoices" role="group" aria-label="Filter tags">
    <button type="button" className="row navItem allTags" aria-pressed={all} onClick={() => change([])}>
      <Layers />All tags{all && <Check className="end" />}
    </button>
    {names.map(name => {
      const checked = all || selected.includes(name)
      const label = name || 'Untagged'
      return <div key={name} className={'tagChoice row ' + color(name)}>
        <button type="button" className="row navItem category" aria-pressed={!all && checked} title={'Show only ' + label}
          onClick={() => change(selected.length === 1 && checked ? [] : [name])}>
          <Tag /><span className="truncate">{label}</span><small className="end">{counts.get(name)}</small>
        </button>
        <label title={(checked ? 'Exclude ' : 'Include ') + label}>
          <input type="checkbox" aria-label={label} checked={checked} onChange={() => toggle(name)} />
          <span>{checked && <Check />}</span>
        </label>
      </div>
    })}
  </div>
}
