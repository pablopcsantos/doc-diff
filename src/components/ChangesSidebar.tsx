import {
  ArrowRight,
  FilePlus2,
  FileX2,
  MessageSquareText,
  MoveRight,
  NotebookTabs,
  RefreshCw,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import type { BlockKind, DocumentChange } from '../types'

interface Props {
  changes: DocumentChange[]
  activeId?: string
  onSelect: (id: string) => void
}

type Filter = 'all' | 'text' | 'annotations'

const labels = {
  added: 'Adicionado',
  deleted: 'Removido',
  replaced: 'Substituído',
  moved: 'Movido',
} as const

const blockLabels: Partial<Record<BlockKind, string>> = {
  footnote: 'Nota de rodapé',
  endnote: 'Nota final',
  comment: 'Comentário',
  header: 'Cabeçalho',
  footer: 'Rodapé',
  'table-cell': 'Tabela',
}

function Icon({ type }: { type: keyof typeof labels }) {
  if (type === 'added') return <FilePlus2 size={15} />
  if (type === 'deleted') return <FileX2 size={15} />
  if (type === 'moved') return <MoveRight size={15} />
  return <RefreshCw size={15} />
}

function blockOf(change: DocumentChange) {
  return change.newBlock ?? change.oldBlock
}

function isAnnotation(change: DocumentChange) {
  const kind = blockOf(change)?.kind
  return kind === 'footnote' || kind === 'endnote' || kind === 'comment'
}

export function ChangesSidebar({ changes, activeId, onSelect }: Props) {
  const [filter, setFilter] = useState<Filter>('all')
  const changed = useMemo(() => changes.filter((change) => change.type !== 'unchanged'), [changes])
  const annotationCount = useMemo(() => changed.filter(isAnnotation).length, [changed])

  const visible = useMemo(() => changed.filter((change) => {
    if (filter === 'annotations') return isAnnotation(change)
    if (filter === 'text') return !isAnnotation(change)
    return true
  }), [changed, filter])

  return (
    <aside className="changes-sidebar">
      <div className="changes-heading">
        <div>
          <span className="eyebrow">Diferenças</span>
          <strong>{changed.length} alterações</strong>
        </div>
      </div>

      <div className="changes-filters" role="group" aria-label="Filtrar diferenças">
        <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
          Todas
        </button>
        <button className={filter === 'text' ? 'active' : ''} onClick={() => setFilter('text')}>
          Texto
        </button>
        <button className={filter === 'annotations' ? 'active' : ''} onClick={() => setFilter('annotations')}>
          <MessageSquareText size={13} /> Anotações {annotationCount > 0 && <span>{annotationCount}</span>}
        </button>
      </div>

      <div className="changes-list">
        {visible.length === 0 ? (
          <div className="empty-changes">
            {filter === 'annotations' ? 'Nenhuma alteração em notas ou comentários.' : 'Nenhuma diferença encontrada.'}
          </div>
        ) : (
          visible.map((change, index) => {
            const type = change.type as keyof typeof labels
            const block = blockOf(change)
            const blockLabel = block ? blockLabels[block.kind] : undefined
            const annotation = isAnnotation(change)

            return (
              <button
                key={change.id}
                className={`change-card ${activeId === change.id ? 'is-active' : ''} ${annotation ? 'is-annotation' : ''}`}
                onClick={() => onSelect(change.id)}
              >
                <div className="change-card-topline">
                  <div className={`change-badge ${type}`}><Icon type={type} /> {labels[type]}</div>
                  {blockLabel && (
                    <span className={`block-kind-badge ${annotation ? 'annotation' : ''}`}>
                      {annotation ? <NotebookTabs size={12} /> : null}
                      {blockLabel}
                    </span>
                  )}
                </div>
                <span className="change-number">{index + 1}</span>

                {block?.kind === 'comment' && block.note?.author && (
                  <div className="comment-meta">
                    <MessageSquareText size={12} />
                    <span>{block.note.author}</span>
                  </div>
                )}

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
