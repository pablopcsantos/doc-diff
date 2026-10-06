import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ChevronDown,
  Download,
  FileDiff,
  FileDown,
  FileText,
  History,
  LoaderCircle,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChangesSidebar } from './components/ChangesSidebar'
import { FileDropZone } from './components/FileDropZone'
import { HistoryDrawer } from './components/HistoryDrawer'
import { WordDocumentPane } from './components/WordDocumentPane'
import { compareBlocks } from './lib/diff'
import { parseDocx } from './lib/docx'
import {
  clearComparisonHistory,
  deleteHistoryEntry,
  filesFromHistory,
  listComparisonHistory,
  saveComparisonHistory,
  type HistoryEntry,
} from './lib/history'
import { buildComparisonReport } from './lib/report'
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
  const [exportOpen, setExportOpen] = useState(false)
  const [dark, setDark] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>([])
  const [historyBusyId, setHistoryBusyId] = useState<string>()

  const paneRefs = useRef<Record<RenderSide, HTMLDivElement | null>>({ old: null, new: null })
  const scrollLock = useRef(false)

  const changed = useMemo(
    () => result?.changes.filter((change) => change.type !== 'unchanged') ?? [],
    [result],
  )
  const activeIndex = changed.findIndex((change) => change.id === activeId)

  const refreshHistory = useCallback(async () => {
    try {
      setHistoryEntries(await listComparisonHistory())
    } catch {
      // O histórico é complementar: uma falha nele não deve impedir a comparação.
    }
  }, [])

  useEffect(() => {
    void refreshHistory()
  }, [refreshHistory])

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

  const runComparison = useCallback(async (
    sourceFile: File,
    targetFile: File,
    compareOptions: CompareOptions,
    storeInHistory: boolean,
  ) => {
    setBusy(true)
    setError(undefined)

    try {
      const [a, b] = await Promise.all([parseDocx(sourceFile), parseDocx(targetFile)])
      const comparison = compareBlocks(a.blocks, b.blocks, compareOptions)

      setOldFile(sourceFile)
      setNewFile(targetFile)
      setOldDoc(a)
      setNewDoc(b)
      setOptions(compareOptions)
      setResult(comparison)
      setViewMode('split')

      const first = comparison.changes.find((change) => change.type !== 'unchanged')
      setActiveId(first?.id)
      if (first) window.setTimeout(() => scrollToChange(first.id), 450)

      if (storeInHistory) {
        try {
          await saveComparisonHistory(sourceFile, targetFile, compareOptions, comparison.stats)
          await refreshHistory()
        } catch {
          // O resultado principal continua válido mesmo se o navegador não permitir IndexedDB.
        }
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Falha ao comparar os documentos.')
    } finally {
      setBusy(false)
    }
  }, [refreshHistory, scrollToChange])

  const compare = async () => {
    if (!oldFile || !newFile) return
    await runComparison(oldFile, newFile, options, true)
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

  const jsonContent = () => {
    if (!result || !oldDoc || !newDoc) return ''
    return JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        old: oldDoc.name,
        new: newDoc.name,
        options,
        ...result,
      },
      null,
      2,
    )
  }

  const reportContent = () => {
    if (!result || !oldDoc || !newDoc) return ''
    return buildComparisonReport({
      oldName: oldDoc.name,
      newName: newDoc.name,
      result,
      options,
    })
  }

  const exportJson = async () => {
    const content = jsonContent()
    if (!content) return
    setExportOpen(false)
    if (window.docDiffDesktop) {
      await window.docDiffDesktop.saveTextFile({
        content,
        suggestedName: 'doc-diff-comparison.json',
        type: 'json',
      })
    } else {
      downloadBlob('doc-diff-comparison.json', content, 'application/json')
    }
  }

  const exportHtml = async () => {
    const content = reportContent()
    if (!content) return
    setExportOpen(false)
    if (window.docDiffDesktop) {
      await window.docDiffDesktop.saveTextFile({
        content,
        suggestedName: 'doc-diff-report.html',
        type: 'html',
      })
    } else {
      downloadBlob('doc-diff-report.html', content, 'text/html;charset=utf-8')
    }
  }

  const exportPdf = async () => {
    const html = reportContent()
    if (!html) return
    setExportOpen(false)

    if (window.docDiffDesktop) {
      await window.docDiffDesktop.savePdfReport({
        html,
        suggestedName: 'doc-diff-report.pdf',
      })
      return
    }

    const preview = window.open('', '_blank')
    if (!preview) {
      setError('O navegador bloqueou a janela usada para gerar o PDF.')
      return
    }
    preview.document.open()
    preview.document.write(html)
    preview.document.close()
    window.setTimeout(() => preview.print(), 250)
  }

  const reopenHistory = async (entry: HistoryEntry) => {
    setHistoryBusyId(entry.id)
    try {
      const files = filesFromHistory(entry)
      await runComparison(files.oldFile, files.newFile, entry.options, false)
      setHistoryOpen(false)
    } finally {
      setHistoryBusyId(undefined)
    }
  }

  const removeHistory = async (id: string) => {
    await deleteHistoryEntry(id)
    await refreshHistory()
  }

  const clearHistory = async () => {
    await clearComparisonHistory()
    await refreshHistory()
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
          <button className="secondary-button" onClick={() => setHistoryOpen(true)}>
            <History size={16} /> Histórico
          </button>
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
              com rolagem sincronizada.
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
                          void compare()
                        }}
                      >
                        Aplicar e comparar novamente
                      </button>
                    </div>
                  )}
                </div>

                <div className="settings-wrap">
                  <button className="secondary-button" onClick={() => setExportOpen((value) => !value)}>
                    <Download size={16} /> Exportar <ChevronDown size={15} />
                  </button>
                  {exportOpen && (
                    <div className="export-popover">
                      <button onClick={() => void exportJson()}>
                        <Download size={16} />
                        <span><strong>JSON</strong><small>Dados estruturados da comparação</small></span>
                      </button>
                      <button onClick={() => void exportHtml()}>
                        <FileText size={16} />
                        <span><strong>HTML</strong><small>Relatório visual independente</small></span>
                      </button>
                      <button onClick={() => void exportPdf()}>
                        <FileDown size={16} />
                        <span><strong>PDF</strong><small>Relatório pronto para compartilhar</small></span>
                      </button>
                    </div>
                  )}
                </div>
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

      <HistoryDrawer
        open={historyOpen}
        entries={historyEntries}
        busyId={historyBusyId}
        onClose={() => setHistoryOpen(false)}
        onOpen={(entry) => void reopenHistory(entry)}
        onDelete={(id) => void removeHistory(id)}
        onClear={() => void clearHistory()}
      />

      <footer>Doc Diff · renderização paginada · histórico local · relatórios HTML/PDF · v0.3.0</footer>
    </div>
  )
}
