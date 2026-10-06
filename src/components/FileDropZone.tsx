import { FileText, UploadCloud, X } from 'lucide-react'
import { useRef, useState } from 'react'

interface Props {
  label: string
  file?: File
  onFile: (file?: File) => void
}

export function FileDropZone({ label, file, onFile }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const accept = (candidate?: File) => {
    if (!candidate) return
    if (!candidate.name.toLowerCase().endsWith('.docx')) return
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
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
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
          <button className="icon-button" title="Remover arquivo" onClick={() => onFile(undefined)}>
            <X size={17} />
          </button>
        </>
      ) : (
        <button className="drop-action" onClick={() => inputRef.current?.click()}>
          <div className="drop-icon"><UploadCloud size={24} /></div>
          <div className="drop-copy">
            <span className="eyebrow">{label}</span>
            <strong>Arraste um .docx aqui</strong>
            <small>ou clique para selecionar</small>
          </div>
        </button>
      )}
    </section>
  )
}
