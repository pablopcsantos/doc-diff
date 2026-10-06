// @vitest-environment jsdom

import { describe, expect, it } from 'vitest'
import { annotateRenderedDocument, collectRenderedMarkers } from './renderedDiff'
import type { DocumentBlock, DocumentChange } from '../types'

function block(text: string, sourceIndex: number, kind: DocumentBlock['kind'] = 'paragraph'): DocumentBlock {
  return {
    id: `b-${sourceIndex}-${kind}`,
    text,
    sourceIndex,
    kind,
  }
}

function unchanged(id: string, item: DocumentBlock): DocumentChange {
  return {
    id,
    type: 'unchanged',
    oldBlock: item,
    newBlock: item,
    oldSegments: [{ value: item.text, changed: false }],
    newSegments: [{ value: item.text, changed: false }],
  }
}

describe('annotateRenderedDocument', () => {
  it('associa corretamente a segunda ocorrência de um parágrafo repetido', () => {
    const container = document.createElement('div')
    container.innerHTML = `
      <section class="docx-old">
        <p>Repetido</p>
        <p>Repetido</p>
        <p>Final</p>
      </section>
    `

    const first = block('Repetido', 0)
    const secondOld = block('Repetido', 1)
    const secondNew = block('Alterado', 1)
    const last = block('Final', 2)

    const changes: DocumentChange[] = [
      unchanged('c1', first),
      {
        id: 'c2',
        type: 'replaced',
        oldBlock: secondOld,
        newBlock: secondNew,
        oldSegments: [{ value: 'Repetido', changed: true }],
        newSegments: [{ value: 'Alterado', changed: true }],
      },
      unchanged('c3', last),
    ]

    annotateRenderedDocument(container, changes, 'old', 'docx-old')

    const paragraphs = container.querySelectorAll('p')
    expect(paragraphs[0].dataset.docDiffChangeId).toBeUndefined()
    expect(paragraphs[1].dataset.docDiffChangeId).toBe('c2')
    expect(paragraphs[1].classList.contains('dd-replaced-old')).toBe(true)
  })

  it('mantém a associação pela sourceIndex quando o diff contém movimento', () => {
    const container = document.createElement('div')
    container.innerHTML = `
      <section class="docx-new">
        <p>B</p>
        <p>A</p>
        <p>C</p>
      </section>
    `

    const changes: DocumentChange[] = [
      {
        id: 'move-a',
        type: 'moved',
        oldBlock: block('A', 0),
        newBlock: block('A', 1),
        oldSegments: [{ value: 'A', changed: false }],
        newSegments: [{ value: 'A', changed: false }],
      },
      unchanged('same-b', block('B', 0)),
      unchanged('same-c', block('C', 2)),
    ]

    annotateRenderedDocument(container, changes, 'new', 'docx-new')

    const paragraphs = container.querySelectorAll('p')
    expect(paragraphs[1].dataset.docDiffChangeId).toBe('move-a')
    expect(paragraphs[1].classList.contains('dd-moved')).toBe(true)
  })

  it('não associa comentários e notas à ocorrência textual do corpo', () => {
    const container = document.createElement('div')
    container.innerHTML = `
      <section class="docx-old">
        <p>Observação</p>
      </section>
    `

    const changes: DocumentChange[] = [{
      id: 'comment-1',
      type: 'deleted',
      oldBlock: block('Observação', 3, 'comment'),
      oldSegments: [{ value: 'Observação', changed: false }],
      newSegments: [],
    }]

    annotateRenderedDocument(container, changes, 'old', 'docx-old')
    expect(container.querySelector('p')?.dataset.docDiffChangeId).toBeUndefined()
  })
})

describe('collectRenderedMarkers', () => {
  it('gera posição normalizada para o mini-mapa', () => {
    const scroll = document.createElement('div')
    const render = document.createElement('div')
    const change = document.createElement('p')
    change.dataset.docDiffChangeId = 'c1'
    change.dataset.docDiffType = 'added'
    render.append(change)

    Object.defineProperty(scroll, 'scrollHeight', { value: 1000 })
    Object.defineProperty(scroll, 'scrollTop', { value: 0, writable: true })
    scroll.getBoundingClientRect = () => ({ top: 0, left: 0, right: 500, bottom: 500, width: 500, height: 500, x: 0, y: 0, toJSON: () => ({}) })
    change.getBoundingClientRect = () => ({ top: 500, left: 0, right: 100, bottom: 520, width: 100, height: 20, x: 0, y: 500, toJSON: () => ({}) })

    const markers = collectRenderedMarkers(scroll, render)
    expect(markers).toHaveLength(1)
    expect(markers[0]).toEqual({ id: 'c1', type: 'added', position: 0.5 })
  })
})
