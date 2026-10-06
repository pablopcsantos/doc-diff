import { FileText, UploadCloud, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useI18n } from '../i18n'
import { isSupportedFile, supportedAccept } from '../lib/document'

interface Props {
  label: string
  file?: File
  onFile: (file?: File) => void
  onError?: (message?: string) => void
}

export function FileDropZone({ label, file, onFile, onError }: Props) {
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const accept = (candidate?: File) => {
    if (!candidate) return
    if (!isSupportedFile(candidate)) {
      onError?.(t('input.unsupported'))
      return
    }
    onError?.(undefined)
    onFile(candidate)
  }

  return (
    <section
      className={`drop-zone ${dragging ? 'is-dragging' : ''} ${file ? 'has-file' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        accept(event.dataTransfer.files[0])
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={supportedAccept}
        hidden
        onChange={(event) => accept(event.target.files?.[0])}
      />
      {file ? (
        <>
          <div className="drop-icon file"><FileText size={24} /></div>
          <div className="drop-copy">
            <span className="eyebrow">{label}</span>
            <strong>{file.name}</strong>
            <small>{(file.size / 1024).toFixed(1)} KB</small>
          </div>
          <button className="icon-button" title={t('input.remove')} onClick={() => onFile(undefined)}>
            <X size={17} />
          </button>
        </>
      ) : (
        <button className="drop-action" onClick={() => inputRef.current?.click()}>
          <div className="drop-icon"><UploadCloud size={24} /></div>
          <div className="drop-copy">
            <span className="eyebrow">{label}</span>
            <strong>{t('input.drag')}</strong>
            <small>{t('input.click')} · {t('input.supported')}</small>
          </div>
        </button>
      )}
    </section>
  )
}
