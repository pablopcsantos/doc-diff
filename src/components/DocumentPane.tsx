import type { DiffSegment, DocumentBlock, DocumentChange } from '../types'

interface Props {
  title: string
  changes: DocumentChange[]
  side: 'old' | 'new'
  activeChangeId?: string
  registerRow: (id: string, element: HTMLDivElement | null) => void
}

function renderSegments(segments: DiffSegment[], side: 'old' | 'new') {
  return segments.map((segment, index) =>
    segment.changed ? (
      <mark key={index} className={`inline-change ${side === 'old' ? 'removed' : 'added'}`}>
        {segment.value}
      </mark>
    ) : (
      <span key={index}>{segment.value}</span>
    ),
  )
}

function blockClass(block?: DocumentBlock) {
  if (!block) return ''
  return `block-${block.kind}`
}

export function DocumentPane({ title, changes, side, activeChangeId, registerRow }: Props) {
  return (
    <section className="document-pane">
      <div className="document-pane-header">
        <strong>{title}</strong>
      </div>
      <div className="paper">
        <div className="paper-content">
          {changes.map((change) => {
            const block = side === 'old' ? change.oldBlock : change.newBlock
            const segments = side === 'old' ? change.oldSegments : change.newSegments
            const isChanged = change.type !== 'unchanged'
            return (
              <div
                key={`${side}-${change.id}`}
                ref={(element) => registerRow(change.id, element)}
                className={`doc-row ${blockClass(block)} ${isChanged ? `change-${change.type}` : ''} ${activeChangeId === change.id ? 'is-active' : ''}`}
                data-change-id={change.id}
              >
                {block ? (
                  <div className="doc-block">
                    {block.kind === 'list-item' && <span className="list-bullet">•</span>}
                    <span>{renderSegments(segments, side)}</span>
                  </div>
                ) : (
                  <div className="doc-block placeholder" aria-hidden="true">&nbsp;</div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
