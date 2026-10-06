export type DocumentFormat = 'docx' | 'odt' | 'rtf' | 'txt' | 'md' | 'text' | 'plain'

export type BlockKind =
  | 'paragraph'
  | 'heading'
  | 'list-item'
  | 'table-cell'
  | 'header'
  | 'footer'
  | 'footnote'
  | 'endnote'
  | 'comment'

export interface DocumentBlock {
  id: string
  kind: BlockKind
  text: string
  styleName?: string
  level?: number
  sourceIndex: number
  table?: { index: number; row: number; cell: number }
  note?: {
    id?: string
    author?: string
    date?: string
  }
}

export interface ParsedDocument {
  name: string
  format: DocumentFormat
  size: number
  lastModified: number
  blocks: DocumentBlock[]
  rawText: string
}

export type ChangeType = 'unchanged' | 'added' | 'deleted' | 'replaced' | 'moved'

export interface DiffSegment {
  value: string
  changed: boolean
}

export interface DocumentChange {
  id: string
  type: ChangeType
  oldBlock?: DocumentBlock
  newBlock?: DocumentBlock
  oldSegments: DiffSegment[]
  newSegments: DiffSegment[]
  movedFrom?: number
  movedTo?: number
}

export interface CompareOptions {
  ignoreCase: boolean
  ignoreWhitespace: boolean
  granularity: 'word' | 'char'
}

export interface ComparisonStats {
  additions: number
  deletions: number
  replacements: number
  moved: number
  unchanged: number
  similarity: number
}

export interface ComparisonResult {
  changes: DocumentChange[]
  stats: ComparisonStats
}
