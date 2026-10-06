// @vitest-environment jsdom

import { describe, expect, it } from 'vitest'
import { formatFromName, parsePlainText, rtfToText } from './document'

describe('formatFromName', () => {
  it('detects every supported extension case-insensitively', () => {
    expect(formatFromName('document.DOCX')).toBe('docx')
    expect(formatFromName('document.odt')).toBe('odt')
    expect(formatFromName('document.rtf')).toBe('rtf')
    expect(formatFromName('document.txt')).toBe('txt')
    expect(formatFromName('document.md')).toBe('md')
    expect(formatFromName('document.markdown')).toBe('md')
  })

  it('rejects unsupported extensions', () => {
    expect(formatFromName('document.pdf')).toBeUndefined()
  })
})

describe('parsePlainText', () => {
  it('keeps line order and blank lines as comparable blocks', () => {
    const parsed = parsePlainText('alpha\n\nbeta', 'sample', 'plain')
    expect(parsed.format).toBe('plain')
    expect(parsed.blocks.map((block) => block.text)).toEqual(['alpha', '', 'beta'])
    expect(parsed.blocks.map((block) => block.sourceIndex)).toEqual([0, 1, 2])
  })

  it('normalizes Windows line endings', () => {
    const parsed = parsePlainText('a\r\nb\r\nc')
    expect(parsed.rawText).toBe('a\nb\nc')
  })
})

describe('rtfToText', () => {
  it('extracts paragraphs, tabs and common escaped characters', () => {
    const source = String.raw`{\rtf1\ansi First\par Second\tab item\par Ol\'e1 mundo}`
    expect(rtfToText(source)).toBe('First\nSecond\titem\nOlá mundo')
  })

  it('decodes unicode escapes and skips their fallback character', () => {
    const source = String.raw`{\rtf1\ansi Unicode: \u225? \u241?}`
    expect(rtfToText(source)).toContain('á')
    expect(rtfToText(source)).toContain('ñ')
    expect(rtfToText(source)).not.toContain('?')
  })

  it('ignores metadata destinations', () => {
    const source = String.raw`{\rtf1{\fonttbl{\f0 Arial;}}Visible text}`
    expect(rtfToText(source)).toBe('Visible text')
  })
})
