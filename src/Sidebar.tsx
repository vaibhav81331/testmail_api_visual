import { Inbox, Keyboard, PanelLeft, Plug, Settings, Tags, Zap } from 'lucide-react'
import { TagChoices } from './TagChoices'
import { folders } from './folders'

type Props = {
  demo: boolean
  namespace: string
  collapsed: boolean
  collapse: () => void
  quick: () => void
  connect: () => void
  shortcuts: () => void
  edit: () => void
  folder: number
  counts: number[]
  select: (index: number) => void
  tags: Map<string, number>
  selected: string[]
  setTags: (tags: string[]) => void
  color: (tag: string) => string
}

export function Sidebar({demo,namespace,collapsed,collapse,quick,connect,shortcuts,edit,folder,counts,select,tags,selected,setTags,color}: Props) {
  const group = (indexes: number[]) => indexes.map(index => {
    const {name, icon: Icon} = folders[index]
    return <button key={name} className="row navItem" aria-label={name} title={name} aria-pressed={index===folder}
      onClick={() => select(index)}>
      <Icon /><span>{name}</span><small className="end">{counts[index]}</small>
    </button>
  })
  return <aside aria-label="Mailbox">
    <div className="row brand">
      <img src="/favicon.svg" alt="" /><strong>InboxFlow</strong>
      <button className="icon end" title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={collapse}><PanelLeft /></button>
    </div>
    <button className="primary quickCopy" title="Quick copy" onClick={quick}>
      <Zap /><span>Quick copy</span><kbd className="end">{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
    </button>
    <nav>
      <h3>Mailbox</h3>
      {group([0,2,5,6])}
      <h3>Smart views</h3>
      {group([3,4,1])}
      <div className="tagHead row">
        <h3>Tags</h3>
        <button className="icon end" title="Filter by tag" onClick={edit}><Tags /></button>
      </div>
      <TagChoices counts={tags} selected={selected} color={color} change={setTags} />
    </nav>
    <div className="sideFoot">
      <button className="row navItem shortcuts" title="Keyboard shortcuts" onClick={shortcuts}>
        <Keyboard /><span>Shortcuts</span><kbd className="end">?</kbd>
      </button>
      <button className="account row" title={demo ? 'Connect inbox' : 'Inbox settings'} onClick={connect}>
        <span className="accountMark">{demo ? <Plug /> : <Inbox />}</span>
        <span className="truncate"><b className="truncate">{demo ? 'Demo inbox' : namespace}</b>
          <small>{demo ? 'Connect inbox' : 'Manage inbox'}</small></span>
        <Settings className="end" />
      </button>
    </div>
  </aside>
}
