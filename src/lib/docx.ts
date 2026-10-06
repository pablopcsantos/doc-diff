import JSZip from 'jszip'
import type { BlockKind, DocumentBlock, ParsedDocument } from '../types'

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'

function elementChildrenByTag(parent: ParentNode, localName: string): Element[] {
  return Array.from(parent.childNodes).filter(
    (node): node is Element => node.nodeType === Node.ELEMENT_NODE && (node as Element).localName === localName,
  )
}

function descendantsByTag(parent: ParentNode, localName: string): Element[] {
  return Array.from((parent as Element | Document).getElementsByTagNameNS(W_NS, localName))
}

function attr(element: Element, name: string): string | undefined {
  return element.getAttributeNS(W_NS, name) ?? element.getAttribute(`w:${name}`) ?? undefined
}

function textOfParagraph(paragraph: Element): string {
  const pieces: string[] = []
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_ELEMENT)
  let node: Node | null = paragraph
  while (node) {
    const el = node as Element
    if (el.localName === 't') pieces.push(el.textContent ?? '')
    if (el.localName === 'tab') pieces.push('\t')
    if (el.localName === 'br' || el.localName === 'cr') pieces.push('\n')
    node = walker.nextNode()
  }
  return pieces.join('')
}

function paragraphMeta(paragraph: Element): { kind: BlockKind; styleName?: string; level?: number } {
  const pPr = elementChildrenByTag(paragraph, 'pPr')[0]
  if (!pPr) return { kind: 'paragraph' }

  const pStyle = elementChildrenByTag(pPr, 'pStyle')[0]
  const styleName = pStyle ? attr(pStyle, 'val') : undefined
  const numPr = elementChildrenByTag(pPr, 'numPr')[0]
  const ilvl = numPr ? elementChildrenByTag(numPr, 'ilvl')[0] : undefined
  const rawLevel = ilvl ? attr(ilvl, 'val') : undefined
  const level = rawLevel ? Number.parseInt(rawLevel, 10) : undefined

  if (styleName?.toLowerCase().includes('heading') || /^t.tulo/i.test(styleName ?? '')) {
    return { kind: 'heading', styleName, level }
  }
  if (numPr || styleName?.toLowerCase().includes('list')) {
    return { kind: 'list-item', styleName, level: level ?? 0 }
  }
  return { kind: 'paragraph', styleName }
}

function pushTextBlock(
  blocks: DocumentBlock[],
  text: string,
  kind: BlockKind,
  extra: Pick<DocumentBlock, 'styleName' | 'level' | 'table' | 'note'> = {},
) {
  if (!text.trim()) return
  blocks.push({
    id: `block-${blocks.length + 1}`,
    kind,
    text,
    sourceIndex: blocks.length,
    ...extra,
  })
}

function pushParagraph(
  blocks: DocumentBlock[],
  paragraph: Element,
  kindOverride?: BlockKind,
  table?: DocumentBlock['table'],
) {
  const text = textOfParagraph(paragraph)
  if (!text.trim()) return
  const meta = paragraphMeta(paragraph)
  pushTextBlock(blocks, text, kindOverride ?? meta.kind, {
    styleName: meta.styleName,
    level: meta.level,
    table,
  })
}

function extractBodyBlocks(xml: string): DocumentBlock[] {
  const parsed = new DOMParser().parseFromString(xml, 'application/xml')
  const parseError = parsed.querySelector('parsererror')
  if (parseError) throw new Error('Não foi possível interpretar word/document.xml.')
  const body = descendantsByTag(parsed, 'body')[0]
  if (!body) return []

  const blocks: DocumentBlock[] = []
  let tableIndex = 0

  for (const child of Array.from(body.children)) {
    if (child.localName === 'p') {
      pushParagraph(blocks, child)
      continue
    }
    if (child.localName !== 'tbl') continue

    tableIndex += 1
    const rows = elementChildrenByTag(child, 'tr')
    rows.forEach((row, rowIndex) => {
      const cells = elementChildrenByTag(row, 'tc')
      cells.forEach((cell, cellIndex) => {
        const paragraphs = descendantsByTag(cell, 'p')
        paragraphs.forEach((paragraph) => {
          pushParagraph(blocks, paragraph, 'table-cell', {
            index: tableIndex,
            row: rowIndex + 1,
            cell: cellIndex + 1,
          })
        })
      })
    })
  }
  return blocks
}

async function appendSectionBlocks(
  zip: JSZip,
  blocks: DocumentBlock[],
  pattern: RegExp,
  kind: 'header' | 'footer',
) {
  const names = Object.keys(zip.files).filter((name) => pattern.test(name)).sort()
  for (const name of names) {
    const xml = await zip.file(name)?.async('string')
    if (!xml) continue
    const parsed = new DOMParser().parseFromString(xml, 'application/xml')
    for (const paragraph of descendantsByTag(parsed, 'p')) {
      pushParagraph(blocks, paragraph, kind)
    }
  }
}

async function appendNotes(
  zip: JSZip,
  blocks: DocumentBlock[],
  path: string,
  itemName: 'footnote' | 'endnote',
) {
  const xml = await zip.file(path)?.async('string')
  if (!xml) return

  const parsed = new DOMParser().parseFromString(xml, 'application/xml')
  for (const item of descendantsByTag(parsed, itemName)) {
    const id = attr(item, 'id')
    if (id && Number.parseInt(id, 10) < 0) continue

    const text = descendantsByTag(item, 'p')
      .map(textOfParagraph)
      .filter((value) => value.trim())
      .join('\n')

    pushTextBlock(blocks, text, itemName, { note: { id } })
  }
}

async function appendComments(zip: JSZip, blocks: DocumentBlock[]) {
  const xml = await zip.file('word/comments.xml')?.async('string')
  if (!xml) return

  const parsed = new DOMParser().parseFromString(xml, 'application/xml')
  for (const comment of descendantsByTag(parsed, 'comment')) {
    const text = descendantsByTag(comment, 'p')
      .map(textOfParagraph)
      .filter((value) => value.trim())
      .join('\n')

    pushTextBlock(blocks, text, 'comment', {
      note: {
        id: attr(comment, 'id'),
        author: attr(comment, 'author'),
        date: attr(comment, 'date'),
      },
    })
  }
}

export async function parseDocx(file: File): Promise<ParsedDocument> {
  if (!file.name.toLowerCase().endsWith('.docx')) {
    throw new Error('Selecione um arquivo .docx válido.')
  }

  const buffer = await file.arrayBuffer()
  const zip = await JSZip.loadAsync(buffer)
  const documentXml = await zip.file('word/document.xml')?.async('string')
  if (!documentXml) throw new Error('O arquivo não contém word/document.xml e pode estar corrompido.')

  const blocks = extractBodyBlocks(documentXml)
  await appendSectionBlocks(zip, blocks, /^word\/header\d+\.xml$/, 'header')
  await appendSectionBlocks(zip, blocks, /^word\/footer\d+\.xml$/, 'footer')
  await appendNotes(zip, blocks, 'word/footnotes.xml', 'footnote')
  await appendNotes(zip, blocks, 'word/endnotes.xml', 'endnote')
  await appendComments(zip, blocks)

  return {
    name: file.name,
    format: 'docx',
    size: file.size,
    lastModified: file.lastModified,
    blocks,
    rawText: blocks.map((block) => block.text).join('\n'),
  }
}
