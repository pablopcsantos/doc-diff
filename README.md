# Doc Diff

Aplicativo desktop para comparar dois arquivos `.docx` lado a lado, com interface inspirada em ferramentas modernas de diff de documentos. O processamento é local, sem OCR e sem necessidade de enviar os documentos para um serviço externo.

## Estado atual — v0.2

A aplicação já oferece:

- seleção ou arraste de dois arquivos `.docx`;
- extração local de parágrafos, títulos, listas, células de tabelas, cabeçalhos e rodapés;
- comparação estruturada por blocos;
- destaque por palavra ou caractere;
- identificação de conteúdo adicionado, removido, substituído e movido;
- visualizações **Original**, **Dividido** e **Modificado**;
- renderização do DOCX com layout, fontes, imagens, tabelas, margens, cabeçalhos e rodapés muito mais próximos do Word;
- páginas separadas visualmente, respeitando quebras explícitas e dicas de paginação salvas pelo Word;
- rolagem sincronizada entre os documentos no modo dividido;
- contador da página atualmente visível em cada lado;
- mini-mapa vertical das diferenças em cada documento;
- clique no mini-mapa, no texto destacado ou no painel lateral para navegar diretamente até uma alteração;
- painel lateral com todas as alterações;
- filtros para ignorar diferenças de espaços e de maiúsculas/minúsculas;
- exportação do resultado em JSON;
- tema claro/escuro;
- empacotamento para Windows com Electron Builder.

> O aplicativo não executa OCR. Arquivos escaneados que contenham apenas imagens não terão o texto reconhecido automaticamente.

## Arquitetura

A interface usa **React + TypeScript + Vite**, empacotada com **Electron**.

A comparação textual e a renderização visual são deliberadamente separadas:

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
  main.cjs                 # shell desktop
```

### Renderização fiel ao DOCX

A visualização utiliza **docx-preview**. O arquivo original é renderizado diretamente no navegador interno do Electron, preservando muito mais informações do documento do que a visualização textual usada na primeira versão.

O motor de comparação continua lendo o OOXML separadamente. Depois da renderização, as alterações calculadas pelo motor são associadas aos elementos correspondentes da página e recebem destaque visual sem substituir a formatação original.

### Rolagem sincronizada

No modo **Dividido**, cada documento possui seu próprio contêiner de rolagem. O aplicativo calcula a posição relativa do painel que está sendo movimentado e mantém o outro lado na posição proporcional correspondente.

Ao selecionar uma alteração, o aplicativo tenta centralizar a mesma alteração em ambos os documentos. Para uma adição ou remoção, em que um dos lados não possui o trecho correspondente, o outro painel acompanha a posição proporcional.

### Mini-mapa de alterações

Cada documento possui uma faixa vertical que representa sua extensão completa. Nela aparecem marcadores de:

- adições;
- remoções;
- substituições;
- trechos movidos.

A região atualmente visível também é indicada no mini-mapa. Tanto os marcadores quanto a própria faixa podem ser usados para navegação.

## Executar em desenvolvimento

Requisitos:

- Node.js 20 ou superior;
- npm.

```bash
npm install
npm run dev
```

## Testes

```bash
npm test
```

## Build web

```bash
npm run build
```

## Gerar instalador e versão portátil no Windows

```bash
npm install
npm run dist:win
```

Os artefatos são criados em `release/`.

## Limitações atuais da paginação

A visualização ficou substancialmente mais próxima do Word, mas ainda é uma renderização HTML. O Word utiliza um motor próprio de layout e paginação, portanto não é possível prometer reprodução pixel a pixel em todos os documentos.

A biblioteca consegue respeitar:

- quebras de página manuais;
- mudanças de seção e de tamanho/orientação de página;
- `lastRenderedPageBreak` salvo por editores como o Microsoft Word;
- margens, fontes, tabelas, imagens, cabeçalhos e rodapés em grande parte dos documentos.

Entretanto, a repaginação dinâmica completa do Word ainda não é reproduzida no navegador. Documentos muito complexos podem apresentar pequenas diferenças de quebra de linha ou de página.

## Próximas etapas

1. ampliar a associação de diferenças em documentos com parágrafos repetidos e estruturas muito complexas;
2. suporte específico a notas de rodapé, endnotes e comentários no painel de diferenças;
3. exportação HTML/PDF do relatório;
4. histórico local de comparações;
5. conjunto de documentos de regressão para verificar fidelidade visual;
6. builds automáticos para Windows por GitHub Actions.

## Privacidade

O conteúdo dos arquivos é processado na própria aplicação. O fluxo de comparação não depende de OCR, APIs externas ou upload dos documentos para a nuvem.
