// @vitest-environment jsdom

import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { formatFromName, parseDocument, parsePlainText, rtfToText } from './document'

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


describe('ODT parsing', () => {
  it('extracts headings, paragraphs, lists and table text from content.xml', async () => {
    const zip = new JSZip()
    zip.file('content.xml', `<?xml version="1.0" encoding="UTF-8"?>
      <office:document-content
        xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"
        xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"
        xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0">
        <office:body><office:text>
          <text:h text:outline-level="1">Heading</text:h>
          <text:p>Paragraph <text:s text:c="2"/>with spaces</text:p>
          <text:list><text:list-item><text:p>List item</text:p></text:list-item></text:list>
          <table:table><table:table-row><table:table-cell><text:p>Cell</text:p></table:table-cell></table:table-row></table:table>
        </office:text></office:body>
      </office:document-content>`)
    const bytes = await zip.generateAsync({ type: 'uint8array' })
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
    const file = {
      name: 'sample.odt',
      size: bytes.byteLength,
      lastModified: 1,
      arrayBuffer: async () => buffer,
    } as File

    const parsed = await parseDocument(file)
    expect(parsed.format).toBe('odt')
    expect(parsed.blocks.map((block) => [block.kind, block.text])).toEqual([
      ['heading', 'Heading'],
      ['paragraph', 'Paragraph   with spaces'],
      ['list-item', 'List item'],
      ['table-cell', 'Cell'],
    ])
  })
})
