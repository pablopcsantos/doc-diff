import { localeForLanguage, translate, type Language, type TranslationKey } from '../i18n'
import type { CompareOptions, ComparisonResult, DocumentBlock, DiffSegment } from '../types'

export interface ReportInput {
  oldName: string
  newName: string
  result: ComparisonResult
  options: CompareOptions
  language: Language
  generatedAt?: Date
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function blockLabel(block: DocumentBlock | undefined, language: Language) {
  const keys: Partial<Record<DocumentBlock['kind'], TranslationKey>> = {
    heading: 'block.heading',
    'list-item': 'block.list-item',
    'table-cell': 'block.table-cell',
    header: 'block.header',
    footer: 'block.footer',
    footnote: 'block.footnote',
    endnote: 'block.endnote',
    comment: 'block.comment',
    paragraph: 'block.paragraph',
  }
  return translate(language, block ? keys[block.kind] ?? 'block.paragraph' : 'block.document')
}

function segmentsHtml(segments: DiffSegment[], tone: 'old' | 'new') {
  if (!segments.length) return '<span class="empty">—</span>'
  return segments.map((segment) => {
    const value = escapeHtml(segment.value).replace(/\n/g, '<br>')
    if (!segment.changed) return value
    return `<mark class="${tone}">${value}</mark>`
  }).join('')
}

export function buildComparisonReport({
  oldName,
  newName,
  result,
  options,
  language,
  generatedAt = new Date(),
}: ReportInput) {
  const t = (key: TranslationKey, vars?: Record<string, string | number>) =>
    translate(language, key, vars)
  const changed = result.changes.filter((change) => change.type !== 'unchanged')
  const typeKeys = {
    added: 'changes.added',
    deleted: 'changes.deleted',
    replaced: 'changes.replaced',
    moved: 'changes.moved',
    unchanged: 'report.unchanged',
  } satisfies Record<keyof typeof result.changes[number]['type'], TranslationKey>

  const rows = changed.map((change, index) => {
    const block = change.newBlock ?? change.oldBlock
    const author = block?.kind === 'comment' && block.note?.author
      ? `<span class="author">${escapeHtml(t('report.author', { name: block.note.author }))}</span>`
      : ''

    return `
      <article class="change">
        <div class="change-head">
          <span class="number">#${index + 1}</span>
          <span class="type type-${change.type}">${escapeHtml(t(typeKeys[change.type]))}</span>
          <span class="kind">${escapeHtml(blockLabel(block, language))}</span>
          ${author}
        </div>
        <div class="compare-grid">
          <div>
            <h3>${escapeHtml(t('changes.before'))}</h3>
            <div class="text">${segmentsHtml(change.oldSegments, 'old')}</div>
          </div>
          <div>
            <h3>${escapeHtml(t('changes.after'))}</h3>
            <div class="text">${segmentsHtml(change.newSegments, 'new')}</div>
          </div>
        </div>
      </article>
    `
  }).join('')

  const generated = generatedAt.toLocaleString(localeForLanguage[language])
  const detail = options.granularity === 'word' ? t('settings.word') : t('settings.character')
  const yes = t('report.yes')
  const no = t('report.no')

  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(t('report.title'))} — Doc Diff — ${escapeHtml(oldName)} × ${escapeHtml(newName)}</title>
<style>
  :root{font-family:Inter,Segoe UI,Arial,sans-serif;color:#1d2927;background:#f3f6f5}
  *{box-sizing:border-box}body{margin:0;padding:36px;background:#f3f6f5}
  main{max-width:1100px;margin:0 auto}
  header,.summary,.change{background:#fff;border:1px solid #dce6e3;border-radius:14px}
  header{padding:26px;margin-bottom:16px}h1{margin:0 0 8px;font-size:28px}p{color:#64736f;line-height:1.6}
  .files{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px}.file{padding:11px;background:#f6faf8;border-radius:9px}
  .summary{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;padding:16px;margin-bottom:16px}
  .metric{display:grid;gap:3px}.metric strong{font-size:22px}.metric span{font-size:11px;color:#71817d;text-transform:uppercase}
  .change{padding:16px;margin-bottom:12px;break-inside:avoid}
  .change-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}
  .number{font-weight:800;color:#70817d}.type,.kind,.author{font-size:11px;border-radius:999px;padding:4px 8px}
  .type-added,.type-moved{background:#e1f6ef;color:#187b66}.type-deleted,.type-replaced{background:#fff0ea;color:#a65038}
  .kind{background:#eef2f1;color:#4f615c}.author{background:#edf1fb;color:#4d65a3}
  .compare-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.compare-grid>div{border:1px solid #e0e8e5;border-radius:10px;overflow:hidden}
  h3{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#71817d;margin:0;padding:8px 10px;background:#f7f9f8}
  .text{padding:12px;white-space:pre-wrap;line-height:1.55;font-family:Georgia,serif;font-size:14px;min-height:48px}
  mark.old{background:#f1b29e;text-decoration:line-through}mark.new{background:#91dfca}.empty{color:#a6b0ad}
  footer{text-align:center;color:#74827f;font-size:11px;padding:16px}
  @media print{body{padding:0;background:#fff}header,.summary,.change{box-shadow:none}.change{break-inside:avoid}@page{size:A4;margin:14mm}}
  @media(max-width:720px){body{padding:14px}.files,.compare-grid,.summary{grid-template-columns:1fr}}
</style>
</head>
<body>
<main>
<header>
  <h1>${escapeHtml(t('report.title'))} — Doc Diff</h1>
  <p>
    ${escapeHtml(t('report.generated', { date: generated }))}.
    ${escapeHtml(t('report.granularity'))}: ${escapeHtml(detail)};
    ${escapeHtml(t('report.ignoreWhitespace'))}: ${options.ignoreWhitespace ? yes : no};
    ${escapeHtml(t('report.ignoreCase'))}: ${options.ignoreCase ? yes : no}.
  </p>
  <div class="files">
    <div class="file"><strong>${escapeHtml(t('history.original'))}</strong><br>${escapeHtml(oldName)}</div>
    <div class="file"><strong>${escapeHtml(t('history.modified'))}</strong><br>${escapeHtml(newName)}</div>
  </div>
</header>
<section class="summary">
  <div class="metric"><strong>${result.stats.similarity}%</strong><span>${escapeHtml(t('summary.similarity'))}</span></div>
  <div class="metric"><strong>${result.stats.additions}</strong><span>${escapeHtml(t('report.additions'))}</span></div>
  <div class="metric"><strong>${result.stats.deletions}</strong><span>${escapeHtml(t('report.deletions'))}</span></div>
  <div class="metric"><strong>${result.stats.replacements}</strong><span>${escapeHtml(t('report.replacements'))}</span></div>
  <div class="metric"><strong>${result.stats.moved}</strong><span>${escapeHtml(t('report.moved'))}</span></div>
</section>
${rows || `<section class="change"><strong>${escapeHtml(t('report.noChanges'))}</strong></section>`}
<footer>Doc Diff</footer>
</main>
</body>
</html>`
}
