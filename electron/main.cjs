const { app, BrowserWindow, dialog, ipcMain } = require('electron')
const fs = require('fs/promises')
const path = require('path')

const isDev = !app.isPackaged

function createWindow() {
  const win = new BrowserWindow({
    width: 1600,
    height: 980,
    minWidth: 1080,
    minHeight: 720,
    title: 'Doc Diff',
    backgroundColor: '#f5f8f7',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  if (isDev) {
    win.loadURL('http://127.0.0.1:5173')
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }
}

ipcMain.handle('doc-diff:save-text', async (event, payload) => {
  const parent = BrowserWindow.fromWebContents(event.sender)
  const type = payload?.type === 'json' ? 'json' : 'html'
  const extension = type === 'json' ? 'json' : 'html'
  const result = await dialog.showSaveDialog(parent, {
    title: type === 'json' ? 'Salvar dados da comparação' : 'Salvar relatório HTML',
    defaultPath: payload?.suggestedName || `doc-diff-report.${extension}`,
    filters: [
      type === 'json'
        ? { name: 'JSON', extensions: ['json'] }
        : { name: 'Página HTML', extensions: ['html', 'htm'] },
    ],
  })

  if (result.canceled || !result.filePath) return { canceled: true }
  await fs.writeFile(result.filePath, String(payload?.content ?? ''), 'utf8')
  return { canceled: false, filePath: result.filePath }
})

ipcMain.handle('doc-diff:save-pdf', async (event, payload) => {
  const parent = BrowserWindow.fromWebContents(event.sender)
  const save = await dialog.showSaveDialog(parent, {
    title: 'Salvar relatório PDF',
    defaultPath: payload?.suggestedName || 'doc-diff-report.pdf',
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  })
  if (save.canceled || !save.filePath) return { canceled: true }

  const reportWindow = new BrowserWindow({
    show: false,
    parent: parent ?? undefined,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      javascript: false,
    },
  })

  try {
    const html = String(payload?.html ?? '')
    const dataUrl = `data:text/html;base64,${Buffer.from(html, 'utf8').toString('base64')}`
    await reportWindow.loadURL(dataUrl)
    const pdf = await reportWindow.webContents.printToPDF({
      printBackground: true,
      pageSize: 'A4',
      margins: { top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 },
    })
    await fs.writeFile(save.filePath, pdf)
    return { canceled: false, filePath: save.filePath }
  } finally {
    reportWindow.destroy()
  }
})

app.whenReady().then(() => {
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
