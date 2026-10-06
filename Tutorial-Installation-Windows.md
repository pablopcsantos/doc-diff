# Doc Diff installation tutorial for Windows

*Leia este tutorial em português: [Tutorial-Instalacao-Windows.md](Tutorial-Instalacao-Windows.md)*

This guide is intended for people who are not used to terminals, GitHub, or development tools. You can follow it by copying and pasting the commands shown below.

## Contents

1. What will be installed
2. Install Node.js
3. Download Doc Diff
4. Open the project folder
5. Open PowerShell in the correct folder
6. Install dependencies
7. Understand npm warnings
8. Open Doc Diff
9. Open it again later
10. Build the Windows application
11. Common problems

## 1. What will be installed

To run the project from source, you need:

- **Node.js 20.19 or later**, which also installs npm;
- the **Doc Diff** project files downloaded from GitHub.

You do not need Git and you do not need programming knowledge to follow this procedure.

## 2. Install Node.js

1. Open the official website: <https://nodejs.org/>.
2. Download an **LTS** release of Node.js, version 20 or later.
3. Run the installer and keep the default options unless you know you need to change them.
4. Close the installer when it finishes.

To confirm the installation, open the Windows **Start** menu, search for **PowerShell**, and run:

~~~powershell
node --version
npm --version
~~~

Both commands should display version numbers.

If node or npm is not recognized, close PowerShell and open a new window. If it still does not work, restart Windows.

## 3. Download Doc Diff

1. Open <https://github.com/pablopcdossantos2-sys/doc-diff>.
2. Click **Code**.
3. Click **Download ZIP**.
4. Open your **Downloads** folder.
5. Right-click **doc-diff-main.zip**.
6. Choose **Extract All...**.
7. Open the extracted **doc-diff-main** folder.

## 4. Open the project folder

You are in the correct folder when you can see files such as:

~~~text
package.json
package-lock.json
README.md
vite.config.ts
~~~

## 5. Open PowerShell in the correct folder

With the Doc Diff folder open in **File Explorer**:

1. click the address bar;
2. type **powershell**;
3. press **Enter**.

The new window should show a path similar to:

~~~text
PS C:\Users\YourName\Downloads\doc-diff-main>
~~~

Your exact path may be different.

## 6. Install dependencies

Because the project includes **package-lock.json**, the recommended command is:

~~~powershell
npm ci
~~~

This installs the exact dependency versions recorded by the project and makes installation reproducible.

If you are developing the project and have changed package.json, use:

~~~powershell
npm install
~~~

The first installation downloads hundreds of packages, so many terminal lines are normal.

### Approved installation scripts

Doc Diff depends on **Electron** and **esbuild**, which use legitimate installation scripts to prepare their binaries. The project explicitly lists these packages in the **allowScripts** field of package.json.

Recent npm releases use this policy to make dependency install scripts more visible and controlled.

## 7. Understand npm warnings

### “npm warn deprecated”

These messages mean that a direct or transitive dependency used an older package. They do not necessarily mean that installation failed.

The dependency tree was reviewed after the reported warnings. Electron, electron-builder, Vitest, and related tooling were updated. The result dropped from **26 vulnerabilities (7 moderate, 14 high, and 5 critical)** to **8 moderate vulnerabilities**, with no high or critical findings. The remaining 8 are transitive dependencies in the electron-builder packaging chain. Some `deprecated` warnings may still appear for the same reason.

### Vulnerability messages

Check the current tree with:

~~~powershell
npm audit
~~~

If it reports **0 vulnerabilities**, no action is required.

If vulnerabilities appear in a future installation, do not automatically run:

~~~powershell
npm audit fix --force
~~~

The --force option may install incompatible major versions. Check npm audit first and verify whether the repository already contains an update.

### “allow-scripts”

If npm reports scripts awaiting approval, inspect them with:

~~~powershell
npm approve-scripts --allow-scripts-pending
~~~

In the current project version, Electron and esbuild are already declared in package.json.

## 8. Open Doc Diff

In PowerShell, from the project folder:

~~~powershell
npm run dev
~~~

Wait a few seconds. The **Doc Diff** window should open.

Do not close PowerShell while this development session is running. To stop it from the terminal, press **Ctrl + C**.

## 9. Open it again later

You do not need to reinstall dependencies every time.

1. open the Doc Diff folder;
2. type **powershell** in File Explorer's address bar;
3. run:

~~~powershell
npm run dev
~~~

## 10. Build the Windows application

To create the installer and portable executable:

~~~powershell
npm run dist:win
~~~

Generated files are placed in the **release** folder.

The repository also includes a **Windows build** GitHub Actions workflow for automated package generation.

## 11. Common problems

### node or npm is not recognized

Confirm Node.js is installed and open a new PowerShell window:

~~~powershell
node --version
npm --version
~~~

### npm cannot find package.json

PowerShell is open in the wrong folder. Return to doc-diff-main, verify that package.json is visible, and open PowerShell again from the address bar.

### PowerShell blocks npm.ps1

Without permanently changing Windows policy, use:

~~~powershell
npm.cmd ci
npm.cmd run dev
~~~

### Installation takes a long time

The first install downloads Electron and other dependencies. Wait until the PowerShell prompt appears again.

### The program does not open

Run:

~~~powershell
npm run dev
~~~

again and inspect the last lines shown in PowerShell. They usually indicate the cause.

## Project updates

See also the [Portuguese README](README.md), [English README](README-en.md), and [Roadmap](Roadmap.md).
