const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('docDiffDesktop', {
  saveTextFile: (payload) => ipcRenderer.invoke('doc-diff:save-text', payload),
  savePdfReport: (payload) => ipcRenderer.invoke('doc-diff:save-pdf', payload),
})
