# Doc Diff

Aplicativo desktop para comparar dois arquivos `.docx` lado a lado, com interface visual para localizar, revisar e navegar pelas diferenças entre documentos Word.

## Estado atual — v0.2

A aplicação oferece:

- seleção ou arraste de dois arquivos `.docx`;
- extração de parágrafos, títulos, listas, células de tabelas, cabeçalhos e rodapés;
- comparação estruturada por blocos;
- destaque por palavra ou caractere;
- identificação de conteúdo adicionado, removido, substituído e movido;
- visualizações **Original**, **Dividido** e **Modificado**;
- renderização do DOCX preservando layout, fontes, imagens, tabelas, margens, cabeçalhos e rodapés;
- páginas separadas visualmente, respeitando quebras explícitas e informações de paginação disponíveis no arquivo;
- rolagem sincronizada entre os documentos no modo dividido;
- contador da página atualmente visível em cada lado;
- mini-mapa vertical das diferenças em cada documento;
- navegação por clique no mini-mapa, no texto destacado ou no painel lateral;
- painel lateral com todas as alterações;
- filtros para ignorar diferenças de espaços e de maiúsculas/minúsculas;
- exportação do resultado em JSON;
- tema claro/escuro;
- empacotamento para Windows com Electron Builder.

> O aplicativo não executa OCR. Arquivos escaneados que contenham apenas imagens não terão o texto reconhecido automaticamente.

## Instalação para usuários do Windows

Se você não costuma usar terminal, PowerShell ou GitHub, consulte o tutorial passo a passo:

**[Tutorial de instalação para Windows](TUTORIAL-INSTALACAO-WINDOWS.md)**

O tutorial explica desde a instalação dos programas necessários até a abertura do Doc Diff, indicando exatamente onde clicar e quais comandos copiar e colar.

## Como usar

1. Abra o Doc Diff.
2. Selecione ou arraste o documento original para o campo **Documento original**.
3. Selecione ou arraste a versão alterada para **Documento modificado**.
4. Clique em **Comparar documentos**.
5. Use as visualizações **Original**, **Dividido** e **Modificado** conforme necessário.
6. Clique nas diferenças destacadas, no mini-mapa ou no painel lateral para navegar pelas alterações.
7. No modo **Dividido**, a rolagem dos documentos é sincronizada.
8. Se desejar guardar os dados da comparação, utilize **Exportar JSON**.

## Arquitetura

A interface usa **React + TypeScript + Vite**, empacotada com **Electron**.

```text
src/
  components/
    WordDocumentPane.tsx   # página Word, scroll, navegação e mini-mapa
    DiffMinimap.tsx        # mapa vertical das alterações
    ChangesSidebar.tsx     # lista de diferenças
    FileDropZone.tsx       # entrada dos documentos

  lib/
    docx.ts                # extração OOXML para o motor de comparação
    diff.ts                # alinhamento e classificação das diferenças
    renderedDiff.ts        # liga o diff semântico ao HTML renderizado

  App.tsx                  # fluxo principal e sincronização dos dois lados

electron/
  main.cjs                 # aplicação desktop
```

### Renderização do DOCX

A visualização utiliza **docx-preview**. O arquivo é renderizado no navegador interno do Electron para preservar as características visuais disponíveis no documento.

O motor de comparação lê o OOXML separadamente. Depois da renderização, as alterações calculadas são associadas aos elementos correspondentes das páginas e recebem destaque visual sem substituir sua formatação.

### Rolagem sincronizada

No modo **Dividido**, cada documento possui seu próprio contêiner de rolagem. A posição relativa do painel movimentado é usada para manter o outro documento na posição proporcional correspondente.

Ao selecionar uma alteração, o aplicativo procura centralizar o trecho correspondente nos dois documentos. Em adições ou remoções sem conteúdo equivalente em um dos lados, o outro painel acompanha a posição proporcional.

### Mini-mapa de alterações

Cada documento possui uma faixa vertical representando sua extensão. Nela aparecem marcadores de:

- adições;
- remoções;
- substituições;
- trechos movidos.

A região atualmente visível também é indicada. Os marcadores e a própria faixa podem ser usados para navegação.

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

## Planejamento

O histórico das funcionalidades concluídas e as propostas para as próximas versões estão em **[Roadmap](Roadmap.md)**.
