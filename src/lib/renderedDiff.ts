import type { DiffSegment, DocumentBlock, DocumentChange } from '../types'

export type RenderSide = 'old' | 'new'

function normalizeText(value: string): string {
  return value
    .replace(/\u00a0/g, ' ')
    .replace(/\u200b/g, '')
    .replace(/\r/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function blockForSide(change: DocumentChange, side: RenderSide) {
  return side === 'old' ? change.oldBlock : change.newBlock
}

function segmentsForSide(change: DocumentChange, side: RenderSide) {
  return side === 'old' ? change.oldSegments : change.newSegments
}

function classForChange(change: DocumentChange, side: RenderSide): string {
  if (change.type === 'added') return 'dd-added'
  if (change.type === 'deleted') return 'dd-deleted'
  if (change.type === 'moved') return 'dd-moved'
  if (change.type === 'replaced') return side === 'old' ? 'dd-replaced-old' : 'dd-replaced-new'
  return ''
}

function changedRanges(segments: DiffSegment[]) {
  const ranges: Array<{ start: number; end: number }> = []
  let cursor = 0
  segments.forEach((segment) => {
    const start = cursor
    cursor += segment.value.length
    if (segment.changed && cursor > start) ranges.push({ start, end: cursor })
  })
  return ranges
}

function collectTextNodes(element: HTMLElement): Text[] {
  const nodes: Text[] = []
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  let node = walker.nextNode()
  while (node) {
    if (node.nodeType === Node.TEXT_NODE && node.nodeValue) nodes.push(node as Text)
    node = walker.nextNode()
  }
  return nodes
}

function highlightChangedText(
  element: HTMLElement,
  block: DocumentBlock,
  segments: DiffSegment[],
  side: RenderSide,
) {
  if (!segments.some((segment) => segment.changed)) return

  const rendered = (element.textContent ?? '').replace(/\u00a0/g, ' ').replace(/\r/g, '')
  const source = block.text.replace(/\u00a0/g, ' ').replace(/\r/g, '')
  if (rendered !== source) return

  const ranges = changedRanges(segments)
  if (!ranges.length) return

  const nodes = collectTextNodes(element)
  let globalStart = 0

  nodes.forEach((textNode) => {
    const value = textNode.nodeValue ?? ''
    const globalEnd = globalStart + value.length
    const localRanges = ranges
      .map((range) => ({
        start: Math.max(range.start, globalStart) - globalStart,
        end: Math.min(range.end, globalEnd) - globalStart,
      }))
      .filter((range) => range.start < range.end)

    if (!localRanges.length) {
      globalStart = globalEnd
      return
    }

    const fragment = document.createDocumentFragment()
    let localCursor = 0
    localRanges.forEach((range) => {
      if (range.start > localCursor) {
        fragment.append(document.createTextNode(value.slice(localCursor, range.start)))
      }
      const mark = document.createElement('mark')
      mark.className = `dd-inline-change ${side === 'old' ? 'dd-inline-removed' : 'dd-inline-added'}`
      mark.textContent = value.slice(range.start, range.end)
      fragment.append(mark)
      localCursor = range.end
    })
    if (localCursor < value.length) fragment.append(document.createTextNode(value.slice(localCursor)))
    textNode.replaceWith(fragment)
    globalStart = globalEnd
  })
}

function annotateElement(
  element: HTMLElement,
  change: DocumentChange,
  side: RenderSide,
  block: DocumentBlock,
) {
  const className = classForChange(change, side)
  if (!className) return

  element.classList.add('dd-change-block', className)
  element.dataset.docDiffChangeId = change.id
  element.dataset.docDiffType = change.type
  element.title = change.type === 'moved' ? 'Trecho movido — clique para selecionar' : 'Diferença — clique para selecionar'

  if (change.type === 'replaced') {
    highlightChangedText(element, block, segmentsForSide(change, side), side)
  }
}

function bodyParagraphs(container: HTMLElement, pageClassName: string): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(`section.${pageClassName} p`)).filter(
    (element) => !element.closest('header, footer, [class*="-header"], [class*="-footer"]'),
  )
}

function repeatedSectionParagraphs(
  container: HTMLElement,
  pageClassName: string,
  kind: 'header' | 'footer',
): HTMLElement[] {
  const selector = kind === 'header'
    ? `section.${pageClassName} header p, section.${pageClassName} [class*="-header"] p`
    : `section.${pageClassName} footer p, section.${pageClassName} [class*="-footer"] p`

  return Array.from(container.querySelectorAll<HTMLElement>(selector))
}

function findSequentialMatch(
  candidates: HTMLElement[],
  target: string,
  used: Set<HTMLElement>,
  cursor: { value: number },
): HTMLElement | undefined {
  for (let index = cursor.value; index < candidates.length; index += 1) {
    const candidate = candidates[index]
    if (!used.has(candidate) && normalizeText(candidate.textContent ?? '') === target) {
      cursor.value = index + 1
      used.add(candidate)
      return candidate
    }
  }

  for (let index = 0; index < cursor.value; index += 1) {
    const candidate = candidates[index]
    if (!used.has(candidate) && normalizeText(candidate.textContent ?? '') === target) {
      used.add(candidate)
      return candidate
    }
  }
  return undefined
}

export function annotateRenderedDocument(
  container: HTMLElement,
  changes: DocumentChange[],
  side: RenderSide,
  pageClassName: string,
) {
  const bodyCandidates = bodyParagraphs(container, pageClassName)
  const usedBody = new Set<HTMLElement>()
  const cursor = { value: 0 }

  changes.forEach((change) => {
    const block = blockForSide(change, side)
    if (!block || change.type === 'unchanged' || block.kind === 'header' || block.kind === 'footer') return
    const target = normalizeText(block.text)
    if (!target) return
    const element = findSequentialMatch(bodyCandidates, target, usedBody, cursor)
    if (element) annotateElement(element, change, side, block)
  })

  ;(['header', 'footer'] as const).forEach((kind) => {
    const candidates = repeatedSectionParagraphs(container, pageClassName, kind)
    changes.forEach((change) => {
      const block = blockForSide(change, side)
      if (!block || block.kind !== kind || change.type === 'unchanged') return
      const target = normalizeText(block.text)
      candidates
        .filter((element) => normalizeText(element.textContent ?? '') === target)
        .forEach((element) => annotateElement(element, change, side, block))
    })
  })
}

export interface RenderedChangeMarker {
  id: string
  type: DocumentChange['type']
  position: number
}

export function collectRenderedMarkers(
  scrollContainer: HTMLElement,
  renderContainer: HTMLElement,
): RenderedChangeMarker[] {
  const scrollRect = scrollContainer.getBoundingClientRect()
  const maxHeight = Math.max(scrollContainer.scrollHeight, 1)
  const seen = new Set<string>()
  const markers: RenderedChangeMarker[] = []

  Array.from(renderContainer.querySelectorAll<HTMLElement>('[data-doc-diff-change-id]')).forEach((element) => {
    const id = element.dataset.docDiffChangeId
    const type = element.dataset.docDiffType as DocumentChange['type'] | undefined
    if (!id || !type || seen.has(id)) return
    const rect = element.getBoundingClientRect()
    const top = scrollContainer.scrollTop + rect.top - scrollRect.top
    markers.push({
      id,
      type,
      position: Math.max(0, Math.min(1, top / maxHeight)),
    })
    seen.add(id)
  })

  return markers.sort((a, b) => a.position - b.position)
}
