# Doc Diff

Aplicativo desktop para comparar dois arquivos `.docx` lado a lado, com uma interface inspirada em ferramentas modernas de diff de documentos — sem OCR e sem necessidade de enviar os arquivos para um serviço externo.

## Estado atual

A versão inicial (`v0.1`) implementa o núcleo do MVP:

- seleção ou arraste de dois arquivos `.docx`;
- extração local de parágrafos, títulos, listas, células de tabelas, cabeçalhos e rodapés;
- comparação estruturada por blocos;
- destaque por palavra ou caractere;
- identificação de conteúdo adicionado, removido, substituído e movido;
- visualização `Original`, `Dividido` e `Modificado`;
- painel lateral navegável com todas as alterações;
- filtros para ignorar diferenças de espaços e de maiúsculas/minúsculas;
- exportação do resultado em JSON;
- tema claro/escuro;
- empacotamento como aplicativo Windows via Electron Builder.

> O processamento ocorre localmente na máquina. Não há OCR nesta fase do projeto.

## Arquitetura

A interface usa **React + TypeScript + Vite**, empacotada com **Electron**. O projeto anterior em Python foi usado como referência conceitual para separar extração estruturada, comparação e apresentação das diferenças. A implementação atual foi reescrita em TypeScript para manter o MVP em uma única stack.

```text
src/
  components/        # componentes de interface
  lib/docx.ts        # leitura do OOXML interno do DOCX
  lib/diff.ts        # alinhamento e classificação das diferenças
  App.tsx            # fluxo principal e estado da aplicação
electron/
  main.cjs           # shell desktop
```

## Executar em desenvolvimento

Requisitos: Node.js 20+ e npm.

```bash
npm install
npm run dev
```

## Testes

```bash
npm test
```

## Build

```bash
npm run build
```

## Gerar instalador e versão portátil no Windows

```bash
npm install
npm run dist:win
```

Os artefatos são criados em `release/`.

## Limitações conhecidas do MVP

A visualização preserva a estrutura textual essencial, mas ainda não busca reproduzir pixel a pixel a paginação e todos os estilos do Microsoft Word. Elementos como caixas de texto, SmartArt, notas de rodapé, equações e alterações controladas do Word exigirão tratamento específico em fases posteriores.

## Próximas etapas

1. visualização com maior fidelidade ao layout do Word e paginação;
2. sincronização de rolagem entre os dois painéis;
3. exportação HTML/PDF do relatório;
4. suporte ampliado a tabelas mescladas, notas de rodapé e comentários;
5. histórico local de comparações;
6. testes com documentos reais;
7. GitHub Actions para gerar builds do Windows.

## Privacidade

O aplicativo não depende de OCR nem de serviços de nuvem para realizar a comparação. Os arquivos são processados localmente.
