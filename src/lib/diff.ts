import type {
  CompareOptions,
  ComparisonResult,
  DiffSegment,
  DocumentBlock,
  DocumentChange,
} from '../types'

function normalize(text: string, options: CompareOptions): string {
  let value = options.ignoreWhitespace ? text.replace(/\s+/g, ' ').trim() : text
  if (options.ignoreCase) value = value.toLocaleLowerCase('pt-BR')
  return value
}

function unchangedSegments(text?: string): DiffSegment[] {
  return text ? [{ value: text, changed: false }] : []
}

function tokenize(text: string, granularity: CompareOptions['granularity']): string[] {
  if (granularity === 'char') return Array.from(text)
  return text.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? []
}

function pushSegment(target: DiffSegment[], value: string, changed: boolean) {
  if (!value) return
  const previous = target[target.length - 1]
  if (previous && previous.changed === changed) previous.value += value
  else target.push({ value, changed })
}

function changedSegments(oldText: string, newText: string, granularity: CompareOptions['granularity']) {
  const oldTokens = tokenize(oldText, granularity)
  const newTokens = tokenize(newText, granularity)
  if (oldTokens.length * newTokens.length > 1_500_000) {
    return {
      oldSegments: [{ value: oldText, changed: true }],
      newSegments: [{ value: newText, changed: true }],
    }
  }

  const dp = Array.from({ length: oldTokens.length + 1 }, () => new Uint32Array(newTokens.length + 1))
  for (let i = oldTokens.length - 1; i >= 0; i -= 1) {
    for (let j = newTokens.length - 1; j >= 0; j -= 1) {
      dp[i][j] = oldTokens[i] === newTokens[j]
        ? dp[i + 1][j + 1] + 1
        : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }

  const oldSegments: DiffSegment[] = []
  const newSegments: DiffSegment[] = []
  let i = 0
  let j = 0
  while (i < oldTokens.length || j < newTokens.length) {
    if (i < oldTokens.length && j < newTokens.length && oldTokens[i] === newTokens[j]) {
      pushSegment(oldSegments, oldTokens[i], false)
      pushSegment(newSegments, newTokens[j], false)
      i += 1
      j += 1
    } else if (j < newTokens.length && (i >= oldTokens.length || dp[i][j + 1] >= dp[i + 1][j])) {
      pushSegment(newSegments, newTokens[j], true)
      j += 1
    } else if (i < oldTokens.length) {
      pushSegment(oldSegments, oldTokens[i], true)
      i += 1
    }
  }
  return { oldSegments, newSegments }
}

function exactLcsPairs(a: DocumentBlock[], b: DocumentBlock[], options: CompareOptions): Array<[number, number]> {
  const n = a.length
  const m = b.length
  if (n * m > 4_000_000) return []
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      if (normalize(a[i].text, options) === normalize(b[j].text, options)) dp[i][j] = dp[i + 1][j + 1] + 1
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }

  const pairs: Array<[number, number]> = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (normalize(a[i].text, options) === normalize(b[j].text, options)) {
      pairs.push([i, j]); i += 1; j += 1
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i += 1
    else j += 1
  }
  return pairs
}

function similarity(a: string, b: string): number {
  if (!a && !b) return 1
  const aa = a.trim()
  const bb = b.trim()
  if (!aa || !bb) return 0
  const aWords = new Set(aa.toLocaleLowerCase('pt-BR').split(/\s+/))
  const bWords = new Set(bb.toLocaleLowerCase('pt-BR').split(/\s+/))
  let intersection = 0
  aWords.forEach((word) => { if (bWords.has(word)) intersection += 1 })
  return intersection / Math.max(aWords.size, bWords.size)
}

function makeChange(type: DocumentChange['type'], oldBlock: DocumentBlock | undefined, newBlock: DocumentBlock | undefined, options: CompareOptions, id: string): DocumentChange {
  if (type === 'replaced' && oldBlock && newBlock) {
    const segments = changedSegments(oldBlock.text, newBlock.text, options.granularity)
    return { id, type, oldBlock, newBlock, ...segments }
  }
  return {
    id, type, oldBlock, newBlock,
    oldSegments: unchangedSegments(oldBlock?.text),
    newSegments: unchangedSegments(newBlock?.text),
  }
}

