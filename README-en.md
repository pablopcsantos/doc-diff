# Doc Diff

*Leia isto em outros idiomas: [Português](README.md)*

---

Desktop application for side-by-side document and text comparison, visual difference detection, and change navigation.

## 👤 Authorship and development

**Doc Diff** is a desktop application independently developed by **Pablo Phillipe Cândido dos Santos** for visual comparison of documents and text. It supports DOCX, ODT, RTF, TXT, and Markdown files as well as text pasted directly into the interface, with change navigation, local history, and report export.

Generative artificial intelligence tools were used as auxiliary resources during development, while the author retained responsibility for the project's conception, implementation, integration, and verification.

Lattes CV: [http://lattes.cnpq.br/9500873674712528](http://lattes.cnpq.br/9500873674712528)

## Current status — v0.4

The application provides:

- interface in **Portuguese (PT-BR), English, and Spanish**;
- comparison of **DOCX, ODT, RTF, TXT, and Markdown (.md)** files;
- comparison of two plain-text inputs pasted directly into the interface;
- comparison between different supported formats;
- structured comparison of content blocks;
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

### Format handling

**DOCX** receives the richest view: the file is rendered with `docx-preview`, preserving pagination, fonts, tables, images, margins, headers, and footers as much as possible.

**ODT** has textual content extracted from the OpenDocument package, including paragraphs, headings, lists, and table text.

**RTF** is converted to text with handling for Unicode characters, line breaks, tabs, and common format escapes.

**TXT** and **Markdown** are compared as line-based text while preserving written content for difference analysis.

**Paste text** mode provides two side-by-side fields without requiring files to be created beforehand.

> The application does not perform OCR. Text in image-only files is not automatically recognized.

## Installation for Windows users

If you are not used to terminals, PowerShell, or GitHub, see:

**[Windows installation tutorial (Portuguese)](TUTORIAL-INSTALACAO-WINDOWS.md)**

The tutorial presents the process step by step.

## How to use

1. Open Doc Diff.
2. Select the language from the top-bar selector.
3. Choose **Files** or **Paste text**.
4. Under **Files**, select or drag two DOCX, ODT, RTF, TXT, or MD files.
5. Under **Paste text**, paste the original and modified content into the two fields.
6. Click **Compare documents** or **Compare texts**.
7. Use the **Original**, **Split**, and **Modified** views.
8. Navigate differences through highlighted text, the minimap, or the sidebar.
9. Adjust comparison options under **Ignore**.
10. Use **Export** to generate JSON, HTML, or PDF.
11. Use **History** to reopen saved comparisons.

## Architecture

The interface uses **React + TypeScript + Vite** and is packaged with **Electron**.

```text
src/
  components/
    WordDocumentPane.tsx   # paginated DOCX view
    TextDocumentPane.tsx   # ODT/RTF/TXT/MD and pasted-text view
    DiffMinimap.tsx        # changes minimap
    ChangesSidebar.tsx     # differences list and filters
    HistoryDrawer.tsx      # local history
    FileDropZone.tsx       # file input

  lib/
    docx.ts                # Word OOXML extraction
    document.ts            # DOCX/ODT/RTF/TXT/MD detection and reading
    diff.ts                # comparison engine
    renderedDiff.ts        # maps diffs to rendered documents
    report.ts              # multilingual HTML/PDF reports
    history.ts             # local history

  i18n.tsx                 # PT-BR, English, and Spanish
  App.tsx                  # main application flow

electron/
  main.cjs
  preload.cjs
```

### DOCX

The view uses **docx-preview**. The comparison engine reads OOXML separately and maps changes to the rendered HTML.

### ODT, RTF, TXT, and Markdown

These formats go through `document.ts`, which extracts textual content and converts it into the same blocks used by the comparison engine. This allows the same algorithm and navigation model to be used across all supported formats.

### Languages

The selected language is stored locally. The interface and HTML/PDF reports follow the active language.

### History

Supported-file comparisons are stored locally. Pasted-text comparisons can also be reopened because they are stored as local text documents in history.

## Development

Install **Node.js 20 or later** and run:

```bash
npm install
npm run dev
```

Tests:

```bash
npm test
```

Build:

```bash
npm run build
```

Visual regression:

```bash
npm run test:visual
```

Windows packages:

```bash
npm run dist:win
```

Artifacts are generated in `release/`.

## Planning

Completed features and project planning are documented in the **[Roadmap](Roadmap.md)**.
