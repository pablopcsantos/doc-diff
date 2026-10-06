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
  const styleName = pStyle?.getAttributeNS(W_NS, 'val') ?? pStyle?.getAttribute('w:val') ?? undefined
  const numPr = elementChildrenByTag(pPr, 'numPr')[0]
  const ilvl = numPr ? elementChildrenByTag(numPr, 'ilvl')[0] : undefined
  const rawLevel = ilvl?.getAttributeNS(W_NS, 'val') ?? ilvl?.getAttribute('w:val')
  const level = rawLevel ? Number.parseInt(rawLevel, 10) : undefined

  if (styleName?.toLowerCase().includes('heading') || /^t.tulo/i.test(styleName ?? '')) {
    return { kind: 'heading', styleName, level }
  }
  if (numPr || styleName?.toLowerCase().includes('list')) {
    return { kind: 'list-item', styleName, level: level ?? 0 }
  }
  return { kind: 'paragraph', styleName }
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
  blocks.push({
    id: `block-${blocks.length + 1}`,
    kind: kindOverride ?? meta.kind,
    text,
    styleName: meta.styleName,
    level: meta.level,
    sourceIndex: blocks.length,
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

async function appendSectionBlocks(zip: JSZip, blocks: DocumentBlock[], pattern: RegExp, kind: 'header' | 'footer') {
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

  return {
    name: file.name,
    size: file.size,
    lastModified: file.lastModified,
    blocks,
    rawText: blocks.map((block) => block.text).join('\n'),
  }
}
