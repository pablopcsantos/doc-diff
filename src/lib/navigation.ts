export function proportionalScrollTop(
  sourceScrollTop: number,
  sourceScrollHeight: number,
  sourceClientHeight: number,
  targetScrollHeight: number,
  targetClientHeight: number,
) {
  const sourceMax = Math.max(sourceScrollHeight - sourceClientHeight, 0)
  const targetMax = Math.max(targetScrollHeight - targetClientHeight, 0)
  const ratio = sourceMax > 0 ? sourceScrollTop / sourceMax : 0
  return Math.max(0, Math.min(targetMax, ratio * targetMax))
}

export function centeredScrollTop(
  currentScrollTop: number,
  paneTop: number,
  paneHeight: number,
  targetTop: number,
  targetHeight: number,
) {
  return Math.max(
    0,
    currentScrollTop + targetTop - paneTop - paneHeight / 2 + targetHeight / 2,
  )
}

export function syncScrollPosition(source: HTMLElement, target: HTMLElement) {
  target.scrollTop = proportionalScrollTop(
    source.scrollTop,
    source.scrollHeight,
    source.clientHeight,
    target.scrollHeight,
    target.clientHeight,
  )
}

export function scrollChangeIntoView(
  pane: HTMLElement,
  id: string,
  behavior: ScrollBehavior = 'smooth',
) {
  const target = pane.querySelector<HTMLElement>(`[data-doc-diff-change-id="${id}"]`)
  if (!target) return false

  const paneRect = pane.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()
  pane.scrollTo({
    top: centeredScrollTop(
      pane.scrollTop,
      paneRect.top,
      pane.clientHeight,
      targetRect.top,
      targetRect.height,
    ),
    behavior,
  })
  return true
}
