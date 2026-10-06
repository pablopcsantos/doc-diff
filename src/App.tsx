import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ChevronDown,
  ClipboardPaste,
  Download,
  FileDiff,
  FileDown,
  Files,
  FileText,
  History,
  Languages,
  LoaderCircle,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChangesSidebar } from './components/ChangesSidebar'
import { FileDropZone } from './components/FileDropZone'
import { HistoryDrawer } from './components/HistoryDrawer'
import { SupportedFormatsPanel } from './components/SupportedFormatsPanel'
import { TextDocumentPane } from './components/TextDocumentPane'
import { WordDocumentPane } from './components/WordDocumentPane'
import { languageLabels, useI18n, type Language } from './i18n'
import { compareBlocks } from './lib/diff'
import { parseDocument, parsePlainText, textAsFile } from './lib/document'
import {
  clearComparisonHistory,
  deleteHistoryEntry,
  filesFromHistory,
  listComparisonHistory,
  saveComparisonHistory,
  type HistoryEntry,
} from './lib/history'
import { scrollChangeIntoView, syncScrollPosition } from './lib/navigation'
import { buildComparisonReport } from './lib/report'
import type { RenderSide } from './lib/renderedDiff'
import type { CompareOptions, ComparisonResult, ParsedDocument } from './types'

