import { describe, expect, it } from 'vitest'
import { translate } from './i18n'

describe('translate', () => {
  it('provides the main comparison action in all three languages', () => {
    expect(translate('pt-BR', 'compare.files')).toBe('Comparar documentos')
    expect(translate('en', 'compare.files')).toBe('Compare documents')
    expect(translate('es', 'compare.files')).toBe('Comparar documentos')
  })

  it('interpolates values', () => {
    expect(translate('en', 'summary.changes', { count: 7 })).toBe('7 changes found')
    expect(translate('es', 'view.of', { current: 2, total: 5 })).toBe('2 de 5')
  })
})
