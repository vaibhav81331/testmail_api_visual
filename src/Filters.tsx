import { type Filter, defaults } from './mail'
import { useState } from 'react'
import { Check } from 'lucide-react'
import { TagChoices } from './TagChoices'
import { Modal } from './Controls'

type Props = {
  value: Filter
  tags: Map<string, number>
  color: (tag: string) => string
  change: (filters: Filter) => void
  close: () => void
}

export function Filters({ value, tags, color, change, close }: Props) {
  const [draft, update] = useState(value)
  return <Modal title="Filter and sort" close={close}>
    <form onSubmit={event => { event.preventDefault(); change(draft) }}>
      <h3 className="filterTitle">Tags</h3>
      <TagChoices counts={tags} selected={draft.tags} color={color}
        change={names => update({...draft,tags:names,watch:''})} />
      <label>Read status<select value={draft.read} onChange={e => update({ ...draft, read: e.target.value })}>
        <option value="any">All messages</option><option value="unread">Unread only</option><option value="read">Read only</option>
      </select></label>
      <label>Received<select value={draft.age} onChange={e => update({ ...draft, age: Number(e.target.value) })}>
        <option value="0">Any time</option><option value="15">Last 15 minutes</option><option value="60">Last hour</option>
        <option value="1440">Last 24 hours</option><option value="10080">Last week</option>
      </select></label>
      <label>Sort by<select value={draft.oldest ? 'old' : 'new'} onChange={e => update({ ...draft, oldest: e.target.value === 'old' })}>
        <option value="new">Newest first</option><option value="old">Oldest first</option>
      </select></label>
      <footer className="row">
        <button type="button" className="secondary" onClick={() => change(defaults)}>Reset all</button>
        <button className="primary end"><Check />Apply filters</button>
      </footer>
    </form>
  </Modal>
}
