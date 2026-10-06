# Tutorial de instalação do Doc Diff no Windows

Este guia foi escrito para quem não está acostumado a trabalhar com terminal, GitHub ou ferramentas de programação. Os passos podem ser seguidos copiando e colando os comandos indicados.

## Índice

1. [O que será instalado](#1-o-que-será-instalado)
2. [Instalar o Node.js](#2-instalar-o-nodejs)
3. [Baixar o Doc Diff](#3-baixar-o-doc-diff)
4. [Abrir a pasta do projeto](#4-abrir-a-pasta-do-projeto)
5. [Abrir o terminal na pasta correta](#5-abrir-o-terminal-na-pasta-correta)
6. [Instalar as dependências](#6-instalar-as-dependências)
7. [Abrir o Doc Diff](#7-abrir-o-doc-diff)
8. [Como abrir novamente depois](#8-como-abrir-novamente-depois)
9. [Gerar um aplicativo para Windows](#9-gerar-um-aplicativo-para-windows)
10. [Problemas comuns](#10-problemas-comuns)

## 1. O que será instalado

Para executar o projeto a partir do código-fonte, você precisará de:

- **Node.js 20 ou superior**, que também instala o npm;
- os arquivos do **Doc Diff**, baixados do GitHub.

Você **não precisa aprender programação** para seguir este procedimento.

> Os comandos apresentados neste tutorial devem ser executados somente depois de abrir o terminal na pasta do Doc Diff, conforme explicado abaixo.

## 2. Instalar o Node.js

### Passo 1 — acessar o site

Abra seu navegador e entre no site oficial do Node.js:

https://nodejs.org/

### Passo 2 — baixar a versão LTS

Na página, escolha a versão **LTS**. Para este projeto, utilize o **Node.js 20 ou superior**.

### Passo 3 — executar o instalador

Abra o arquivo baixado e avance pelas telas do instalador. Para uma instalação comum, você pode manter as opções padrão.

Ao terminar, feche o instalador.

### Passo 4 — confirmar a instalação

Abra o menu **Iniciar** do Windows, digite:

```text
PowerShell
```

Abra o **Windows PowerShell**.

Digite:

```powershell
node --version
```

Pressione **Enter**.

Deve aparecer algo semelhante a:

```text
v20.x.x
```

Agora digite:

```powershell
npm --version
```

Se os dois comandos exibirem números de versão, esta etapa está concluída.

Se o Windows disser que `node` ou `npm` não foi reconhecido, feche todas as janelas do PowerShell e abra uma nova. Se ainda não funcionar, reinicie o computador e tente novamente.

## 3. Baixar o Doc Diff

Você não precisa usar comandos do Git para baixar o projeto.

### Passo 1

Acesse a página do repositório:

https://github.com/pablopcdossantos2-sys/doc-diff

### Passo 2

Clique no botão verde **Code**.

### Passo 3

Clique em **Download ZIP**.

### Passo 4

Quando o download terminar, abra a pasta **Downloads** do Windows.

Você encontrará um arquivo semelhante a:

```text
doc-diff-main.zip
```

### Passo 5

Clique com o botão direito no arquivo e escolha **Extrair Tudo...**.

Confirme a pasta de destino e clique em **Extrair**.

Será criada uma pasta normalmente chamada:

```text
doc-diff-main
```

## 4. Abrir a pasta do projeto

Abra a pasta extraída.

É importante estar na pasta que contém arquivos como:

```text
package.json
README.md
vite.config.ts
```

Se você abriu `doc-diff-main` e esses arquivos estão visíveis, está no local correto.

## 5. Abrir o terminal na pasta correta

Esta é a etapa que costuma causar mais dúvidas, portanto não é necessário digitar manualmente o caminho da pasta.

### Método recomendado no Windows

Com a pasta do Doc Diff aberta no **Explorador de Arquivos**:

1. clique uma vez na barra de endereço, na parte superior da janela;
2. apague o texto que ficou selecionado;
3. digite:

```text
powershell
```

4. pressione **Enter**.

Uma janela do PowerShell será aberta diretamente na pasta do projeto.

O começo da linha deverá se parecer com:

```text
PS C:\Users\SeuNome\Downloads\doc-diff-main>
```

O caminho exato pode ser diferente. Isso é normal.

## 6. Instalar as dependências

Na janela do PowerShell aberta no passo anterior, copie este comando:

```powershell
npm install
```

Cole no PowerShell e pressione **Enter**.

Na primeira execução, o npm precisará baixar as bibliotecas utilizadas pelo programa. Portanto, mantenha a conexão com a internet e aguarde até o comando terminar.

É normal aparecer bastante texto na tela.

Quando o PowerShell voltar a mostrar uma linha iniciada por `PS`, a instalação terminou.

> Você normalmente só precisa executar `npm install` na primeira instalação ou quando as dependências do projeto forem alteradas.

## 7. Abrir o Doc Diff

Ainda no PowerShell, execute:

```powershell
npm run dev
```

Aguarde alguns segundos.

A janela do **Doc Diff** deverá ser aberta.

Depois disso:

1. escolha o documento original;
2. escolha o documento modificado;
3. clique em **Comparar documentos**;
4. navegue pelas alterações usando o texto destacado, o mini-mapa ou o painel lateral.

### Não feche o PowerShell enquanto estiver usando esta execução

A janela do terminal iniciou o programa. Se ela for fechada, o Doc Diff também poderá ser encerrado.

Para encerrar pelo terminal, volte ao PowerShell e pressione:

```text
Ctrl + C
```

Se o PowerShell perguntar se deseja terminar o processo, confirme.

## 8. Como abrir novamente depois

Você não precisa repetir toda a instalação.

Abra novamente a pasta do projeto e, na barra de endereço do Explorador de Arquivos, digite:

```text
powershell
```

Pressione **Enter**.

Depois execute:

```powershell
npm run dev
```

O Doc Diff será iniciado novamente.

## 9. Gerar um aplicativo para Windows

Se você quiser criar os pacotes do programa para Windows, abra o PowerShell na pasta do projeto e execute:

```powershell
npm run dist:win
```

Esse processo demora mais que a inicialização normal.

Quando terminar, procure a pasta:

```text
release
```

dentro da pasta do projeto. Os artefatos gerados para Windows estarão nela.

## 10. Problemas comuns

### “node não é reconhecido”

Exemplo:

```text
'node' não é reconhecido...
```

O Windows não encontrou o Node.js. Confirme que ele foi instalado, feche o PowerShell, abra-o novamente e repita o teste:

```powershell
node --version
```

Se necessário, reinicie o Windows.

### “npm não é reconhecido”

Faça o mesmo procedimento anterior e confirme que instalou o Node.js pelo instalador oficial.

Teste:

```powershell
npm --version
```

### O comando foi executado na pasta errada

Se o npm informar que não encontrou `package.json`, provavelmente o PowerShell foi aberto em outra pasta.

Feche-o e volte à pasta que contém o arquivo `package.json`. Depois utilize novamente o procedimento da barra de endereço:

```text
powershell
```

### O PowerShell bloqueou a execução do npm

Em algumas instalações do Windows, o PowerShell pode exibir uma mensagem informando que a execução de scripts está desabilitada.

Sem alterar permanentemente a política de segurança do Windows, tente executar o npm desta forma:

```powershell
npm.cmd install
```

e, para abrir o programa:

```powershell
npm.cmd run dev
```

### A instalação parece ter parado

O primeiro `npm install` pode levar alguns minutos. Aguarde enquanto houver atividade de rede ou novas mensagens no terminal.

Se aparecer uma mensagem de erro, leia as últimas linhas: normalmente é nelas que está a causa do problema.

### O programa não abriu

Confirme primeiro se o terminal mostrou algum erro.

Em seguida, execute:

```powershell
npm run dev
```

novamente e mantenha o PowerShell aberto para conseguir ler qualquer mensagem exibida.

## Atualizações do projeto

Como o projeto continua evoluindo, os passos de instalação podem mudar. Consulte também o [README](README.md) e o [Roadmap](Roadmap.md) presentes no repositório.
