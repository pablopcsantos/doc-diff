import JSZip from 'jszip'
import { parseDocx } from './docx'
import type { BlockKind, DocumentBlock, DocumentFormat, ParsedDocument } from '../types'

export const supportedFileGroups = {
  documents: ['.docx', '.odt', '.rtf', '.txt', '.md', '.markdown'],
  source: [
    '.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.cs', '.go', '.rs', '.rb', '.php',
    '.swift', '.kt', '.kts', '.sh', '.bash', '.zsh', '.ps1', '.sql', '.c', '.h', '.cpp',
    '.hpp', '.cc', '.css', '.scss', '.sass', '.less', '.html', '.htm', '.vue', '.svelte',
  ],
  data: [
    '.json', '.xml', '.yaml', '.yml', '.toml', '.env', '.ini', '.cfg', '.conf',
    '.properties', '.csv', '.tsv',
  ],
  logs: ['.log', '.out', '.err'],
} as const

export const supportedExtensions = Object.values(supportedFileGroups).flat()
const supportedExtensionSet = new Set<string>(supportedExtensions)

export const supportedAccept = [
  ...supportedExtensions,
  'text/*',
  'application/json',
  'application/xml',
  'application/javascript',
  'application/sql',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.oasis.opendocument.text',
  'application/rtf',
  'text/rtf',
].join(',')

function extensionOf(name: string) {
  const lower = name.toLowerCase()
  if (lower === '.env') return '.env'
  const dot = lower.lastIndexOf('.')
  return dot >= 0 ? lower.slice(dot) : ''
}

export function formatFromName(name: string): DocumentFormat | undefined {
  const lower = name.toLowerCase()
  if (lower.endsWith('.docx')) return 'docx'
  if (lower.endsWith('.odt')) return 'odt'
  if (lower.endsWith('.rtf')) return 'rtf'
  if (lower.endsWith('.txt')) return 'txt'
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) return 'md'
  if (supportedExtensionSet.has(extensionOf(lower))) return 'text'
  return undefined
}

function formatFromFile(file: File): DocumentFormat | undefined {
  return formatFromName(file.name) ?? (file.type.startsWith('text/') ? 'text' : undefined)
}

export function isSupportedFile(file: File) {
  return Boolean(formatFromFile(file))
}

function lineBlocks(text: string, kind: BlockKind = 'paragraph'): DocumentBlock[] {
  const normalized = text.replace(/\r\n?/g, '\n')
  return normalized.split('\n').map((line, sourceIndex) => ({
    id: `text-${sourceIndex}`,
    kind,
    text: line,
    sourceIndex,
  }))
}

export function parsePlainText(
  text: string,
  name = 'Plain text',
  format: DocumentFormat = 'plain',
): ParsedDocument {
  return {
    name,
    format,
    size: new TextEncoder().encode(text).byteLength,
    lastModified: Date.now(),
    blocks: lineBlocks(text),
    rawText: text.replace(/\r\n?/g, '\n'),
  }
}

function attributeByLocalName(element: Element, name: string) {
  return Array.from(element.attributes).find((attribute) => attribute.localName === name)?.value
}

function hasAncestor(element: Element, localName: string) {
  let current: Element | null = element.parentElement
  while (current) {
    if (current.localName === localName) return true
    current = current.parentElement
  }
  return false
}

function odtText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue ?? ''
  if (!(node instanceof Element)) return Array.from(node.childNodes).map(odtText).join('')

  if (node.localName === 's') {
    const count = Number(attributeByLocalName(node, 'c') ?? '1')
    return ' '.repeat(Number.isFinite(count) && count > 0 ? count : 1)
  }
  if (node.localName === 'tab') return '\t'
  if (node.localName === 'line-break') return '\n'

  return Array.from(node.childNodes).map(odtText).join('')
}

async function parseOdt(file: File): Promise<ParsedDocument> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer())
  const content = await zip.file('content.xml')?.async('text')
  if (!content) throw new Error('ODT content.xml not found.')

  const xml = new DOMParser().parseFromString(content, 'application/xml')
  if (xml.querySelector('parsererror')) throw new Error('Invalid ODT document.')

  const blocks: DocumentBlock[] = []
  let sourceIndex = 0

  const candidates = Array.from(xml.getElementsByTagName('*')).filter(
    (element) => element.localName === 'p' || element.localName === 'h',
  )

  for (const element of candidates) {
    const text = odtText(element).replace(/\u00a0/g, ' ')
    let kind: BlockKind = 'paragraph'
    if (hasAncestor(element, 'table-cell')) kind = 'table-cell'
    else if (element.localName === 'h') kind = 'heading'
    else if (hasAncestor(element, 'list-item')) kind = 'list-item'

    const level = element.localName === 'h'
      ? Number(attributeByLocalName(element, 'outline-level') ?? '1')
      : undefined

    blocks.push({
      id: `odt-${sourceIndex}`,
      kind,
      text,
      level: Number.isFinite(level) ? level : undefined,
      sourceIndex,
    })
    sourceIndex += 1
  }

  const rawText = blocks.map((block) => block.text).join('\n')
  return {
    name: file.name,
    format: 'odt',
    size: file.size,
    lastModified: file.lastModified,
    blocks,
    rawText,
  }
}

