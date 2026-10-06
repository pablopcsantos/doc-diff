import type { CompareOptions, ComparisonResult, DocumentBlock, DiffSegment } from '../types'

export interface ReportInput {
  oldName: string
  newName: string
  result: ComparisonResult
  options: CompareOptions
  generatedAt?: Date
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function blockLabel(block?: DocumentBlock) {
  if (!block) return 'Documento'
  const labels: Partial<Record<DocumentBlock['kind'], string>> = {
    heading: 'Título',
    'list-item': 'Lista',
    'table-cell': 'Tabela',
    header: 'Cabeçalho',
    footer: 'Rodapé',
    footnote: 'Nota de rodapé',
    endnote: 'Nota final',
    comment: 'Comentário',
  }
  return labels[block.kind] ?? 'Parágrafo'
}

function segmentsHtml(segments: DiffSegment[], tone: 'old' | 'new') {
  if (!segments.length) return '<span class="empty">—</span>'
  return segments.map((segment) => {
    const value = escapeHtml(segment.value).replaceAll('\n', '<br>')
    if (!segment.changed) return value
    return `<mark class="${tone}">${value}</mark>`
  }).join('')
}

export function buildComparisonReport({
  oldName,
  newName,
  result,
  options,
  generatedAt = new Date(),
}: ReportInput) {
  const changed = result.changes.filter((change) => change.type !== 'unchanged')
  const typeLabels = {
    added: 'Adicionado',
    deleted: 'Removido',
    replaced: 'Substituído',
    moved: 'Movido',
    unchanged: 'Sem alteração',
  } as const

  const rows = changed.map((change, index) => {
    const block = change.newBlock ?? change.oldBlock
    const author = block?.kind === 'comment' && block.note?.author
      ? `<span class="author">Autor: ${escapeHtml(block.note.author)}</span>`
      : ''

    return `
      <article class="change">
        <div class="change-head">
          <span class="number">#${index + 1}</span>
          <span class="type type-${change.type}">${typeLabels[change.type]}</span>
          <span class="kind">${blockLabel(block)}</span>
          ${author}
        </div>
        <div class="compare-grid">
          <div>
            <h3>Antes</h3>
            <div class="text">${segmentsHtml(change.oldSegments, 'old')}</div>
          </div>
          <div>
            <h3>Depois</h3>
            <div class="text">${segmentsHtml(change.newSegments, 'new')}</div>
          </div>
        </div>
      </article>
    `
  }).join('')

  const generated = generatedAt.toLocaleString('pt-BR')

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Relatório Doc Diff — ${escapeHtml(oldName)} × ${escapeHtml(newName)}</title>
<style>
  :root{font-family:Inter,Segoe UI,Arial,sans-serif;color:#1d2927;background:#f3f6f5}
  *{box-sizing:border-box}body{margin:0;padding:36px;background:#f3f6f5}
  main{max-width:1100px;margin:0 auto}
  header,.summary,.change{background:#fff;border:1px solid #dce6e3;border-radius:14px}
  header{padding:26px;margin-bottom:16px}h1{margin:0 0 8px;font-size:28px}p{color:#64736f}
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
  <h1>Relatório de comparação — Doc Diff</h1>
  <p>Gerado em ${escapeHtml(generated)}. Granularidade: ${options.granularity === 'word' ? 'palavra' : 'caractere'}; ignorar espaços extras: ${options.ignoreWhitespace ? 'sim' : 'não'}; ignorar maiúsculas/minúsculas: ${options.ignoreCase ? 'sim' : 'não'}.</p>
  <div class="files">
    <div class="file"><strong>Original</strong><br>${escapeHtml(oldName)}</div>
    <div class="file"><strong>Modificado</strong><br>${escapeHtml(newName)}</div>
  </div>
</header>
<section class="summary">
  <div class="metric"><strong>${result.stats.similarity}%</strong><span>Similaridade</span></div>
  <div class="metric"><strong>${result.stats.additions}</strong><span>Adições</span></div>
  <div class="metric"><strong>${result.stats.deletions}</strong><span>Remoções</span></div>
  <div class="metric"><strong>${result.stats.replacements}</strong><span>Substituições</span></div>
  <div class="metric"><strong>${result.stats.moved}</strong><span>Movidos</span></div>
</section>
${rows || '<section class="change"><strong>Nenhuma diferença encontrada.</strong></section>'}
<footer>Doc Diff</footer>
</main>
</body>
</html>`
}
