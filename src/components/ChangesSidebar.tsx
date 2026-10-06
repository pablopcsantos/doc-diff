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
import { useI18n, type TranslationKey } from '../i18n'
import type { BlockKind, DocumentChange } from '../types'

interface Props {
  changes: DocumentChange[]
  activeId?: string
  onSelect: (id: string) => void
}

type Filter = 'all' | 'text' | 'annotations'

const typeKeys = {
  added: 'changes.added',
  deleted: 'changes.deleted',
  replaced: 'changes.replaced',
  moved: 'changes.moved',
} satisfies Record<'added' | 'deleted' | 'replaced' | 'moved', TranslationKey>

const blockKeys: Partial<Record<BlockKind, TranslationKey>> = {
  footnote: 'block.footnote',
  endnote: 'block.endnote',
  comment: 'block.comment',
  header: 'block.header',
  footer: 'block.footer',
  'table-cell': 'block.table-cell',
  heading: 'block.heading',
  'list-item': 'block.list-item',
  paragraph: 'block.paragraph',
}

function Icon({ type }: { type: keyof typeof typeKeys }) {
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
  const { t } = useI18n()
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
          <span className="eyebrow">{t('changes.eyebrow')}</span>
          <strong>{t('changes.count', { count: changed.length })}</strong>
        </div>
      </div>

      <div className="changes-filters" role="group" aria-label={t('changes.filterLabel')}>
        <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
          {t('changes.all')}
        </button>
        <button className={filter === 'text' ? 'active' : ''} onClick={() => setFilter('text')}>
          {t('changes.text')}
        </button>
        <button className={filter === 'annotations' ? 'active' : ''} onClick={() => setFilter('annotations')}>
          <MessageSquareText size={13} /> {t('changes.annotations')} {annotationCount > 0 && <span>{annotationCount}</span>}
        </button>
      </div>

      <div className="changes-list">
        {visible.length === 0 ? (
          <div className="empty-changes">
            {filter === 'annotations' ? t('changes.noneAnnotations') : t('changes.none')}
          </div>
        ) : (
          visible.map((change, index) => {
            const type = change.type as keyof typeof typeKeys
            const block = blockOf(change)
            const blockKey = block ? blockKeys[block.kind] : undefined
            const annotation = isAnnotation(change)

            return (
              <button
                key={change.id}
                className={`change-card ${activeId === change.id ? 'is-active' : ''} ${annotation ? 'is-annotation' : ''}`}
                onClick={() => onSelect(change.id)}
              >
                <div className="change-card-topline">
                  <div className={`change-badge ${type}`}><Icon type={type} /> {t(typeKeys[type])}</div>
                  {blockKey && (
                    <span className={`block-kind-badge ${annotation ? 'annotation' : ''}`}>
                      {annotation ? <NotebookTabs size={12} /> : null}
                      {t(blockKey)}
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

                {change.oldBlock && <p><small>{t('changes.before')}</small>{change.oldBlock.text}</p>}
                {change.oldBlock && change.newBlock && <ArrowRight size={14} className="change-arrow" />}
                {change.newBlock && <p><small>{t('changes.after')}</small>{change.newBlock.text}</p>}
              </button>
            )
          })
        )}
      </div>
    </aside>
  )
}