const rtfDestinations = new Set([
  'fonttbl',
  'colortbl',
  'stylesheet',
  'info',
  'generator',
  'pict',
  'object',
  'listtable',
  'listoverridetable',
  'revtbl',
  'xmlnstbl',
  'datastore',
  'themedata',
  'colorschememapping',
])

function decodeByte(hex: string) {
  const byte = Number.parseInt(hex, 16)
  if (!Number.isFinite(byte)) return ''
  try {
    return new TextDecoder('windows-1252').decode(Uint8Array.from([byte]))
  } catch {
    return String.fromCharCode(byte)
  }
}

export function rtfToText(rtf: string) {
  type State = { skip: boolean; uc: number }
  const stack: State[] = []
  let state: State = { skip: false, uc: 1 }
  let output = ''
  let skipFallback = 0

  for (let i = 0; i < rtf.length; i += 1) {
    const char = rtf[i]

    if (char === '{') {
      stack.push({ ...state })
      continue
    }
    if (char === '}') {
      state = stack.pop() ?? { skip: false, uc: 1 }
      continue
    }

    if (char !== '\\') {
      if (skipFallback > 0) {
        skipFallback -= 1
        continue
      }
      if (!state.skip) output += char
      continue
    }

    const next = rtf[i + 1]
    if (next === '\\' || next === '{' || next === '}') {
      if (!state.skip) output += next
      i += 1
      continue
    }
    if (next === "'") {
      if (!state.skip) output += decodeByte(rtf.slice(i + 2, i + 4))
      i += 3
      continue
    }
    if (next === '*') {
      state = { ...state, skip: true }
      i += 1
      continue
    }
    if (next === '~') {
      if (!state.skip) output += '\u00a0'
      i += 1
      continue
    }
    if (next === '-') {
      i += 1
      continue
    }
    if (next === '_') {
      if (!state.skip) output += '-'
      i += 1
      continue
    }

    const wordMatch = rtf.slice(i + 1).match(/^([A-Za-z]+)(-?\d+)? ?/)
    if (!wordMatch) {
      i += 1
      continue
    }

    const [, wordRaw, parameterRaw] = wordMatch
    const word = wordRaw.toLowerCase()
    const parameter = parameterRaw === undefined ? undefined : Number(parameterRaw)
    i += wordMatch[0].length

    if (rtfDestinations.has(word)) {
      state = { ...state, skip: true }
      continue
    }
    if (state.skip) continue

    if (word === 'par' || word === 'line') output += '\n'
    else if (word === 'tab') output += '\t'
    else if (word === 'emdash') output += '—'
    else if (word === 'endash') output += '–'
    else if (word === 'bullet') output += '•'
    else if (word === 'lquote' || word === 'rquote') output += "'"
    else if (word === 'ldblquote' || word === 'rdblquote') output += '"'
    else if (word === 'uc' && parameter !== undefined) state = { ...state, uc: Math.max(0, parameter) }
    else if (word === 'u' && parameter !== undefined) {
      const codePoint = parameter < 0 ? parameter + 65536 : parameter
      output += String.fromCodePoint(codePoint)
      skipFallback = state.uc
    }
  }

  return output
    .replace(/\u0000/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

async function parseRtf(file: File): Promise<ParsedDocument> {
  const source = await file.text()
  const text = rtfToText(source)
  return {
    name: file.name,
    format: 'rtf',
    size: file.size,
    lastModified: file.lastModified,
    blocks: lineBlocks(text),
    rawText: text,
  }
}

function assertTextContent(text: string) {
  if (text.includes('\u0000')) {
    throw new Error('The selected file appears to contain binary data.')
  }
}

async function parseSimpleText(
  file: File,
  format: 'txt' | 'md' | 'text',
): Promise<ParsedDocument> {
  const text = await file.text()
  assertTextContent(text)
  return {
    name: file.name,
    format,
    size: file.size,
    lastModified: file.lastModified,
    blocks: lineBlocks(text),
    rawText: text.replace(/\r\n?/g, '\n'),
  }
}

export async function parseDocument(file: File): Promise<ParsedDocument> {
  const format = formatFromFile(file)
  if (!format) throw new Error('Unsupported file format.')

  if (format === 'docx') return parseDocx(file)
  if (format === 'odt') return parseOdt(file)
  if (format === 'rtf') return parseRtf(file)
  if (format === 'txt' || format === 'md' || format === 'text') return parseSimpleText(file, format)
  throw new Error('Unsupported file format.')
}

export function textAsFile(text: string, name: string) {
  return new File([text], name, { type: 'text/plain', lastModified: Date.now() })
}
