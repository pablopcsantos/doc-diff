import { describe, expect, it } from 'vitest'
import { compareBlocks } from './diff'
import type { DocumentBlock } from '../types'

const block = (text: string, sourceIndex: number): DocumentBlock => ({
  id: `b-${sourceIndex}`,
  kind: 'paragraph',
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
})
