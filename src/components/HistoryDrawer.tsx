import { Clock3, RotateCcw, Trash2, X } from 'lucide-react'
import { useI18n } from '../i18n'
import type { HistoryEntry } from '../lib/history'

interface Props {
  open: boolean
  entries: HistoryEntry[]
  busyId?: string
  onClose: () => void
  onOpen: (entry: HistoryEntry) => void
  onDelete: (id: string) => void
  onClear: () => void
}

export function HistoryDrawer({
  open,
  entries,
  busyId,
  onClose,
  onOpen,
  onDelete,
  onClear,
}: Props) {
  const { t, locale } = useI18n()
  if (!open) return null

  return (
    <div className="history-backdrop" onMouseDown={onClose}>
      <aside className="history-drawer" onMouseDown={(event) => event.stopPropagation()}>
        <div className="history-header">
          <div>
            <span className="eyebrow">{t('history.eyebrow')}</span>
            <h2>{t('history.title')}</h2>
          </div>
          <button className="icon-button" title={t('history.close')} onClick={onClose}><X size={18} /></button>
        </div>

        <div className="history-content">
          {entries.length === 0 ? (
            <div className="history-empty">
              <Clock3 size={24} />
              <strong>{t('history.emptyTitle')}</strong>
              <span>{t('history.emptyText')}</span>
            </div>
          ) : entries.map((entry) => (
            <article className="history-card" key={entry.id}>
              <div className="history-card-top">
                <span><Clock3 size={13} /> {new Date(entry.createdAt).toLocaleString(locale)}</span>
                <button className="history-delete" title={t('history.delete')} onClick={() => onDelete(entry.id)}>
                  <Trash2 size={15} />
                </button>
              </div>
              <div className="history-files">
                <div><small>{t('history.original')}</small><strong title={entry.oldName}>{entry.oldName}</strong></div>
                <div><small>{t('history.modified')}</small><strong title={entry.newName}>{entry.newName}</strong></div>
              </div>
              <div className="history-stats">
                <span>{t('history.similar', { value: entry.stats.similarity })}</span>
                <span>{t('history.changes', { count: entry.stats.additions + entry.stats.deletions + entry.stats.replacements + entry.stats.moved })}</span>
              </div>
              <button className="history-reopen" onClick={() => onOpen(entry)} disabled={busyId === entry.id}>
                <RotateCcw size={15} />
                {busyId === entry.id ? t('history.reopening') : t('history.reopen')}
              </button>
            </article>
          ))}
        </div>

        {entries.length > 0 && (
          <div className="history-footer">
            <button className="danger-link" onClick={onClear}><Trash2 size={14} /> {t('history.clear')}</button>
          </div>
        )}
      </aside>
    </div>
  )
}
