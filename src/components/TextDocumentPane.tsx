import { FileText } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../i18n'
import { collectRenderedMarkers, type RenderSide, type RenderedChangeMarker } from '../lib/renderedDiff'
import type { DiffSegment, DocumentChange } from '../types'
import { DiffMinimap } from './DiffMinimap'

interface Props {
  title: string
  changes: DocumentChange[]
  side: RenderSide
  activeChangeId?: string
  onSelectChange: (id: string) => void
  onScroll: (side: RenderSide) => void
  registerScrollElement: (side: RenderSide, element: HTMLDivElement | null) => void
}

interface Metrics {
  scrollRatio: number
  viewportRatio: number
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value))
}

function changeClass(change: DocumentChange, side: RenderSide) {
  if (change.type === 'added') return 'dd-added'
  if (change.type === 'deleted') return 'dd-deleted'
  if (change.type === 'moved') return 'dd-moved'
  if (change.type === 'replaced') return side === 'old' ? 'dd-replaced-old' : 'dd-replaced-new'
  return ''
}

function segmentsFor(change: DocumentChange, side: RenderSide) {
  return side === 'old' ? change.oldSegments : change.newSegments
}

function InlineText({ segments, side }: { segments: DiffSegment[]; side: RenderSide }) {
  if (!segments.length) return <>&nbsp;</>
  return (
    <>
      {segments.map((segment, index) => (
        segment.changed
          ? <mark key={index} className={`dd-inline-change ${side === 'old' ? 'dd-inline-removed' : 'dd-inline-added'}`}>{segment.value}</mark>
          : <span key={index}>{segment.value}</span>
      ))}
    </>
  )
}

export function TextDocumentPane({
  title,
  changes,
  side,
  activeChangeId,
  onSelectChange,
  onScroll,
  registerScrollElement,
}: Props) {
  const { t } = useI18n()
  const scrollRef = useRef<HTMLDivElement>(null)
  const renderRef = useRef<HTMLDivElement>(null)
  const [markers, setMarkers] = useState<RenderedChangeMarker[]>([])
  const [metrics, setMetrics] = useState<Metrics>({ scrollRatio: 0, viewportRatio: 1 })

  const entries = useMemo(() => changes
    .map((change) => ({
      change,
      block: side === 'old' ? change.oldBlock : change.newBlock,
      segments: segmentsFor(change, side),
    }))
    .filter((entry) => Boolean(entry.block))
    .sort((a, b) => a.block!.sourceIndex - b.block!.sourceIndex), [changes, side])

  const refreshMetrics = () => {
    const scroll = scrollRef.current
    const rendered = renderRef.current
    if (!scroll || !rendered) return
    const maxScroll = Math.max(scroll.scrollHeight - scroll.clientHeight, 0)
    setMetrics({
      scrollRatio: maxScroll > 0 ? clamp(scroll.scrollTop / maxScroll) : 0,
      viewportRatio: clamp(scroll.clientHeight / Math.max(scroll.scrollHeight, 1)),
    })
    setMarkers(collectRenderedMarkers(scroll, rendered))
  }

  useEffect(() => {
    const scroll = scrollRef.current
    const rendered = renderRef.current
    if (!scroll || !rendered) return

    registerScrollElement(side, scroll)
    refreshMetrics()

    const handleScroll = () => {
      refreshMetrics()
      onScroll(side)
    }
    const resizeObserver = new ResizeObserver(refreshMetrics)
    scroll.addEventListener('scroll', handleScroll, { passive: true })
    resizeObserver.observe(scroll)
    resizeObserver.observe(rendered)

    return () => {
      registerScrollElement(side, null)
      scroll.removeEventListener('scroll', handleScroll)
      resizeObserver.disconnect()
    }
  }, [side, onScroll, registerScrollElement, entries.length])

  const seek = (ratio: number) => {
    const scroll = scrollRef.current
    if (!scroll) return
    const maxScroll = Math.max(scroll.scrollHeight - scroll.clientHeight, 0)
    scroll.scrollTo({ top: maxScroll * clamp(ratio), behavior: 'smooth' })
  }

  return (
    <section className="word-pane text-document-pane">
      <div className="word-pane-header">
        <div className="word-pane-title">
          <FileText size={15} />
          <strong title={title}>{title}</strong>
        </div>
        <span className="page-indicator">{t('pane.textView')}</span>
      </div>

      <div className="word-pane-frame">
        <div ref={scrollRef} className="word-scrollport text-scrollport">
          <div ref={renderRef} className="text-render-surface">
            <article className="text-paper">
              {entries.map(({ change, block, segments }) => {
                if (!block) return null
                const changed = change.type !== 'unchanged'
                const className = changed ? `text-line dd-change-block ${changeClass(change, side)} ${activeChangeId === change.id ? 'dd-selected' : ''}` : 'text-line'
                return (
                  <div
                    key={`${side}-${block.sourceIndex}-${change.id}`}
                    className={className}
                    data-doc-diff-change-id={changed ? change.id : undefined}
                    data-doc-diff-type={changed ? change.type : undefined}
                    onClick={() => changed && onSelectChange(change.id)}
                  >
                    <span className="text-line-number">{block.sourceIndex + 1}</span>
                    <span className="text-line-content">
                      {change.type === 'replaced'
                        ? <InlineText segments={segments} side={side} />
                        : (block.text || <>&nbsp;</>)}
                    </span>
                  </div>
                )
              })}
            </article>
          </div>
        </div>

        <DiffMinimap
          markers={markers}
          activeId={activeChangeId}
          scrollRatio={metrics.scrollRatio}
          viewportRatio={metrics.viewportRatio}
          onSelect={onSelectChange}
          onSeek={seek}
        />
      </div>
    </section>
  )
}
