import { describe, expect, it } from 'vitest'
import { compareBlocks } from './diff'
import type { DocumentBlock } from '../types'

const block = (
  text: string,
  sourceIndex: number,
  kind: DocumentBlock['kind'] = 'paragraph',
): DocumentBlock => ({
  id: `b-${sourceIndex}-${kind}`,
  kind,
  text,
  sourceIndex,
})

const options = { ignoreCase: false, ignoreWhitespace: true, granularity: 'word' as const }

describe('compareBlocks', () => {
  it('detects unchanged and replaced paragraphs', () => {
    const result = compareBlocks(
      [block('Título', 0), block('Texto antigo aqui.', 1)],
      [block('Título', 0), block('Texto novo aqui.', 1)],
      options,
    )
    expect(result.changes.map((c) => c.type)).toEqual(['unchanged', 'replaced'])
    expect(result.stats.replacements).toBe(1)
  })

  it('can ignore case and whitespace', () => {
    const result = compareBlocks(
      [block('Olá   Mundo', 0)],
      [block('olá mundo', 0)],
      { ...options, ignoreCase: true },
    )
    expect(result.changes[0].type).toBe('unchanged')
  })

  it('detects a moved exact block', () => {
    const result = compareBlocks(
      [block('A', 0), block('B', 1), block('C', 2)],
      [block('B', 0), block('A', 1), block('C', 2)],
      options,
    )
    expect(result.changes.some((change) => change.type === 'moved')).toBe(true)
  })

  it('keeps repeated paragraphs stable when only one occurrence changes', () => {
    const result = compareBlocks(
      [
        block('Introdução', 0),
        block('Texto repetido', 1),
        block('Texto repetido', 2),
        block('Conclusão', 3),
      ],
      [
        block('Introdução', 0),
        block('Texto repetido', 1),
        block('Texto alterado', 2),
        block('Conclusão', 3),
      ],
      options,
    )

    expect(result.changes.map((change) => change.type)).toEqual([
      'unchanged',
      'unchanged',
      'replaced',
      'unchanged',
    ])
    expect(result.changes[2].oldBlock?.sourceIndex).toBe(2)
    expect(result.changes[2].newBlock?.sourceIndex).toBe(2)
  })

  it('compares comments as structured document blocks', () => {
    const oldComment = {
      ...block('Revisar este trecho', 4, 'comment'),
      note: { id: '1', author: 'Ana' },
    }
    const newComment = {
      ...block('Trecho revisado', 4, 'comment'),
      note: { id: '1', author: 'Ana' },
    }

    const result = compareBlocks([oldComment], [newComment], options)
    expect(result.changes).toHaveLength(1)
    expect(result.changes[0].type).toBe('replaced')
    expect(result.changes[0].oldBlock?.kind).toBe('comment')
    expect(result.changes[0].newBlock?.note?.author).toBe('Ana')
  })

  it('compares footnotes and endnotes without mixing them with body blocks', () => {
    const oldBlocks = [
      block('Corpo', 0),
      block('Nota antiga', 1, 'footnote'),
      block('Referência final', 2, 'endnote'),
    ]
    const newBlocks = [
      block('Corpo', 0),
      block('Nota atualizada', 1, 'footnote'),
      block('Referência final', 2, 'endnote'),
    ]

    const result = compareBlocks(oldBlocks, newBlocks, options)
    expect(result.changes.map((change) => change.type)).toEqual(['unchanged', 'replaced', 'unchanged'])
    expect(result.changes[1].oldBlock?.kind).toBe('footnote')
  })
})
