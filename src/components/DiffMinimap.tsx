import type { MouseEvent } from 'react'
import type { RenderedChangeMarker } from '../lib/renderedDiff'

interface Props {
  markers: RenderedChangeMarker[]
  activeId?: string
  scrollRatio: number
  viewportRatio: number
  onSelect: (id: string) => void
  onSeek: (ratio: number) => void
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value))
}

export function DiffMinimap({
  markers,
  activeId,
  scrollRatio,
  viewportRatio,
  onSelect,
  onSeek,
}: Props) {
  const handleTrackClick = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('.diff-minimap-marker')) return
    const rect = event.currentTarget.getBoundingClientRect()
    onSeek(clamp((event.clientY - rect.top) / Math.max(rect.height, 1)))
  }

  const viewportTop = scrollRatio * Math.max(0, 1 - viewportRatio)

  return (
    <div
      className="diff-minimap"
      title="Mapa das diferenças — clique para navegar"
      onClick={handleTrackClick}
    >
      <div
        className="diff-minimap-viewport"
        style={{
          top: `${viewportTop * 100}%`,
          height: `${Math.max(4, viewportRatio * 100)}%`,
        }}
      />
      {markers.map((marker) => (
        <button
          key={marker.id}
          type="button"
          aria-label="Ir para esta diferença"
          className={`diff-minimap-marker marker-${marker.type} ${marker.id === activeId ? 'is-active' : ''}`}
          style={{ top: `${marker.position * 100}%` }}
          onClick={(event) => {
            event.stopPropagation()
            onSelect(marker.id)
          }}
        />
      ))}
    </div>
  )
}
