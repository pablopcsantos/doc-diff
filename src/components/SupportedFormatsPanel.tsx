import { Braces, Code2, FileText, ScrollText } from 'lucide-react'
import { useI18n } from '../i18n'
import { supportedFileGroups } from '../lib/document'

const groups = [
  { key: 'documents', icon: FileText, title: 'formats.documents', description: 'formats.documentsDescription' },
  { key: 'source', icon: Code2, title: 'formats.source', description: 'formats.sourceDescription' },
  { key: 'data', icon: Braces, title: 'formats.data', description: 'formats.dataDescription' },
  { key: 'logs', icon: ScrollText, title: 'formats.logs', description: 'formats.logsDescription' },
] as const

export function SupportedFormatsPanel() {
  const { t } = useI18n()

  return (
    <details className="supported-formats">
      <summary>{t('formats.summary')}</summary>
      <div className="supported-formats-grid">
        {groups.map(({ key, icon: Icon, title, description }) => (
          <section className="format-group" key={key}>
            <div className="format-group-heading">
              <Icon size={17} />
              <div>
                <strong>{t(title)}</strong>
                <p>{t(description)}</p>
              </div>
            </div>
            <div className="format-chips">
              {supportedFileGroups[key].map((extension) => (
                <code key={extension}>{extension}</code>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="format-note">{t('formats.note')}</p>
    </details>
  )
}
