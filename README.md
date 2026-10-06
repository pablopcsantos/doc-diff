# Doc Diff

*Read this in other languages: [English](README-en.md)*

---

Aplicativo desktop para comparação lado a lado de documentos e textos, detecção visual de diferenças e navegação entre alterações.

## Estado atual — v0.4

A aplicação oferece:

- interface em **Português (PT-BR), Inglês e Espanhol**;
- comparação de arquivos **DOCX, ODT, RTF, TXT e Markdown (.md)**;
- comparação entre dois textos simples colados diretamente na interface;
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

### Tratamento por formato

**DOCX** recebe a visualização mais rica: o arquivo é renderizado com o `docx-preview`, preservando o máximo possível da paginação, fontes, tabelas, imagens, margens, cabeçalhos e rodapés.

**ODT** tem o conteúdo textual extraído do pacote OpenDocument, incluindo parágrafos, títulos, listas e conteúdo textual de tabelas.

**RTF** é convertido para texto, com tratamento de caracteres Unicode, quebras de linha, tabulações e escapes comuns do formato.

**TXT** e **Markdown** são comparados como texto por linhas, preservando o conteúdo escrito para análise das diferenças.

O modo **Colar texto** permite usar dois campos lado a lado sem criar arquivos antes da comparação.

> O aplicativo não executa OCR. Arquivos compostos apenas por imagens não têm seu texto reconhecido automaticamente.

## Instalação para usuários do Windows

Se você não costuma usar terminal, PowerShell ou GitHub, consulte:

**[Tutorial de instalação para Windows](TUTORIAL-INSTALACAO-WINDOWS.md)**

O tutorial apresenta o processo passo a passo.

## Como usar

1. Abra o Doc Diff.
2. Escolha o idioma no seletor da barra superior.
3. Escolha entre **Arquivos** e **Colar texto**.
4. Em **Arquivos**, selecione ou arraste dois arquivos DOCX, ODT, RTF, TXT ou MD.
5. Em **Colar texto**, cole o conteúdo original e o modificado nos dois campos.
6. Clique em **Comparar documentos** ou **Comparar textos**.
7. Use as visualizações **Original**, **Dividido** e **Modificado**.
8. Navegue pelas diferenças usando o texto destacado, o mini-mapa ou o painel lateral.
9. Ajuste as opções de comparação em **Ignorar**.
10. Use **Exportar** para gerar JSON, HTML ou PDF.
11. Use **Histórico** para reabrir comparações salvas.

## Arquitetura

A interface utiliza **React + TypeScript + Vite**, empacotada com **Electron**.

```text
src/
  components/
    WordDocumentPane.tsx   # visualização paginada de DOCX
    TextDocumentPane.tsx   # visualização de ODT/RTF/TXT/MD e texto colado
    DiffMinimap.tsx        # mini-mapa das alterações
    ChangesSidebar.tsx     # lista e filtros das diferenças
    HistoryDrawer.tsx      # histórico local
    FileDropZone.tsx       # entrada de arquivos

  lib/
    docx.ts                # extração OOXML do Word
    document.ts            # detecção e leitura de DOCX/ODT/RTF/TXT/MD
    diff.ts                # motor de comparação
    renderedDiff.ts        # associação do diff ao documento renderizado
    report.ts              # relatórios HTML/PDF multilíngues
    history.ts             # histórico local

  i18n.tsx                 # PT-BR, inglês e espanhol
  App.tsx                  # fluxo principal

electron/
  main.cjs
  preload.cjs
```

### DOCX

A visualização usa **docx-preview**. O motor de comparação lê o OOXML separadamente e associa as alterações ao HTML renderizado.

### ODT, RTF, TXT e Markdown

Esses formatos passam pela camada `document.ts`, que extrai seu conteúdo textual e o converte para os mesmos blocos utilizados pelo motor de comparação. Isso permite que o mesmo algoritmo e a mesma navegação sejam utilizados para todos os formatos suportados.

### Idiomas

O idioma selecionado é mantido localmente. A interface e os relatórios HTML/PDF acompanham o idioma ativo.

### Histórico

Comparações de arquivos suportados são armazenadas localmente. Comparações de texto colado também podem ser reabertas porque são armazenadas como documentos de texto locais no histórico.

## Desenvolvimento

Instale **Node.js 20 ou superior** e execute:

```bash
npm install
npm run dev
```

Testes:

```bash
npm test
```

Build:

```bash
npm run build
```

Regressão visual:

```bash
npm run test:visual
```

Pacotes para Windows:

```bash
npm run dist:win
```

Os artefatos são gerados em `release/`.

---

Aplicação desktop para comparar documentos e textos lado a lado, localizar diferenças e navegar por alterações de forma visual.

## 👤 Autoria e desenvolvimento

O **Doc Diff** é uma aplicação desktop desenvolvida de forma independente por **Pablo Phillipe Cândido dos Santos**, destinada à comparação visual de documentos e textos. A ferramenta permite comparar arquivos DOCX, ODT, RTF, TXT e Markdown, além de textos colados diretamente na interface, com navegação pelas alterações, histórico local e exportação de relatórios.

O desenvolvimento contou com a utilização de ferramentas de inteligência artificial generativa como recurso auxiliar no processo de desenvolvimento, mantendo-se sob responsabilidade do autor a concepção, implementação, integração e verificação do projeto.

Currículo Lattes: [http://lattes.cnpq.br/9500873674712528](http://lattes.cnpq.br/9500873674712528)
