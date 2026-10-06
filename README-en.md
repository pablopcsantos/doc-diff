# Doc Diff

*Leia isto em outros idiomas: [Português](README.md)*

---

Desktop application for side-by-side document and text comparison, visual difference detection, and change navigation.

## 👤 Authorship and development

**Doc Diff** is a desktop application independently developed by **Pablo Phillipe Cândido dos Santos** for visual comparison of documents and text. The tool compares documents, source-code files, text-based data/configuration files, logs, and text pasted directly into the interface, with change navigation, local history, and report export.

Generative artificial intelligence tools were used as auxiliary resources during development, while the author retained responsibility for the project's conception, implementation, integration, and verification.

Lattes CV: [http://lattes.cnpq.br/9500873674712528](http://lattes.cnpq.br/9500873674712528)

## Current status — v0.5

The application provides:

- interface in **Portuguese (PT-BR), English, and Spanish**;
- comparison of **DOCX, ODT, and RTF** documents;
- comparison of **TXT, MD, and Markdown** text/prose files;
- source-code comparison for dozens of common extensions, including **JS, JSX, TS, TSX, PY, JAVA, CS, GO, RS, RB, PHP, SWIFT, KT, SH, PS1, SQL, C, CPP, CSS, HTML, VUE, and SVELTE**;
- data/config comparison for **JSON, XML, YAML, YML, TOML, ENV, INI, CFG, CONF, PROPERTIES, CSV, and TSV**;
- log/output comparison for **LOG, OUT, and ERR**;
- additional acceptance of files identified by the operating system as textual content;
- rejection of content with clear binary-data indicators even when its extension looks textual;
- comparison of two texts pasted directly into the interface;
- comparison between different supported formats;
- structured content-block comparison;
- detection of added, removed, replaced, and moved content;
- word- or character-level highlighting;
- options to ignore extra whitespace and case differences;
- **Original**, **Split**, and **Modified** views;
- synchronized scrolling;
- vertical difference minimap;
- changes sidebar;
- local history and reopening of comparisons;
- export to **JSON**, **HTML**, and **PDF**;
- light/dark theme;
- Windows packaging;
- automated tests and screenshot-based visual regression in GitHub Actions.

## Supported formats

### Documents and prose

`.docx`, `.odt`, `.rtf`, `.txt`, `.md`, `.markdown`

### Source code

`.js`, `.jsx`, `.ts`, `.tsx`, `.py`, `.java`, `.cs`, `.go`, `.rs`, `.rb`, `.php`, `.swift`, `.kt`, `.kts`, `.sh`, `.bash`, `.zsh`, `.ps1`, `.sql`, `.c`, `.h`, `.cpp`, `.hpp`, `.cc`, `.css`, `.scss`, `.sass`, `.less`, `.html`, `.htm`, `.vue`, `.svelte`

### Data and configuration

`.json`, `.xml`, `.yaml`, `.yml`, `.toml`, `.env`, `.ini`, `.cfg`, `.conf`, `.properties`, `.csv`, `.tsv`

### Logs and output

`.log`, `.out`, `.err`

Additional files recognized by the system as text may also be accepted. Binary files are not automatically converted to text.

### Format handling

**DOCX** receives the richest view: the file is rendered with `docx-preview`, preserving pagination, fonts, tables, images, margins, headers, and footers as much as possible.

**ODT** has textual content extracted from the OpenDocument package, including paragraphs, headings, lists, and table text.

**RTF** is converted to text with handling for Unicode characters, line breaks, tabs, and common format escapes.

The remaining text-based formats are compared by lines and characters using the same difference engine, synchronized scrolling, minimap, and changes sidebar.

> The application does not perform OCR. Text in image-only files is not automatically recognized.

## Installation for Windows users

Available tutorials:

- **Português:** [Tutorial-Instalacao-Windows.md](Tutorial-Instalacao-Windows.md)
- **English:** [Tutorial-Installation-Windows.md](Tutorial-Installation-Windows.md)

For normal source installations, prefer `npm ci`, because the project keeps a `package-lock.json` to reproduce the reviewed dependency tree.

## How to use

1. Open Doc Diff.
2. Select the language from the top bar.
3. Choose **Files** or **Paste text**.
4. Under **Files**, select or drag two compatible files.
5. Use **View supported file formats** to inspect categories and extensions directly in the interface.
6. Under **Paste text**, paste original and modified content into the two fields.
7. Click **Compare documents** or **Compare texts**.
8. Use the **Original**, **Split**, and **Modified** views.
9. Navigate differences through highlighted text, the minimap, or the sidebar.
10. Adjust comparison options under **Ignore**.
11. Use **Export** to generate JSON, HTML, or PDF.
12. Use **History** to reopen saved comparisons.

## Architecture

The interface uses **React + TypeScript + Vite** and is packaged with **Electron**.

~~~text
src/
  components/
    WordDocumentPane.tsx        # paginated DOCX view
    TextDocumentPane.tsx        # text-based formats and pasted text
    SupportedFormatsPanel.tsx   # supported-format reference
    DiffMinimap.tsx             # change minimap
    ChangesSidebar.tsx          # differences list and filters
    HistoryDrawer.tsx           # local history
    FileDropZone.tsx            # file input

  lib/
    docx.ts                     # Word OOXML extraction
    document.ts                 # document/text-format detection and reading
    diff.ts                     # comparison engine
    renderedDiff.ts             # maps diffs to rendered documents
    report.ts                   # multilingual HTML/PDF reports
    history.ts                  # local history

  i18n.tsx
  App.tsx

electron/
  main.cjs
  preload.cjs
~~~

## Dependencies and installation security

After **26 vulnerabilities** were identified in the previous dependency tree (7 moderate, 14 high, and 5 critical), development dependencies related to Electron, packaging, and tests were reviewed and updated. The current tree has no high or critical findings in `npm audit`; **8 moderate vulnerabilities** remain, all transitive in the `electron-builder` packaging chain. CI now enforces `npm audit --audit-level=high`.

The project also explicitly declares the required installation scripts for **Electron** and **esbuild** in the `allowScripts` field of `package.json` and keeps `package-lock.json` for reproducible installs. `deprecated` warnings may still appear because of transitive packaging dependencies and do not, by themselves, mean that installation failed.

Do not automatically run `npm audit fix --force`. Check `npm audit` and the installation tutorials first.

## Development

Install **Node.js 20.19 or later**.

~~~bash
npm ci
npm run dev
~~~

Tests:

~~~bash
npm test
~~~

Build:

~~~bash
npm run build
~~~

Visual regression:

~~~bash
npm run test:visual
~~~

Windows packages:

~~~bash
npm run dist:win
~~~

Artifacts are generated in `release/`.

## Planning

Completed features and project planning are documented in the **[Roadmap](Roadmap.md)**.
