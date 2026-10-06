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
import { useCallback, useMemo, useRef, useState } from 'react'
import { ChangesSidebar } from './components/ChangesSidebar'
import { FileDropZone } from './components/FileDropZone'
import { WordDocumentPane } from './components/WordDocumentPane'
import { compareBlocks } from './lib/diff'
import { parseDocx } from './lib/docx'
import type { RenderSide } from './lib/renderedDiff'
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

function scrollRatio(source: HTMLElement, target: HTMLElement) {
  const sourceMax = Math.max(source.scrollHeight - source.clientHeight, 0)
  const targetMax = Math.max(target.scrollHeight - target.clientHeight, 0)
  const ratio = sourceMax > 0 ? source.scrollTop / sourceMax : 0
  target.scrollTop = Math.max(0, Math.min(targetMax, ratio * targetMax))
}

function scrollElementToCenter(pane: HTMLElement, id: string, behavior: ScrollBehavior = 'smooth') {
  const target = pane.querySelector<HTMLElement>(`[data-doc-diff-change-id="${id}"]`)
  if (!target) return false

  const paneRect = pane.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()
  const top =
    pane.scrollTop +
    targetRect.top -
    paneRect.top -
    pane.clientHeight / 2 +
    targetRect.height / 2

  pane.scrollTo({ top: Math.max(0, top), behavior })
  return true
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

  const paneRefs = useRef<Record<RenderSide, HTMLDivElement | null>>({ old: null, new: null })
  const scrollLock = useRef(false)

  const changed = useMemo(
    () => result?.changes.filter((change) => change.type !== 'unchanged') ?? [],
    [result],
  )
  const activeIndex = changed.findIndex((change) => change.id === activeId)

  const registerScrollElement = useCallback((side: RenderSide, element: HTMLDivElement | null) => {
    paneRefs.current[side] = element
  }, [])

  const handlePaneScroll = useCallback((side: RenderSide) => {
    if (viewMode !== 'split' || scrollLock.current) return

    const source = paneRefs.current[side]
    const target = paneRefs.current[side === 'old' ? 'new' : 'old']
    if (!source || !target) return

    scrollLock.current = true
    scrollRatio(source, target)
    requestAnimationFrame(() => {
      scrollLock.current = false
    })
  }, [viewMode])

  const scrollToChange = useCallback((id: string) => {
    setActiveId(id)

    window.setTimeout(() => {
      const oldPane = paneRefs.current.old
      const newPane = paneRefs.current.new
      scrollLock.current = true

      const oldFound = oldPane ? scrollElementToCenter(oldPane, id) : false
      const newFound = newPane ? scrollElementToCenter(newPane, id) : false

      if (oldPane && newPane && oldFound && !newFound) scrollRatio(oldPane, newPane)
      if (oldPane && newPane && newFound && !oldFound) scrollRatio(newPane, oldPane)

      window.setTimeout(() => {
        scrollLock.current = false
      }, 380)
    }, 0)
  }, [])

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
      setViewMode('split')

      const first = comparison.changes.find((change) => change.type !== 'unchanged')
      setActiveId(first?.id)
      if (first) window.setTimeout(() => scrollToChange(first.id), 450)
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
    paneRefs.current = { old: null, new: null }
  }

  const exportJson = () => {
    if (!result || !oldDoc || !newDoc) return
    downloadBlob(
      'doc-diff-comparison.json',
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          old: oldDoc.name,
          new: newDoc.name,
          ...result,
        },
        null,
        2,
      ),
      'application/json',
    )
  }

  return (
    <div className={dark ? 'app dark' : 'app'}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><FileDiff size={20} /></span>
          <strong>Doc Diff</strong>
        </div>
        <nav>
          <button className="nav-active">Documentos</button>
          <span>Comparação visual de arquivos .docx</span>
        </nav>
        <div className="topbar-actions">
          <button className="icon-button" title="Alternar tema" onClick={() => setDark((value) => !value)}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button className="secondary-button" onClick={reset}>
            <RotateCcw size={16} /> Nova comparação
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div>
            <span className="eyebrow">COMPARAÇÃO DE DOCUMENTOS</span>
            <h1>Compare dois arquivos Word lado a lado.</h1>
            <p>
              Preserve o layout do Word, navegue pelas diferenças e acompanhe os dois documentos
              com rolagem sincronizada — sem enviar os arquivos para a nuvem.
            </p>
          </div>
          {result && (
            <div className="summary-card">
              <span>Similaridade</span>
              <strong>{result.stats.similarity}%</strong>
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
              setOldDoc(undefined)
              setNewDoc(undefined)
            }}
          >
            <ArrowLeftRight size={18} />
          </button>
          <FileDropZone label="Documento modificado" file={newFile} onFile={setNewFile} />
        </section>

        <div className="compare-row">
          <button className="primary-button" disabled={!oldFile || !newFile || busy} onClick={compare}>
            {busy ? <LoaderCircle className="spin" size={18} /> : <FileDiff size={18} />}
            {busy ? 'Comparando…' : 'Comparar documentos'}
          </button>
          {error && <div className="error-message">{error}</div>}
        </div>

        {result && oldDoc && newDoc && oldFile && newFile && (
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
                  <button className="icon-button" title="Diferença anterior" onClick={() => moveChange(-1)} disabled={!changed.length}>
                    <ArrowUp size={16} />
                  </button>
                  <button className="icon-button" title="Próxima diferença" onClick={() => moveChange(1)} disabled={!changed.length}>
                    <ArrowDown size={16} />
                  </button>
                </div>

                <div className="settings-wrap">
                  <button className="secondary-button" onClick={() => setSettingsOpen((value) => !value)}>
                    Ignorar <ChevronDown size={15} />
                  </button>
                  {settingsOpen && (
                    <div className="settings-popover">
                      <label>
                        <input
                          type="checkbox"
                          checked={options.ignoreWhitespace}
                          onChange={(event) => setOptions({ ...options, ignoreWhitespace: event.target.checked })}
                        />
                        Espaços extras
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={options.ignoreCase}
                          onChange={(event) => setOptions({ ...options, ignoreCase: event.target.checked })}
                        />
                        Maiúsculas/minúsculas
                      </label>
                      <hr />
                      <span className="popover-label">Detalhe da comparação</span>
                      <label>
                        <input
                          type="radio"
                          name="granularity"
                          checked={options.granularity === 'word'}
                          onChange={() => setOptions({ ...options, granularity: 'word' })}
                        />
                        Palavra
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="granularity"
                          checked={options.granularity === 'char'}
                          onChange={() => setOptions({ ...options, granularity: 'char' })}
                        />
                        Caractere
                      </label>
                      <button
                        className="popover-apply"
                        onClick={() => {
                          setSettingsOpen(false)
                          compare()
                        }}
                      >
                        Aplicar e comparar novamente
                      </button>
                    </div>
                  )}
                </div>

                <button className="secondary-button" onClick={exportJson}>
                  <Download size={16} /> Exportar JSON
                </button>
              </div>
            </div>

            <div className={`comparison-layout mode-${viewMode}`}>
              <div className="document-area">
                {viewMode !== 'new' && (
                  <WordDocumentPane
                    title={oldDoc.name}
                    file={oldFile}
                    changes={result.changes}
                    side="old"
                    activeChangeId={activeId}
                    onSelectChange={scrollToChange}
                    onScroll={handlePaneScroll}
                    registerScrollElement={registerScrollElement}
                  />
                )}

                {viewMode !== 'old' && (
                  <WordDocumentPane
                    title={newDoc.name}
                    file={newFile}
                    changes={result.changes}
                    side="new"
                    activeChangeId={activeId}
                    onSelectChange={scrollToChange}
                    onScroll={handlePaneScroll}
                    registerScrollElement={registerScrollElement}
                  />
                )}
              </div>

              <ChangesSidebar
                changes={result.changes}
                activeId={activeId}
                onSelect={scrollToChange}
              />
            </div>
          </section>
        )}
      </main>

      <footer>Doc Diff · processamento local · renderização paginada · sem OCR · v0.2.0</footer>
    </div>
  )
}
