export {}

declare global {
  interface Window {
    docDiffDesktop?: {
      saveTextFile: (payload: {
        content: string
        suggestedName: string
        type: 'html' | 'json'
      }) => Promise<{ canceled: boolean; filePath?: string }>
      savePdfReport: (payload: {
        html: string
        suggestedName: string
      }) => Promise<{ canceled: boolean; filePath?: string }>
    }
  }
}
