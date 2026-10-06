/**
 * Doc Diff
 * Aplicação desktop desenvolvida de forma independente por Pablo Phillipe Cândido dos Santos para comparação visual de documentos e textos.
 * Generative AI tools were used as auxiliary development resources; conception, implementation, integration, and verification remain the author's responsibility.
 * Currículo Lattes: http://lattes.cnpq.br/9500873674712528
 */

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { I18nProvider } from './i18n'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </React.StrictMode>,
)
