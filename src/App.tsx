import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ChevronDown,
  Download,
  FileDiff,
  LoaderCircle,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChangesSidebar } from './components/ChangesSidebar'
import { DocumentPane } from './components/DocumentPane'
import { FileDropZone } from './components/FileDropZone'
import { compareBlocks } from './lib/diff'
import { parseDocx } from './lib/docx'
import type { CompareOptions, ComparisonResult, ParsedDocument } from './types'

type ViewMode = 'old' | 'split' | 'new'

const defaultOptions: CompareOptions = {
  ignoreCase: false,
  ignoreWhitespace: true,
  granularity: 'word',
}

function downloadBlob(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

export default function App() {
  const [oldFile, setOldFile] = useState<File>()
  const [newFile, setNewFile] = useState<File>()
  const [oldDoc, setOldDoc] = useState<ParsedDocument>()
  const [newDoc, setNewDoc] = useState<ParsedDocument>()
  const [result, setResult] = useState<ComparisonResult>()
  const [options, setOptions] = useState(defaultOptions)
  const [viewMode, setViewMode] = useState<ViewMode>('split')
  const [activeId, setActiveId] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [dark, setDark] = useState(false)
  const rowRefs = useRef(new Map<string, HTMLDivElement>())

  const changed = useMemo(
    () => result?.changes.filter((change) => change.type !== 'unchanged') ?? [],
    [result],
  )
  const activeIndex = changed.findIndex((change) => change.id === activeId)

  useEffect(() => {
    if (!result || viewMode !== 'split') return
    const syncHeights = () => {
      document.querySelectorAll<HTMLElement>('.doc-row').forEach((row) => {
        row.style.minHeight = ''
      })
      result.changes.forEach((change) => {
        const rows = Array.from(document.querySelectorAll<HTMLElement>(`[data-change-id="${change.id}"]`))
        if (rows.length < 2) return
        const height = Math.max(...rows.map((row) => row.getBoundingClientRect().height))
        rows.forEach((row) => { row.style.minHeight = `${height}px` })
      })
    }
    const frame = requestAnimationFrame(syncHeights)
    window.addEventListener('resize', syncHeights)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', syncHeights)
    }
  }, [result, viewMode])

  const scrollToChange = (id: string) => {
    setActiveId(id)
    setTimeout(() => rowRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0)
  }

  const compare = async () => {
    if (!oldFile || !newFile) return
    setBusy(true)
    setError(undefined)
    try {
      const [a, b] = await Promise.all([parseDocx(oldFile), parseDocx(newFile)])
      const comparison = compareBlocks(a.blocks, b.blocks, options)
      setOldDoc(a)
      setNewDoc(b)
      setResult(comparison)
      const first = comparison.changes.find((change) => change.type !== 'unchanged')
      setActiveId(first?.id)
      requestAnimationFrame(() => first && scrollToChange(first.id))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao comparar os documentos.')
    } finally {
      setBusy(false)
    }
  }

  const moveChange = (delta: number) => {
    if (!changed.length) return
    const current = Math.max(0, activeIndex)
    const next = (current + delta + changed.length) % changed.length
    scrollToChange(changed[next].id)
  }

  const reset = () => {
    setOldFile(undefined)
    setNewFile(undefined)
    setOldDoc(undefined)
    setNewDoc(undefined)
    setResult(undefined)
    setActiveId(undefined)
    setError(undefined)
  }

  const exportJson = () => {
    if (!result || !oldDoc || !newDoc) return
    downloadBlob(
      'doc-diff-comparison.json',
      JSON.stringify({ generatedAt: new Date().toISOString(), old: oldDoc.name, new: newDoc.name, ...result }, null, 2),
      'application/json',
    )
  }

  return (
    <div className={dark ? 'app dark' : 'app'}>
      <header className="topbar">
        <div className="brand"><span className="brand-mark"><FileDiff size={20} /></span><strong>Doc Diff</strong></div>
        <nav><button className="nav-active">Documentos</button><span>Comparação visual de arquivos .docx</span></nav>
        <div className="topbar-actions">
          <button className="icon-button" title="Alternar tema" onClick={() => setDark((value) => !value)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="secondary-button" onClick={reset}><RotateCcw size={16} /> Nova comparação</button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div>
            <span className="eyebrow">COMPARAÇÃO DE DOCUMENTOS</span>
            <h1>Compare dois arquivos Word lado a lado.</h1>
            <p>Detecte trechos adicionados, removidos, substituídos e movidos sem enviar os documentos para a nuvem.</p>
          </div>
          {result && (
            <div className="summary-card">
              <span>Similaridade</span><strong>{result.stats.similarity}%</strong>
              <small>{changed.length} alterações encontradas</small>
            </div>
          )}
        </section>

        <section className="file-grid">
          <FileDropZone label="Documento original" file={oldFile} onFile={setOldFile} />
          <button
            className="swap-button"
            title="Trocar documentos"
            onClick={() => {
              setOldFile(newFile)
              setNewFile(oldFile)
              setResult(undefined)
            }}
          ><ArrowLeftRight size={18} /></button>
          <FileDropZone label="Documento modificado" file={newFile} onFile={setNewFile} />
        </section>

        <div className="compare-row">
          <button className="primary-button" disabled={!oldFile || !newFile || busy} onClick={compare}>
            {busy ? <LoaderCircle className="spin" size={18} /> : <FileDiff size={18} />}
            {busy ? 'Comparando…' : 'Comparar documentos'}
          </button>
          {error && <div className="error-message">{error}</div>}
        </div>

        {result && oldDoc && newDoc && (
          <section className="workspace">
            <div className="workspace-toolbar">
              <div className="segmented">
                <button className={viewMode === 'old' ? 'active' : ''} onClick={() => setViewMode('old')}>Original</button>
                <button className={viewMode === 'split' ? 'active' : ''} onClick={() => setViewMode('split')}>Dividido</button>
                <button className={viewMode === 'new' ? 'active' : ''} onClick={() => setViewMode('new')}>Modificado</button>
              </div>
              <div className="toolbar-actions">
                <div className="change-nav">
                  <span>{changed.length ? Math.max(1, activeIndex + 1) : 0} de {changed.length}</span>
                  <button className="icon-button" onClick={() => moveChange(-1)} disabled={!changed.length}><ArrowUp size={16} /></button>
                  <button className="icon-button" onClick={() => moveChange(1)} disabled={!changed.length}><ArrowDown size={16} /></button>
                </div>
                <div className="settings-wrap">
                  <button className="secondary-button" onClick={() => setSettingsOpen((value) => !value)}>Ignorar <ChevronDown size={15} /></button>
                  {settingsOpen && (
                    <div className="settings-popover">
                      <label><input type="checkbox" checked={options.ignoreWhitespace} onChange={(e) => setOptions({ ...options, ignoreWhitespace: e.target.checked })} /> Espaços extras</label>
                      <label><input type="checkbox" checked={options.ignoreCase} onChange={(e) => setOptions({ ...options, ignoreCase: e.target.checked })} /> Maiúsculas/minúsculas</label>
                      <hr />
                      <span className="popover-label">Detalhe da comparação</span>
                      <label><input type="radio" name="granularity" checked={options.granularity === 'word'} onChange={() => setOptions({ ...options, granularity: 'word' })} /> Palavra</label>
                      <label><input type="radio" name="granularity" checked={options.granularity === 'char'} onChange={() => setOptions({ ...options, granularity: 'char' })} /> Caractere</label>
                      <button className="popover-apply" onClick={() => { setSettingsOpen(false); compare() }}>Aplicar e comparar novamente</button>
                    </div>
                  )}
                </div>
                <button className="secondary-button" onClick={exportJson}><Download size={16} /> Exportar JSON</button>
              </div>
            </div>

            <div className={`comparison-layout mode-${viewMode}`}>
              <div className="document-area">
                {viewMode !== 'new' && (
                  <DocumentPane
                    title={oldDoc.name}
                    changes={result.changes}
                    side="old"
                    activeChangeId={activeId}
                    registerRow={(id, element) => element ? rowRefs.current.set(id, element) : rowRefs.current.delete(id)}
                  />
                )}
                {viewMode !== 'old' && (
                  <DocumentPane
                    title={newDoc.name}
                    changes={result.changes}
                    side="new"
                    activeChangeId={activeId}
                    registerRow={(id, element) => { if (viewMode === 'new') { element ? rowRefs.current.set(id, element) : rowRefs.current.delete(id) } }}
                  />
                )}
              </div>
              <ChangesSidebar changes={result.changes} activeId={activeId} onSelect={scrollToChange} />
            </div>
          </section>
        )}
      </main>
      <footer>Doc Diff · processamento local · sem OCR · v0.1.0</footer>
    </div>
  )
}
