import { ArrowRight, FilePlus2, FileX2, MoveRight, RefreshCw } from 'lucide-react'
import type { DocumentChange } from '../types'

interface Props {
  changes: DocumentChange[]
  activeId?: string
  onSelect: (id: string) => void
}

const labels = {
  added: 'Adicionado',
  deleted: 'Removido',
  replaced: 'Substituído',
  moved: 'Movido',
} as const

function Icon({ type }: { type: keyof typeof labels }) {
  if (type === 'added') return <FilePlus2 size={15} />
  if (type === 'deleted') return <FileX2 size={15} />
  if (type === 'moved') return <MoveRight size={15} />
  return <RefreshCw size={15} />
}

export function ChangesSidebar({ changes, activeId, onSelect }: Props) {
  const visible = changes.filter((change) => change.type !== 'unchanged')
  return (
    <aside className="changes-sidebar">
      <div className="changes-heading">
        <div>
          <span className="eyebrow">Diferenças</span>
          <strong>{visible.length} alterações</strong>
        </div>
      </div>
      <div className="changes-list">
        {visible.length === 0 ? (
          <div className="empty-changes">Nenhuma diferença encontrada.</div>
        ) : (
          visible.map((change, index) => {
            const type = change.type as keyof typeof labels
            return (
              <button
                key={change.id}
                className={`change-card ${activeId === change.id ? 'is-active' : ''}`}
                onClick={() => onSelect(change.id)}
              >
                <div className={`change-badge ${type}`}><Icon type={type} /> {labels[type]}</div>
                <span className="change-number">{index + 1}</span>
                {change.oldBlock && <p><small>Antes</small>{change.oldBlock.text}</p>}
                {change.oldBlock && change.newBlock && <ArrowRight size={14} className="change-arrow" />}
                {change.newBlock && <p><small>Depois</small>{change.newBlock.text}</p>}
              </button>
            )
          })
        )}
      </div>
    </aside>
  )
}