type ViewMode = 'old' | 'split' | 'new'
type InputMode = 'files' | 'text'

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
  const { t, language, setLanguage } = useI18n()
  const [inputMode, setInputMode] = useState<InputMode>('files')
  const [oldFile, setOldFile] = useState<File>()
  const [newFile, setNewFile] = useState<File>()
  const [oldText, setOldText] = useState('')
  const [newText, setNewText] = useState('')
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
  const canCompare = inputMode === 'files'
    ? Boolean(oldFile && newFile)
    : Boolean(oldText.length || newText.length)

  const refreshHistory = useCallback(async () => {
    try {
      setHistoryEntries(await listComparisonHistory())
    } catch {
      // History is complementary and must never block the main comparison flow.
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
    syncScrollPosition(source, target)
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

      const oldFound = oldPane ? scrollChangeIntoView(oldPane, id) : false
      const newFound = newPane ? scrollChangeIntoView(newPane, id) : false

      if (oldPane && newPane && oldFound && !newFound) syncScrollPosition(oldPane, newPane)
      if (oldPane && newPane && newFound && !oldFound) syncScrollPosition(newPane, oldPane)

      window.setTimeout(() => {
        scrollLock.current = false
      }, 380)
    }, 0)
  }, [])

  const applyComparison = async (
    source: ParsedDocument,
    target: ParsedDocument,
    compareOptions: CompareOptions,
    historyFiles?: { oldFile: File; newFile: File },
  ) => {
    const comparison = compareBlocks(source.blocks, target.blocks, compareOptions)

    setOldDoc(source)
    setNewDoc(target)
    setOptions(compareOptions)
    setResult(comparison)
    setViewMode('split')
    paneRefs.current = { old: null, new: null }

    const first = comparison.changes.find((change) => change.type !== 'unchanged')
    setActiveId(first?.id)
    if (first) window.setTimeout(() => scrollToChange(first.id), 350)

    if (historyFiles) {
      try {
        await saveComparisonHistory(
          historyFiles.oldFile,
          historyFiles.newFile,
          compareOptions,
          comparison.stats,
        )
        await refreshHistory()
      } catch {
        // Local storage can be unavailable without invalidating the comparison.
      }
    }
  }

  const runFileComparison = async (
    sourceFile: File,
    targetFile: File,
    compareOptions: CompareOptions,
    storeInHistory: boolean,
  ) => {
    setBusy(true)
    setError(undefined)
    try {
      const [source, target] = await Promise.all([
        parseDocument(sourceFile),
        parseDocument(targetFile),
      ])
      setOldFile(sourceFile)
      setNewFile(targetFile)
      await applyComparison(
        source,
        target,
        compareOptions,
        storeInHistory ? { oldFile: sourceFile, newFile: targetFile } : undefined,
      )
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : ''
      setError(detail || t('compare.error'))
    } finally {
      setBusy(false)
    }
  }

  const runTextComparison = async (compareOptions: CompareOptions, storeInHistory: boolean) => {
    setBusy(true)
    setError(undefined)
    try {
      const source = parsePlainText(oldText, t('input.originalText'), 'plain')
      const target = parsePlainText(newText, t('input.modifiedText'), 'plain')
      const virtualOld = textAsFile(oldText, 'original-text.txt')
      const virtualNew = textAsFile(newText, 'modified-text.txt')
      await applyComparison(
        source,
        target,
        compareOptions,
        storeInHistory ? { oldFile: virtualOld, newFile: virtualNew } : undefined,
      )
    } catch {
      setError(t('compare.error'))
    } finally {
      setBusy(false)
    }
  }

  const compare = async (storeInHistory = true) => {
    if (inputMode === 'files') {
      if (!oldFile || !newFile) {
        setError(t('compare.needFiles'))
        return
      }
      await runFileComparison(oldFile, newFile, options, storeInHistory)
      return
    }

    if (!oldText.length && !newText.length) {
      setError(t('compare.needText'))
      return
    }
    await runTextComparison(options, storeInHistory)
  }

  const moveChange = (delta: number) => {
    if (!changed.length) return
    const current = Math.max(0, activeIndex)
    const next = (current + delta + changed.length) % changed.length
    scrollToChange(changed[next].id)
  }

  const clearResult = () => {
    setOldDoc(undefined)
    setNewDoc(undefined)
    setResult(undefined)
    setActiveId(undefined)
    setError(undefined)
    paneRefs.current = { old: null, new: null }
  }

  const reset = () => {
    setOldFile(undefined)
    setNewFile(undefined)
    setOldText('')
    setNewText('')
    clearResult()
  }

  const changeInputMode = (mode: InputMode) => {
    setInputMode(mode)
    clearResult()
  }

  const swapInputs = () => {
    if (inputMode === 'files') {
      setOldFile(newFile)
      setNewFile(oldFile)
    } else {
      setOldText(newText)
      setNewText(oldText)
    }
    clearResult()
  }

  const jsonContent = () => {
    if (!result || !oldDoc || !newDoc) return ''
    return JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        language,
        old: { name: oldDoc.name, format: oldDoc.format },
        new: { name: newDoc.name, format: newDoc.format },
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
      language,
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
      setError(t('export.popupBlocked'))
      return
    }
    preview.document.open()
    preview.document.write(html)
    preview.document.close()
    window.setTimeout(() => preview.print(), 250)
  }

  const reopenHistory = async (entry: HistoryEntry) => {
    setHistoryBusyId(entry.id)
    setInputMode('files')
    try {
      const files = filesFromHistory(entry)
      await runFileComparison(files.oldFile, files.newFile, entry.options, false)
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

  const renderPane = (side: RenderSide) => {
    if (!result || !oldDoc || !newDoc) return null
    const doc = side === 'old' ? oldDoc : newDoc
    const file = side === 'old' ? oldFile : newFile

    if (doc.format === 'docx' && file) {
      return (
        <WordDocumentPane
          title={doc.name}
          file={file}
          changes={result.changes}
          side={side}
          activeChangeId={activeId}
          onSelectChange={scrollToChange}
          onScroll={handlePaneScroll}
          registerScrollElement={registerScrollElement}
        />
      )
    }

    return (
      <TextDocumentPane
        title={doc.name}
        changes={result.changes}
        side={side}
        activeChangeId={activeId}
        onSelectChange={scrollToChange}
        onScroll={handlePaneScroll}
        registerScrollElement={registerScrollElement}
      />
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
          <button className="nav-active">{t('nav.documents')}</button>
          <span>{t('nav.subtitle')}</span>
        </nav>
        <div className="topbar-actions">
          <label className="language-picker" title={t('nav.language')}>
            <Languages size={15} />
            <select
              aria-label={t('nav.language')}
              value={language}
              onChange={(event) => setLanguage(event.target.value as Language)}
            >
              {(Object.keys(languageLabels) as Language[]).map((item) => (
                <option key={item} value={item}>{languageLabels[item]}</option>
              ))}
            </select>
          </label>
          <button className="secondary-button" onClick={() => setHistoryOpen(true)}>
            <History size={16} /> {t('nav.history')}
          </button>
          <button className="icon-button" title={t('nav.theme')} onClick={() => setDark((value) => !value)}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button className="secondary-button" onClick={reset}>
            <RotateCcw size={16} /> {t('nav.newComparison')}
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div>
            <span className="eyebrow">{t('hero.eyebrow')}</span>
            <h1>{t('hero.title')}</h1>
            <p>{t('hero.description')}</p>
          </div>
          {result && (
            <div className="summary-card">
              <span>{t('summary.similarity')}</span>
              <strong>{result.stats.similarity}%</strong>
              <small>{t('summary.changes', { count: changed.length })}</small>
            </div>
          )}
        </section>

        <div className="input-mode-tabs" role="tablist">
          <button
            className={inputMode === 'files' ? 'active' : ''}
            onClick={() => changeInputMode('files')}
          >
            <Files size={16} /> {t('input.files')}
          </button>
          <button
            className={inputMode === 'text' ? 'active' : ''}
            onClick={() => changeInputMode('text')}
          >
            <ClipboardPaste size={16} /> {t('input.paste')}
          </button>
        </div>

        {inputMode === 'files' ? (
          <>
          <SupportedFormatsPanel />
          <section className="file-grid">
            <FileDropZone
              label={t('input.originalDocument')}
              file={oldFile}
              onFile={(file) => {
                setOldFile(file)
                clearResult()
              }}
              onError={setError}
            />
            <button className="swap-button" title={t('input.swap')} onClick={swapInputs}>
              <ArrowLeftRight size={18} />
            </button>
            <FileDropZone
              label={t('input.modifiedDocument')}
              file={newFile}
              onFile={(file) => {
                setNewFile(file)
                clearResult()
              }}
              onError={setError}
            />
          </section>
          </>
        ) : (
          <section className="paste-grid">
            <label className="paste-panel">
              <span className="eyebrow">{t('input.originalText')}</span>
              <textarea
                value={oldText}
                onChange={(event) => {
                  setOldText(event.target.value)
                  clearResult()
                }}
                placeholder={t('input.originalPlaceholder')}
                spellCheck
              />
              <small>{t('input.characters', { count: oldText.length })}</small>
            </label>
            <button className="swap-button" title={t('input.swap')} onClick={swapInputs}>
              <ArrowLeftRight size={18} />
            </button>
            <label className="paste-panel">
              <span className="eyebrow">{t('input.modifiedText')}</span>
              <textarea
                value={newText}
                onChange={(event) => {
                  setNewText(event.target.value)
                  clearResult()
                }}
                placeholder={t('input.modifiedPlaceholder')}
                spellCheck
              />
              <small>{t('input.characters', { count: newText.length })}</small>
            </label>
          </section>
        )}

        <div className="compare-row">
          <button data-testid="compare-button" className="primary-button" disabled={!canCompare || busy} onClick={() => void compare()}>
            {busy ? <LoaderCircle className="spin" size={18} /> : <FileDiff size={18} />}
            {busy
              ? t('compare.busy')
              : inputMode === 'files'
                ? t('compare.files')
                : t('compare.texts')}
          </button>
          {error && <div className="error-message">{error}</div>}
        </div>

        {result && oldDoc && newDoc && (
          <section className="workspace">
            <div className="workspace-toolbar">
              <div className="segmented">
                <button className={viewMode === 'old' ? 'active' : ''} onClick={() => setViewMode('old')}>{t('view.original')}</button>
                <button className={viewMode === 'split' ? 'active' : ''} onClick={() => setViewMode('split')}>{t('view.split')}</button>
                <button className={viewMode === 'new' ? 'active' : ''} onClick={() => setViewMode('new')}>{t('view.modified')}</button>
              </div>

              <div className="toolbar-actions">
                <div className="change-nav">
                  <span>{t('view.of', {
                    current: changed.length ? Math.max(1, activeIndex + 1) : 0,
                    total: changed.length,
                  })}</span>
                  <button className="icon-button" title={t('view.previous')} onClick={() => moveChange(-1)} disabled={!changed.length}>
                    <ArrowUp size={16} />
                  </button>
                  <button className="icon-button" title={t('view.next')} onClick={() => moveChange(1)} disabled={!changed.length}>
                    <ArrowDown size={16} />
                  </button>
                </div>

                <div className="settings-wrap">
                  <button className="secondary-button" onClick={() => setSettingsOpen((value) => !value)}>
                    {t('settings.ignore')} <ChevronDown size={15} />
                  </button>
                  {settingsOpen && (
                    <div className="settings-popover">
                      <label>
                        <input
                          type="checkbox"
                          checked={options.ignoreWhitespace}
                          onChange={(event) => setOptions({ ...options, ignoreWhitespace: event.target.checked })}
                        />
                        {t('settings.whitespace')}
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={options.ignoreCase}
                          onChange={(event) => setOptions({ ...options, ignoreCase: event.target.checked })}
                        />
                        {t('settings.case')}
                      </label>
                      <hr />
                      <span className="popover-label">{t('settings.detail')}</span>
                      <label>
                        <input
                          type="radio"
                          name="granularity"
                          checked={options.granularity === 'word'}
                          onChange={() => setOptions({ ...options, granularity: 'word' })}
                        />
                        {t('settings.word')}
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="granularity"
                          checked={options.granularity === 'char'}
                          onChange={() => setOptions({ ...options, granularity: 'char' })}
                        />
                        {t('settings.character')}
                      </label>
                      <button
                        className="popover-apply"
                        onClick={() => {
                          setSettingsOpen(false)
                          void compare(false)
                        }}
                      >
                        {t('settings.apply')}
                      </button>
                    </div>
                  )}
                </div>

                <div className="settings-wrap">
                  <button className="secondary-button" onClick={() => setExportOpen((value) => !value)}>
                    <Download size={16} /> {t('export.title')} <ChevronDown size={15} />
                  </button>
                  {exportOpen && (
                    <div className="export-popover">
                      <button onClick={() => void exportJson()}>
                        <Download size={16} />
                        <span><strong>JSON</strong><small>{t('export.json')}</small></span>
                      </button>
                      <button onClick={() => void exportHtml()}>
                        <FileText size={16} />
                        <span><strong>HTML</strong><small>{t('export.html')}</small></span>
                      </button>
                      <button onClick={() => void exportPdf()}>
                        <FileDown size={16} />
                        <span><strong>PDF</strong><small>{t('export.pdf')}</small></span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className={`comparison-layout mode-${viewMode}`}>
              <div className="document-area">
                {viewMode !== 'new' && renderPane('old')}
                {viewMode !== 'old' && renderPane('new')}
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

      <footer>{t('footer.text')}</footer>
    </div>
  )
}