function compareGap(a: DocumentBlock[], b: DocumentBlock[], options: CompareOptions, counter: { value: number }): DocumentChange[] {
  const result: DocumentChange[] = []
  const max = Math.max(a.length, b.length)
  const usedB = new Set<number>()

  for (let i = 0; i < max; i += 1) {
    const oldBlock = a[i]
    let newBlock = b[i]
    let newIndex = i
    if (oldBlock && newBlock && similarity(normalize(oldBlock.text, options), normalize(newBlock.text, options)) < 0.18) {
      let bestScore = 0
      let bestIndex = -1
      b.forEach((candidate, index) => {
        if (usedB.has(index)) return
        const score = similarity(normalize(oldBlock.text, options), normalize(candidate.text, options))
        if (score > bestScore) { bestScore = score; bestIndex = index }
      })
      if (bestScore >= 0.42 && bestIndex >= 0) { newBlock = b[bestIndex]; newIndex = bestIndex }
    }

    if (oldBlock && newBlock && !usedB.has(newIndex)) {
      usedB.add(newIndex)
      result.push(makeChange('replaced', oldBlock, newBlock, options, `change-${++counter.value}`))
    } else if (oldBlock) {
      result.push(makeChange('deleted', oldBlock, undefined, options, `change-${++counter.value}`))
    }
  }

  b.forEach((block, index) => {
    if (!usedB.has(index)) result.push(makeChange('added', undefined, block, options, `change-${++counter.value}`))
  })
  return result
}

function markMoves(changes: DocumentChange[], options: CompareOptions): DocumentChange[] {
  const deleted = changes.filter((change) => change.type === 'deleted' && change.oldBlock)
  const added = changes.filter((change) => change.type === 'added' && change.newBlock)
  const consumed = new Set<string>()

  for (const del of deleted) {
    const match = added.find((add) =>
      !consumed.has(add.id) &&
      normalize(del.oldBlock!.text, options) === normalize(add.newBlock!.text, options))
    if (!match) continue
    del.type = 'moved'
    del.newBlock = match.newBlock
    del.newSegments = unchangedSegments(match.newBlock?.text)
    del.movedFrom = del.oldBlock?.sourceIndex
    del.movedTo = match.newBlock?.sourceIndex
    consumed.add(match.id)
  }
  return changes.filter((change) => !consumed.has(change.id))
}

export function compareBlocks(oldBlocks: DocumentBlock[], newBlocks: DocumentBlock[], options: CompareOptions): ComparisonResult {
  const matches = exactLcsPairs(oldBlocks, newBlocks, options)
  const changes: DocumentChange[] = []
  const counter = { value: 0 }
  let aStart = 0
  let bStart = 0

  for (const [aIndex, bIndex] of [...matches, [oldBlocks.length, newBlocks.length] as [number, number]]) {
    changes.push(...compareGap(oldBlocks.slice(aStart, aIndex), newBlocks.slice(bStart, bIndex), options, counter))
    if (aIndex < oldBlocks.length && bIndex < newBlocks.length) {
      changes.push(makeChange('unchanged', oldBlocks[aIndex], newBlocks[bIndex], options, `change-${++counter.value}`))
    }
    aStart = aIndex + 1
    bStart = bIndex + 1
  }

  const movedChanges = markMoves(changes, options)
  const stats = {
    additions: movedChanges.filter((change) => change.type === 'added').length,
    deletions: movedChanges.filter((change) => change.type === 'deleted').length,
    replacements: movedChanges.filter((change) => change.type === 'replaced').length,
    moved: movedChanges.filter((change) => change.type === 'moved').length,
    unchanged: movedChanges.filter((change) => change.type === 'unchanged').length,
    similarity: 0,
  }
  const compared = Math.max(oldBlocks.length, newBlocks.length, 1)
  stats.similarity = Math.max(0, Math.round((stats.unchanged / compared) * 1000) / 10)
  return { changes: movedChanges, stats }
}
