import { FileText, LoaderCircle } from 'lucide-react'
import { renderAsync } from 'docx-preview'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../i18n'
import { collectRenderedMarkers, annotateRenderedDocument, type RenderSide, type RenderedChangeMarker } from '../lib/renderedDiff'
import type { DocumentChange } from '../types'
import { DiffMinimap } from './DiffMinimap'

interface Props {
  title: string
  file: File
  changes: DocumentChange[]
  side: RenderSide
  activeChangeId?: string
  onSelectChange: (id: string) => void
  onScroll: (side: RenderSide) => void
  registerScrollElement: (side: RenderSide, element: HTMLDivElement | null) => void
}

interface ViewportMetrics {
  scrollRatio: number
  viewportRatio: number
  currentPage: number
  totalPages: number
}

const initialMetrics: ViewportMetrics = {
  scrollRatio: 0,
  viewportRatio: 1,
  currentPage: 1,
  totalPages: 1,
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value))
}

export function WordDocumentPane({
  title,
  file,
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
  const [rendering, setRendering] = useState(true)
  const [renderError, setRenderError] = useState<string>()
  const [markers, setMarkers] = useState<RenderedChangeMarker[]>([])
  const [metrics, setMetrics] = useState<ViewportMetrics>(initialMetrics)
  const pageClassName = useMemo(() => `docx-${side}`, [side])

  const updateMetrics = () => {
    const scroll = scrollRef.current
    const rendered = renderRef.current
    if (!scroll || !rendered) return

    const maxScroll = Math.max(scroll.scrollHeight - scroll.clientHeight, 0)
    const scrollRatio = maxScroll > 0 ? clamp(scroll.scrollTop / maxScroll) : 0
    const viewportRatio = clamp(scroll.clientHeight / Math.max(scroll.scrollHeight, 1))
    const pages = Array.from(rendered.querySelectorAll<HTMLElement>(`section.${pageClassName}`))
    const scrollRect = scroll.getBoundingClientRect()
    const viewportCenter = scrollRect.top + scroll.clientHeight / 2

    let currentPage = 1
    if (pages.length > 1) {
      let bestDistance = Number.POSITIVE_INFINITY
      pages.forEach((page, index) => {
        const rect = page.getBoundingClientRect()
        const pageCenter = rect.top + rect.height / 2
        const distance = Math.abs(pageCenter - viewportCenter)
        if (distance < bestDistance) {
          bestDistance = distance
          currentPage = index + 1
        }
      })
    }

    setMetrics({
      scrollRatio,
      viewportRatio,
      currentPage,
      totalPages: Math.max(pages.length, 1),
    })
  }

  const refreshMarkers = () => {
    const scroll = scrollRef.current
    const rendered = renderRef.current
    if (!scroll || !rendered) return
    setMarkers(collectRenderedMarkers(scroll, rendered))
    updateMetrics()
  }

  useEffect(() => {
    const scroll = scrollRef.current
    const rendered = renderRef.current
    if (!scroll || !rendered) return

    let cancelled = false
    setRendering(true)
    setRenderError(undefined)
    setMarkers([])
    rendered.innerHTML = ''

    renderAsync(file, rendered, rendered, {
      className: pageClassName,
      inWrapper: true,
      breakPages: true,
      ignoreWidth: false,
      ignoreHeight: false,
      ignoreFonts: false,
      ignoreLastRenderedPageBreak: false,
      experimental: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderEndnotes: true,
      renderChanges: false,
      renderComments: true,
      useBase64URL: false,
      debug: false,
    })
      .then(() => {
        if (cancelled) return
        annotateRenderedDocument(rendered, changes, side, pageClassName)
        requestAnimationFrame(() => {
          if (cancelled) return
          refreshMarkers()
          if (activeChangeId) {
            const target = rendered.querySelector<HTMLElement>(`[data-doc-diff-change-id="${activeChangeId}"]`)
            if (target) {
              const scrollRect = scroll.getBoundingClientRect()
              const targetRect = target.getBoundingClientRect()
              scroll.scrollTop = Math.max(
                0,
                scroll.scrollTop + targetRect.top - scrollRect.top - scroll.clientHeight / 2 + targetRect.height / 2,
              )
            }
          }
          setRendering(false)
        })
      })
      .catch((cause) => {
        if (cancelled) return
        setRendering(false)
        setRenderError(cause instanceof Error ? cause.message : t('pane.renderError'))
      })

    return () => {
      cancelled = true
      rendered.innerHTML = ''
    }
  }, [file, changes, side, pageClassName])

  useEffect(() => {
    const rendered = renderRef.current
    if (!rendered) return

    rendered.querySelectorAll<HTMLElement>('.dd-selected').forEach((element) => {
      element.classList.remove('dd-selected')
    })
    if (!activeChangeId) return
    rendered
      .querySelectorAll<HTMLElement>(`[data-doc-diff-change-id="${activeChangeId}"]`)
      .forEach((element) => element.classList.add('dd-selected'))
  }, [activeChangeId, markers])

  useEffect(() => {
    const scroll = scrollRef.current
    const rendered = renderRef.current
    if (!scroll || !rendered) return

    registerScrollElement(side, scroll)

    const handleScroll = () => {
      updateMetrics()
      onScroll(side)
    }
    const handleClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-doc-diff-change-id]')
      const id = target?.dataset.docDiffChangeId
      if (id) onSelectChange(id)
    }

    scroll.addEventListener('scroll', handleScroll, { passive: true })
    rendered.addEventListener('click', handleClick)

    const resizeObserver = new ResizeObserver(() => refreshMarkers())
    resizeObserver.observe(scroll)
    resizeObserver.observe(rendered)

    return () => {
      registerScrollElement(side, null)
      scroll.removeEventListener('scroll', handleScroll)
      rendered.removeEventListener('click', handleClick)
      resizeObserver.disconnect()
    }
  }, [side, onScroll, onSelectChange, registerScrollElement])

  const seek = (ratio: number) => {
    const scroll = scrollRef.current
    if (!scroll) return
    const maxScroll = Math.max(scroll.scrollHeight - scroll.clientHeight, 0)
    scroll.scrollTo({ top: maxScroll * clamp(ratio), behavior: 'smooth' })
  }

  return (
    <section className="word-pane">
      <div className="word-pane-header">
        <div className="word-pane-title">
          <FileText size={15} />
          <strong title={title}>{title}</strong>
        </div>
        <span className="page-indicator">{t('pane.page', { current: metrics.currentPage, total: metrics.totalPages })}</span>
      </div>

      <div className="word-pane-frame">
        <div ref={scrollRef} className="word-scrollport">
          {rendering && (
            <div className="render-status">
              <LoaderCircle className="spin" size={20} />
              <span>{t('pane.rendering')}</span>
            </div>
          )}
          {renderError && <div className="render-error">{renderError}</div>}
          <div ref={renderRef} className="word-render-surface" />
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
