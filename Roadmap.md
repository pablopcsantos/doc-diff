# Roadmap — Doc Diff

Este documento concentra o planejamento funcional do Doc Diff. Itens concluídos permanecem registrados para facilitar o acompanhamento da evolução do projeto.

## Legenda

- [x] concluído
- [ ] planejado

## Comparação de documentos

- [x] Disponibilizar a interface em **PT-BR, inglês e espanhol**.
- [x] Permitir comparação direta de dois textos colados lado a lado.
- [x] Aceitar arquivos **DOCX, ODT, RTF, TXT e Markdown (.md)**.
- [x] Ampliar a comparação para arquivos textuais de **código-fonte**, **dados/configuração** e **logs/saída**.
- [x] Aceitar arquivos adicionais reconhecidos pelo sistema como texto e rejeitar conteúdo com sinais claros de dados binários.
- [x] Exibir na interface uma referência agrupada dos formatos suportados.
- [x] Permitir comparação entre formatos suportados diferentes, quando o conteúdo textual puder ser extraído.

- [x] Selecionar ou arrastar dois arquivos `.docx`.
- [x] Comparar conteúdo estruturado por blocos.
- [x] Identificar conteúdo adicionado, removido e substituído.
- [x] Detectar trechos movidos.
- [x] Comparar diferenças em nível de palavra.
- [x] Comparar diferenças em nível de caractere.
- [x] Ignorar espaços extras opcionalmente.
- [x] Ignorar diferenças entre maiúsculas e minúsculas opcionalmente.
- [x] Aprimorar a associação de diferenças em documentos com muitos parágrafos repetidos ou estruturas muito complexas.

## Visualização e navegação

- [x] Renderizar arquivos DOCX preservando características de layout e formatação.
- [x] Exibir páginas individualmente.
- [x] Disponibilizar modos **Original**, **Dividido** e **Modificado**.
- [x] Sincronizar a rolagem dos documentos no modo dividido.
- [x] Exibir a página atualmente visível em cada documento.
- [x] Destacar alterações diretamente no documento renderizado.
- [x] Navegar pelas alterações a partir do texto destacado.
- [x] Exibir painel lateral de alterações.
- [x] Navegar pelas alterações a partir do painel lateral.
- [x] Exibir mini-mapa vertical das diferenças.
- [x] Indicar no mini-mapa a região atualmente visível.
- [x] Permitir navegação por clique no mini-mapa.
- [x] Disponibilizar tema claro e escuro.
- [x] Criar testes de regressão visual por captura de tela com documentos DOCX representativos para acompanhar fidelidade de layout entre versões.

## Estruturas avançadas do Word

- [x] Extrair cabeçalhos e rodapés para a comparação.
- [x] Trabalhar com conteúdo textual de tabelas.
- [x] Aprimorar o tratamento de notas de rodapé.
- [x] Adicionar suporte específico a endnotes.
- [x] Adicionar suporte específico a comentários no painel de diferenças.

## Relatórios e histórico

- [x] Exportar os dados da comparação em JSON.
- [x] Exportar relatório em HTML.
- [x] Exportar relatório em PDF.
- [x] Criar histórico local de comparações.
- [x] Permitir reabrir uma comparação armazenada no histórico.

## Aplicativo e distribuição

- [x] Manter tutorial de instalação para Windows em português e inglês, com nomes padronizados.
- [x] Registrar um lockfile de dependências para instalações reprodutíveis.
- [x] Revisar e atualizar dependências vulneráveis identificadas pelo npm.
- [x] Declarar explicitamente os scripts de instalação permitidos para Electron e esbuild.

- [x] Empacotar a aplicação desktop com Electron.
- [x] Disponibilizar geração local dos pacotes para Windows com Electron Builder.
- [x] Executar testes e build automaticamente no GitHub Actions.
- [x] Gerar automaticamente os pacotes para Windows pelo GitHub Actions.
- [x] Publicar artefatos de instalação/versão portátil associados às versões do projeto.

## Qualidade

- [x] Manter testes automatizados do motor de comparação.
- [x] Validar testes e build a cada atualização da branch principal por CI.
- [x] Ampliar a suíte de testes com documentos e estruturas de diferentes níveis de complexidade.
- [x] Criar testes específicos para sincronização, navegação e associação visual das diferenças.

## Estado do ciclo

Todas as pendências registradas neste ciclo do Roadmap foram concluídas, incluindo internacionalização, texto colado, ampliação dos formatos textuais suportados e revisão da instalação/dependências. Novas funcionalidades e melhorias deverão ser adicionadas como novos itens de planejamento.
