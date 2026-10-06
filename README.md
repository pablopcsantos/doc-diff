# Doc Diff

*Read this in other languages: [English](README-en.md)*

---

Aplicação desktop para comparar documentos e textos lado a lado, localizar diferenças e navegar por alterações de forma visual.

## 👤 Autoria e desenvolvimento

O **Doc Diff** é uma aplicação desktop desenvolvida de forma independente por **Pablo Phillipe Cândido dos Santos**, destinada à comparação visual de documentos e textos. A ferramenta permite comparar documentos, arquivos de código-fonte, arquivos textuais de dados/configuração, logs e textos colados diretamente na interface, com navegação pelas alterações, histórico local e exportação de relatórios.

O desenvolvimento contou com a utilização de ferramentas de inteligência artificial generativa como recurso auxiliar no processo de desenvolvimento, mantendo-se sob responsabilidade do autor a concepção, implementação, integração e verificação do projeto.

Currículo Lattes: [http://lattes.cnpq.br/9500873674712528](http://lattes.cnpq.br/9500873674712528)

## Estado atual — v0.5

A aplicação oferece:

- interface em **Português (PT-BR), Inglês e Espanhol**;
- comparação de documentos **DOCX, ODT e RTF**;
- comparação de arquivos de texto e prosa **TXT, MD e Markdown**;
- comparação de código-fonte em dezenas de extensões usuais, incluindo **JS, JSX, TS, TSX, PY, JAVA, CS, GO, RS, RB, PHP, SWIFT, KT, SH, PS1, SQL, C, CPP, CSS, HTML, VUE e SVELTE**;
- comparação de dados e configuração em **JSON, XML, YAML, YML, TOML, ENV, INI, CFG, CONF, PROPERTIES, CSV e TSV**;
- comparação de logs e saídas em **LOG, OUT e ERR**;
- aceitação adicional de arquivos que o sistema operacional identifique como conteúdo textual;
- rejeição de conteúdo com sinais claros de dados binários, mesmo quando a extensão parece textual;
- comparação entre dois textos colados diretamente na interface;
- possibilidade de comparar formatos suportados diferentes entre si;
- comparação estruturada de blocos de conteúdo;
- identificação de conteúdo adicionado, removido, substituído e movido;
- destaque por palavra ou caractere;
- filtros para ignorar espaços extras e diferenças entre maiúsculas/minúsculas;
- visualizações **Original**, **Dividido** e **Modificado**;
- rolagem sincronizada;
- mini-mapa vertical das diferenças;
- painel lateral de alterações;
- histórico local e reabertura de comparações;
- exportação em **JSON**, **HTML** e **PDF**;
- tema claro/escuro;
- empacotamento para Windows;
- testes automatizados e regressão visual por screenshot no GitHub Actions.

## Formatos suportados

### Documentos e prosa

`.docx`, `.odt`, `.rtf`, `.txt`, `.md`, `.markdown`

### Código-fonte

`.js`, `.jsx`, `.ts`, `.tsx`, `.py`, `.java`, `.cs`, `.go`, `.rs`, `.rb`, `.php`, `.swift`, `.kt`, `.kts`, `.sh`, `.bash`, `.zsh`, `.ps1`, `.sql`, `.c`, `.h`, `.cpp`, `.hpp`, `.cc`, `.css`, `.scss`, `.sass`, `.less`, `.html`, `.htm`, `.vue`, `.svelte`

### Dados e configuração

`.json`, `.xml`, `.yaml`, `.yml`, `.toml`, `.env`, `.ini`, `.cfg`, `.conf`, `.properties`, `.csv`, `.tsv`

### Logs e saída

`.log`, `.out`, `.err`

Arquivos adicionais reconhecidos pelo sistema como texto também podem ser aceitos. Arquivos binários não são convertidos automaticamente em texto.

### Tratamento por formato

**DOCX** recebe a visualização mais rica: o arquivo é renderizado com o `docx-preview`, preservando o máximo possível da paginação, fontes, tabelas, imagens, margens, cabeçalhos e rodapés.

**ODT** tem o conteúdo textual extraído do pacote OpenDocument, incluindo parágrafos, títulos, listas e conteúdo textual de tabelas.

**RTF** é convertido para texto, com tratamento de caracteres Unicode, quebras de linha, tabulações e escapes comuns do formato.

Os demais formatos textuais são comparados por linhas e caracteres, usando o mesmo motor de diferenças, rolagem sincronizada, mini-mapa e painel lateral.

> O aplicativo não executa OCR. Arquivos compostos apenas por imagens não têm seu texto reconhecido automaticamente.

## Instalação para usuários do Windows

Tutoriais disponíveis:

- **Português:** [Tutorial-Instalacao-Windows.md](Tutorial-Instalacao-Windows.md)
- **English:** [Tutorial-Installation-Windows.md](Tutorial-Installation-Windows.md)

Para instalações normais a partir do código-fonte, prefira `npm ci`, pois o projeto mantém um `package-lock.json` para reproduzir a árvore de dependências revisada.

## Como usar

1. Abra o Doc Diff.
2. Escolha o idioma no seletor da barra superior.
3. Escolha entre **Arquivos** e **Colar texto**.
4. Em **Arquivos**, selecione ou arraste dois arquivos compatíveis.
5. Use **Ver formatos de arquivo suportados** para consultar as categorias e extensões diretamente na interface.
6. Em **Colar texto**, cole o conteúdo original e o modificado nos dois campos.
7. Clique em **Comparar documentos** ou **Comparar textos**.
8. Use as visualizações **Original**, **Dividido** e **Modificado**.
9. Navegue pelas diferenças usando o texto destacado, o mini-mapa ou o painel lateral.
10. Ajuste as opções de comparação em **Ignorar**.
11. Use **Exportar** para gerar JSON, HTML ou PDF.
12. Use **Histórico** para reabrir comparações salvas.

## Arquitetura

A interface utiliza **React + TypeScript + Vite**, empacotada com **Electron**.

~~~text
src/
  components/
    WordDocumentPane.tsx        # visualização paginada de DOCX
    TextDocumentPane.tsx        # visualização dos formatos textuais e texto colado
    SupportedFormatsPanel.tsx   # referência de formatos aceitos
    DiffMinimap.tsx             # mini-mapa das alterações
    ChangesSidebar.tsx          # lista e filtros das diferenças
    HistoryDrawer.tsx           # histórico local
    FileDropZone.tsx            # entrada de arquivos

  lib/
    docx.ts                     # extração OOXML do Word
    document.ts                 # detecção e leitura de documentos e formatos textuais
    diff.ts                     # motor de comparação
    renderedDiff.ts             # associação do diff ao documento renderizado
    report.ts                   # relatórios HTML/PDF multilíngues
    history.ts                  # histórico local

  i18n.tsx
  App.tsx

electron/
  main.cjs
  preload.cjs
~~~

## Dependências e segurança da instalação

Após a identificação de **26 vulnerabilidades** na árvore anterior (7 moderadas, 14 altas e 5 críticas), as dependências de desenvolvimento relacionadas ao Electron, empacotamento e testes foram revisadas e atualizadas. A árvore atual não apresenta vulnerabilidades altas ou críticas no `npm audit`; permanecem **8 vulnerabilidades moderadas**, todas transitivas na cadeia de empacotamento do `electron-builder`. O CI passa a exigir `npm audit --audit-level=high`.

O projeto também declara explicitamente os scripts de instalação necessários de **Electron** e **esbuild** no campo `allowScripts` do `package.json` e mantém `package-lock.json` para instalações reprodutíveis. Avisos `deprecated` ainda podem aparecer por dependências transitivas do ecossistema de empacotamento e não significam, isoladamente, falha de instalação.

Não execute `npm audit fix --force` automaticamente. Consulte primeiro `npm audit` e os tutoriais de instalação.

## Desenvolvimento

Instale **Node.js 20.19 ou superior**.

~~~bash
npm ci
npm run dev
~~~

Testes:

~~~bash
npm test
~~~

Build:

~~~bash
npm run build
~~~

Regressão visual:

~~~bash
npm run test:visual
~~~

Pacotes para Windows:

~~~bash
npm run dist:win
~~~

Os artefatos são gerados em `release/`.

## Planejamento

O histórico de funcionalidades concluídas e o planejamento do projeto estão em **[Roadmap](Roadmap.md)**.
