# Roadmap — Doc Diff

Este documento concentra o planejamento funcional do Doc Diff. Itens concluídos permanecem registrados para facilitar o acompanhamento da evolução do projeto.

## Legenda

- [x] concluído
- [ ] planejado

## Comparação de documentos

- [x] Selecionar ou arrastar dois arquivos `.docx`.
- [x] Comparar conteúdo estruturado por blocos.
- [x] Identificar conteúdo adicionado, removido e substituído.
- [x] Detectar trechos movidos.
- [x] Comparar diferenças em nível de palavra.
- [x] Comparar diferenças em nível de caractere.
- [x] Ignorar espaços extras opcionalmente.
- [x] Ignorar diferenças entre maiúsculas e minúsculas opcionalmente.
- [ ] Aprimorar a associação de diferenças em documentos com muitos parágrafos repetidos ou estruturas muito complexas.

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
- [ ] Criar testes de regressão visual com documentos representativos para acompanhar a fidelidade da renderização.

## Estruturas avançadas do Word

- [x] Extrair cabeçalhos e rodapés para a comparação.
- [x] Trabalhar com conteúdo textual de tabelas.
- [ ] Aprimorar o tratamento de notas de rodapé.
- [ ] Adicionar suporte específico a endnotes.
- [ ] Adicionar suporte específico a comentários no painel de diferenças.

## Relatórios e histórico

- [x] Exportar os dados da comparação em JSON.
- [ ] Exportar relatório em HTML.
- [ ] Exportar relatório em PDF.
- [ ] Criar histórico local de comparações.
- [ ] Permitir reabrir uma comparação armazenada no histórico.

## Aplicativo e distribuição

- [x] Empacotar a aplicação desktop com Electron.
- [x] Disponibilizar geração local dos pacotes para Windows com Electron Builder.
- [x] Executar testes e build automaticamente no GitHub Actions.
- [ ] Gerar automaticamente os pacotes para Windows pelo GitHub Actions.
- [ ] Publicar artefatos de instalação/versão portátil associados às versões do projeto.

## Qualidade

- [x] Manter testes automatizados do motor de comparação.
- [x] Validar testes e build a cada atualização da branch principal por CI.
- [ ] Ampliar a suíte de testes com documentos DOCX de diferentes níveis de complexidade.
- [ ] Criar testes específicos para sincronização, navegação e associação visual das diferenças.
