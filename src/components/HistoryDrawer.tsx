import { Clock3, RotateCcw, Trash2, X } from 'lucide-react'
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
  if (!open) return null

  return (
    <div className="history-backdrop" onMouseDown={onClose}>
      <aside className="history-drawer" onMouseDown={(event) => event.stopPropagation()}>
        <div className="history-header">
          <div>
            <span className="eyebrow">Histórico local</span>
            <h2>Comparações recentes</h2>
          </div>
          <button className="icon-button" title="Fechar" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="history-content">
          {entries.length === 0 ? (
            <div className="history-empty">
              <Clock3 size={24} />
              <strong>Nenhuma comparação salva</strong>
              <span>As próximas comparações aparecerão aqui automaticamente.</span>
            </div>
          ) : entries.map((entry) => (
            <article className="history-card" key={entry.id}>
              <div className="history-card-top">
                <span><Clock3 size={13} /> {new Date(entry.createdAt).toLocaleString('pt-BR')}</span>
                <button className="history-delete" title="Excluir do histórico" onClick={() => onDelete(entry.id)}>
                  <Trash2 size={15} />
                </button>
              </div>
              <div className="history-files">
                <div><small>Original</small><strong title={entry.oldName}>{entry.oldName}</strong></div>
                <div><small>Modificado</small><strong title={entry.newName}>{entry.newName}</strong></div>
              </div>
              <div className="history-stats">
                <span>{entry.stats.similarity}% similar</span>
                <span>{entry.stats.additions + entry.stats.deletions + entry.stats.replacements + entry.stats.moved} alterações</span>
              </div>
              <button className="history-reopen" onClick={() => onOpen(entry)} disabled={busyId === entry.id}>
                <RotateCcw size={15} />
                {busyId === entry.id ? 'Reabrindo…' : 'Reabrir comparação'}
              </button>
            </article>
          ))}
        </div>

        {entries.length > 0 && (
          <div className="history-footer">
            <button className="danger-link" onClick={onClear}><Trash2 size={14} /> Limpar histórico</button>
          </div>
        )}
      </aside>
    </div>
  )
}
