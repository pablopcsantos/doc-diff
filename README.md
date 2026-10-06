# Doc Diff

Aplicativo desktop para comparar dois arquivos `.docx` lado a lado, com interface visual para localizar, revisar e navegar pelas diferenças entre documentos Word.

## Estado atual — v0.3

A aplicação oferece:

- seleção ou arraste de dois arquivos `.docx`;
- comparação estruturada de parágrafos, títulos, listas, tabelas, cabeçalhos e rodapés;
- comparação de notas de rodapé, notas finais e comentários do Word;
- destaque por palavra ou caractere;
- identificação de conteúdo adicionado, removido, substituído e movido;
- associação mais estável de diferenças quando há parágrafos repetidos;
- visualizações **Original**, **Dividido** e **Modificado**;
- renderização do DOCX preservando layout, fontes, imagens, tabelas, margens, cabeçalhos e rodapés;
- páginas separadas visualmente;
- rolagem sincronizada entre os documentos no modo dividido;
- contador da página atualmente visível em cada lado;
- mini-mapa vertical das diferenças em cada documento;
- navegação por clique no mini-mapa, no texto destacado ou no painel lateral;
- filtros no painel lateral para separar alterações do texto e anotações;
- filtros para ignorar espaços extras e diferenças entre maiúsculas/minúsculas;
- exportação em **JSON**, **HTML** e **PDF**;
- histórico local das comparações;
- reabertura de comparações anteriores diretamente pelo histórico;
- tema claro/escuro;
- empacotamento para Windows com Electron Builder;
- validação automática por GitHub Actions;
- geração automática de instaladores/versões portáteis para Windows por workflow e publicação em releases versionadas.

> O aplicativo não executa OCR. Arquivos escaneados que contenham apenas imagens não terão o texto reconhecido automaticamente.

## Instalação para usuários do Windows

Se você não costuma usar terminal, PowerShell ou GitHub, consulte o tutorial passo a passo:

**[Tutorial de instalação para Windows](TUTORIAL-INSTALACAO-WINDOWS.md)**

O tutorial explica desde a instalação dos programas necessários até a abertura do Doc Diff, indicando exatamente onde clicar e quais comandos copiar e colar.

## Como usar

1. Abra o Doc Diff.
2. Selecione ou arraste o documento original para **Documento original**.
3. Selecione ou arraste a versão alterada para **Documento modificado**.
4. Clique em **Comparar documentos**.
5. Use as visualizações **Original**, **Dividido** e **Modificado**.
6. Navegue pelas diferenças usando o texto destacado, o mini-mapa ou o painel lateral.
7. Use os filtros **Todas**, **Texto** e **Anotações** no painel de diferenças quando necessário.
8. No modo **Dividido**, a rolagem dos documentos é sincronizada.
9. Use **Exportar** para gerar JSON, HTML ou PDF.
10. Use **Histórico** para reabrir comparações recentes.

## Arquitetura

A interface usa **React + TypeScript + Vite**, empacotada com **Electron**.

```text
src/
  components/
    WordDocumentPane.tsx   # página Word, rolagem, navegação e mini-mapa
    DiffMinimap.tsx        # mapa vertical das alterações
    ChangesSidebar.tsx     # diferenças, notas e comentários
    HistoryDrawer.tsx      # histórico local e reabertura
    FileDropZone.tsx       # entrada dos documentos

  lib/
    docx.ts                # extração OOXML e estruturas avançadas do Word
    diff.ts                # alinhamento e classificação das diferenças
    renderedDiff.ts        # associação entre diff semântico e HTML renderizado
    report.ts              # relatórios HTML/PDF
    history.ts             # armazenamento local de comparações

  App.tsx                  # fluxo principal

electron/
  main.cjs                 # aplicação desktop e geração de PDF
  preload.cjs              # ponte segura entre interface e Electron
```

### Renderização do DOCX

A visualização utiliza **docx-preview**. O arquivo é renderizado no navegador interno do Electron para preservar as características visuais disponíveis no documento.

O motor de comparação lê o OOXML separadamente. Depois da renderização, as alterações calculadas são associadas aos elementos correspondentes das páginas e recebem destaque visual sem substituir sua formatação.

### Associação de diferenças

A associação dos blocos ao documento renderizado segue a ordem real dos blocos no arquivo. Elementos inalterados também participam do alinhamento interno, o que reduz associações incorretas quando o mesmo parágrafo aparece várias vezes no documento.

### Notas e comentários

Notas de rodapé, notas finais e comentários são extraídos do pacote DOCX e comparados como estruturas próprias. O painel lateral identifica esses itens e permite filtrá-los separadamente das alterações do corpo do documento.

### Histórico

As comparações recentes são armazenadas localmente no aplicativo. O histórico mantém os dois arquivos utilizados, as opções de comparação e as estatísticas necessárias para que uma comparação possa ser reaberta posteriormente.

### Relatórios

A opção **Exportar** oferece:

- **JSON** — dados estruturados;
- **HTML** — relatório visual independente;
- **PDF** — relatório formatado para compartilhamento.

No aplicativo Electron, o PDF é gerado diretamente pelo processo desktop.

## Desenvolvimento

Para trabalhar no código-fonte, instale **Node.js 20 ou superior**. O npm é instalado juntamente com o Node.js.

Instale as dependências:

```bash
npm install
```

Inicie o ambiente de desenvolvimento:

```bash
npm run dev
```

Execute os testes:

```bash
npm test
```

Gere o build da interface:

```bash
npm run build
```

Gere os pacotes para Windows:

```bash
npm run dist:win
```

Os artefatos são criados em `release/`.

### Build automático para Windows

O workflow **Windows build** pode ser executado manualmente pelo GitHub Actions. Tags iniciadas por `v` também acionam a geração dos pacotes e publicam os arquivos produzidos na release correspondente.

## Planejamento

O histórico das funcionalidades concluídas e as propostas para as próximas versões estão em **[Roadmap](Roadmap.md)**.
