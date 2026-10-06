# Tutorial de instalação do Doc Diff no Windows

*Read this tutorial in English: [Tutorial-Installation-Windows.md](Tutorial-Installation-Windows.md)*

Este guia foi escrito para quem não está acostumado a trabalhar com terminal, GitHub ou ferramentas de programação. Os passos podem ser seguidos copiando e colando os comandos indicados.

## Índice

1. O que será instalado
2. Instalar o Node.js
3. Baixar o Doc Diff
4. Abrir a pasta do projeto
5. Abrir o PowerShell na pasta correta
6. Instalar as dependências
7. Entender avisos do npm
8. Abrir o Doc Diff
9. Como abrir novamente depois
10. Gerar o programa para Windows
11. Problemas comuns

## 1. O que será instalado

Para executar o projeto a partir do código-fonte, você precisa de:

- **Node.js 20.19 ou superior**, que também instala o npm;
- os arquivos do **Doc Diff**, baixados do GitHub.

Você não precisa instalar Git e não precisa saber programar para seguir este procedimento.

## 2. Instalar o Node.js

1. Abra o site oficial: <https://nodejs.org/>.
2. Baixe uma versão **LTS** do Node.js, versão 20 ou superior.
3. Execute o instalador e mantenha as opções padrão, salvo se souber que precisa alterá-las.
4. Ao terminar, feche o instalador.

Para confirmar, abra o menu **Iniciar**, procure por **PowerShell** e execute:

~~~powershell
node --version
npm --version
~~~

Os dois comandos devem mostrar números de versão.

Se node ou npm não for reconhecido, feche o PowerShell e abra uma nova janela. Se ainda não funcionar, reinicie o Windows.

## 3. Baixar o Doc Diff

1. Acesse <https://github.com/pablopcdossantos2-sys/doc-diff>.
2. Clique em **Code**.
3. Clique em **Download ZIP**.
4. Abra a pasta **Downloads**.
5. Clique com o botão direito em **doc-diff-main.zip**.
6. Escolha **Extrair Tudo...**.
7. Abra a pasta extraída **doc-diff-main**.

## 4. Abrir a pasta do projeto

Você está no local correto quando vê arquivos como:

~~~text
package.json
package-lock.json
README.md
vite.config.ts
~~~

## 5. Abrir o PowerShell na pasta correta

Com a pasta do Doc Diff aberta no **Explorador de Arquivos**:

1. clique na barra de endereço;
2. digite **powershell**;
3. pressione **Enter**.

A nova janela deverá mostrar um caminho semelhante a:

~~~text
PS C:\Users\SeuNome\Downloads\doc-diff-main>
~~~

O caminho pode ser diferente no seu computador.

## 6. Instalar as dependências

Como o projeto inclui **package-lock.json**, o método recomendado é:

~~~powershell
npm ci
~~~

Esse comando instala exatamente as versões registradas e torna a instalação mais reprodutível.

Se você estiver trabalhando no desenvolvimento e tiver alterado package.json, use:

~~~powershell
npm install
~~~

Na primeira execução, o npm baixa centenas de pacotes. É normal a tela mostrar muitas linhas.

### Scripts de instalação aprovados

O Doc Diff depende de **Electron** e **esbuild**, que utilizam scripts de instalação legítimos para preparar os respectivos binários. O projeto declara explicitamente esses pacotes no campo **allowScripts** do package.json.

Em versões recentes do npm, essa política torna scripts de dependências mais visíveis e controlados.

## 7. Entender avisos do npm

### Mensagens “npm warn deprecated”

Essas mensagens indicam que alguma dependência direta ou indireta utilizou um pacote antigo. Elas não significam, por si só, que a instalação falhou.

A árvore de dependências do projeto foi revisada após os avisos relatados. Foram atualizados Electron, electron-builder, Vitest e ferramentas relacionadas. O resultado caiu de **26 vulnerabilidades (7 moderadas, 14 altas e 5 críticas)** para **8 vulnerabilidades moderadas**, sem vulnerabilidades altas ou críticas. As 8 restantes são transitivas da cadeia de empacotamento do electron-builder. Alguns avisos `deprecated` ainda podem aparecer por esse mesmo motivo.

### Mensagem de vulnerabilidades

Depois de instalar, verifique a árvore atual com:

~~~powershell
npm audit
~~~

Se o resultado indicar **0 vulnerabilities**, não é necessário fazer nada.

Se aparecerem vulnerabilidades em uma instalação futura, evite executar automaticamente:

~~~powershell
npm audit fix --force
~~~

O parâmetro --force pode instalar versões com alterações incompatíveis. Primeiro consulte npm audit e verifique se o repositório já possui uma atualização.

### Mensagem “allow-scripts”

Se o npm mostrar pacotes pendentes de aprovação, consulte-os com:

~~~powershell
npm approve-scripts --allow-scripts-pending
~~~

Na versão atual do projeto, Electron e esbuild já estão declarados no package.json.

## 8. Abrir o Doc Diff

No PowerShell aberto na pasta do projeto:

~~~powershell
npm run dev
~~~

Aguarde alguns segundos. A janela do **Doc Diff** deverá abrir.

Não feche o PowerShell enquanto estiver usando essa execução. Para encerrar pelo terminal, pressione **Ctrl + C**.

## 9. Como abrir novamente depois

Você não precisa reinstalar as dependências toda vez.

1. abra a pasta do Doc Diff;
2. digite **powershell** na barra de endereço;
3. execute:

~~~powershell
npm run dev
~~~

## 10. Gerar o programa para Windows

Para criar o instalador e a versão portátil:

~~~powershell
npm run dist:win
~~~

Ao terminar, os arquivos gerados ficam na pasta **release**.

Também existe um workflow **Windows build** no GitHub Actions para geração automática dos artefatos.

## 11. Problemas comuns

### node ou npm não é reconhecido

Confirme a instalação do Node.js e abra uma nova janela do PowerShell:

~~~powershell
node --version
npm --version
~~~

### O npm não encontra package.json

O PowerShell foi aberto na pasta errada. Volte à pasta doc-diff-main, confirme que package.json está visível e abra o PowerShell novamente pela barra de endereço.

### O PowerShell bloqueia npm.ps1

Sem alterar permanentemente a política do Windows, use:

~~~powershell
npm.cmd ci
npm.cmd run dev
~~~

### A instalação demora

A primeira instalação baixa Electron e outras dependências. Aguarde até o prompt do PowerShell reaparecer.

### O programa não abre

Execute novamente:

~~~powershell
npm run dev
~~~

e leia as últimas linhas exibidas no PowerShell. Elas normalmente indicam a causa.

## Atualizações do projeto

Consulte também o [README](README.md), o [README em inglês](README-en.md) e o [Roadmap](Roadmap.md).
